import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILeggedArticulationClosureGuide } from "./ILeggedArticulationClosureGuide";
import type { prepareAdvance } from "./prepareAdvance";
import { between } from "./prepareLeggedArticulationClosure-operations/between";
import { onSpan } from "./prepareLeggedArticulationClosure-operations/onSpan";
import { prepareBend } from "./prepareLeggedArticulationClosure-operations/prepareBend";
import { prepareReachTip } from "./prepareLeggedArticulationClosure-operations/prepareReachTip";
import type { prepareLeggedArticulationProjection } from "./prepareLeggedArticulationProjection";

/**
 * The chain's articulation with its tip link's joint on `tip` and the tip
 * link at `rotation`, from guides on an unlocked chain of three links or more.
 * With three, the first two links reach the tip's joint directly. A supplied
 * world bend direction chooses the intermediate joint's side independently
 * of how the parent is tilted. A world attitude can also guide the bent link
 * above the tip while the proximal links change their bend.
 */
export function prepareLeggedArticulationClosure(
  chain: readonly IAutoMovieMotionChain.ILink[],
  side: IAutoMovieVector3,
  project: ReturnType<typeof prepareLeggedArticulationProjection>,
  advances: readonly ReturnType<typeof prepareAdvance>[],
): (
  parent: IAutoMovieRigidTransform,
  guides: readonly IAutoMovieQuaternion[],
  tip: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  guide?: ILeggedArticulationClosureGuide,
) => IAutoMovieQuaternion[] {
  const n: number = chain.length;
  if (n === 3) return prepareReachTip(chain, side, project, advances);
  const bent: number = n - 2;
  const first: number = n - 4;
  const offset: IAutoMovieVector3 = chain[n - 1]!.rest.position;
  const length: number = AutoMovieEngineVector3.length(offset);
  const restTip: IAutoMovieQuaternion = chain[n - 1]!.rest.rotation;
  const inverseTip: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    restTip,
  );
  // The pair's span: the sum and difference of its two links' lengths.
  const upper: number = AutoMovieEngineVector3.length(
    chain[first + 1]!.rest.position,
  );
  const lower: number = AutoMovieEngineVector3.length(
    chain[bent]!.rest.position,
  );
  const near: number = Math.abs(upper - lower);
  const far: number = upper + lower;
  // Solve the geometry before projecting it. The projection's identity
  // tells us exactly which joints changed, without a distance threshold.
  const bending: ReturnType<typeof prepareBend> = prepareBend(
    [
      { ...chain[first]!, limit: { type: "free" } },
      { ...chain[first + 1]!, limit: { type: "free" } },
    ],
    side,
    chain[bent]!.rest.position,
  );
  return (
    parent: IAutoMovieRigidTransform,
    guides: readonly IAutoMovieQuaternion[],
    tip: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    guide?: ILeggedArticulationClosureGuide,
  ): IAutoMovieQuaternion[] => {
    // Skip projecting guides[n - 1]: the terminal joint is always recomputed
    // from the requested sole attitude below and never read from guides.
    const rotations: IAutoMovieQuaternion[] = new Array<IAutoMovieQuaternion>(
      n,
    );
    for (let j: number = 0; j <= bent; ++j)
      rotations[j] = project[j]!(guides[j]!);
    const frames: IAutoMovieRigidTransform[] = [];
    let frame: IAutoMovieRigidTransform = parent;
    for (let j: number = 0; j <= bent; ++j) {
      frame = advances[j]!(frame, rotations[j]!);
      frames.push(frame);
    }
    const base: IAutoMovieRigidTransform =
      first === 0 ? parent : frames[first - 1]!;
    const root: IAutoMovieVector3 = frames[first]!.position;
    let attitude: IAutoMovieQuaternion = guide?.distal ?? frames[bent]!.rotation;
    let target: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      tip,
      AutoMovieEngineQuaternion.rotateVector(attitude, offset),
    );
    // Bring the bent link's origin into the pair's span by turning the bent
    // link about the foot's joint.
    const distance: number = AutoMovieEngineVector3.distance(target, root);
    if (distance > far || distance < near) {
      const moved: IAutoMovieVector3 | null = onSpan(
        root,
        tip,
        target,
        length,
        distance > far ? far : near,
      );
      if (moved !== null) {
        attitude = pivot(moved);
        target = moved;
      }
    }
    const asked: IAutoMovieQuaternion = terminal(attitude, rotation);
    const allowed: IAutoMovieQuaternion = project[n - 1]!(asked);
    if (allowed !== asked) {
      // If the terminal joint cannot supply the requested sole attitude by
      // itself, take its remaining turn at the previous joint. The sole
      // attitude and plant stay fixed while the proximal pair retargets the
      // preceding origin.
      const changed: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(
            rotation,
            AutoMovieEngineQuaternion.inverse(allowed),
          ),
          inverseTip,
        ),
      );
      const relocated: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        tip,
        AutoMovieEngineQuaternion.rotateVector(changed, offset),
      );
      const span: number = AutoMovieEngineVector3.distance(relocated, root);
      if (near <= span && span <= far) {
        attitude = changed;
        target = relocated;
      }
    }
    // A fitted pair already names its bend plane. Use its middle joint as
    // the pole (ozz IKTwoBoneJob, 744eb9d9) so solving an admitted key
    // again does not rotate it onto the rest plane and into a joint limit.
    // An authored bend selects the initial branch before the distal fit.
    const turns: [IAutoMovieQuaternion, IAutoMovieQuaternion] = [
      rotations[first]!,
      rotations[first + 1]!,
    ];
    const authored: IAutoMovieVector3 | undefined =
      guide?.distal === undefined ? guide?.bend : undefined;
    const pole: IAutoMovieVector3 = authored ??
      AutoMovieEngineVector3.subtract(frames[first + 1]!.position, root);
    const pair: readonly IAutoMovieQuaternion[] | null =
      bending(turns, base, root, target, pole) ??
      (authored === undefined
        ? bending(turns, base, root, target, guide?.bend)
        : null);
    if (pair !== null) {
      rotations[first] = project[first]!(pair[0]!);
      rotations[first + 1] = project[first + 1]!(pair[1]!);
    }
    const upperFrame: IAutoMovieRigidTransform = advances[first]!(
      base,
      rotations[first]!,
    );
    const carried: IAutoMovieRigidTransform = advances[first + 1]!(
      upperFrame,
      rotations[first + 1]!,
    );
    const bentRest: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      carried.rotation,
      chain[bent]!.rest.rotation,
    );
    // A joint stop can leave the pair short of its requested bend. Aim
    // its realized span from the shoulder or blade before changing
    // the elbow bend. Pivoting at the elbow first can straighten the
    // distal pair and lose its bend as the foot approaches the ground.
    // Each pivot keeps segment lengths and
    // the plant fixed, and must fit all three affected joints.
    if (pair !== null && (rotations[first] !== pair[0] ||
        rotations[first + 1] !== pair[1])) {
      const actual: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        carried.position,
        AutoMovieEngineQuaternion.rotateVector(
          carried.rotation,
          chain[bent]!.rest.position,
        ),
      );
      if (aim(first, base, upperFrame, actual) ||
          (first === 1 && aim(0, parent, base, actual)) ||
          aim(first + 1, upperFrame, carried, actual))
        return rotations;
    }
    const bentAsked: IAutoMovieQuaternion = relative(bentRest, attitude);
    const bentAllowed: IAutoMovieQuaternion = project[bent]!(bentAsked);
    rotations[bent] = bentAllowed;
    if (bentAllowed !== bentAsked && holdBend()) return rotations;
    rotations[n - 1] = bentAllowed === bentAsked
      ? allowed
      : project[n - 1]!(terminal(
          AutoMovieEngineQuaternion.multiply(bentRest, bentAllowed),
          rotation,
        ));
    return rotations;

    // A saturated hock or carpus makes its two adjacent segments one
    // rigid span. Solve the remaining shoulder/elbow pair on the same
    // two-sphere circle, keeping the projected bend and terminal attitude.
    function holdBend(): boolean {
      const distal: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        bentRest,
        bentAllowed,
      );
      const span: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineQuaternion.rotateVector(
          carried.rotation,
          chain[bent]!.rest.position,
        ),
        AutoMovieEngineQuaternion.rotateVector(distal, offset),
      );
      const elbow: IAutoMovieVector3 | null = onSpan(
        root,
        tip,
        carried.position,
        AutoMovieEngineVector3.length(span),
        upper,
      );
      if (elbow === null) return false;
      const shoulder: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        between(
          AutoMovieEngineVector3.subtract(carried.position, root),
          AutoMovieEngineVector3.subtract(elbow, root),
        ),
        upperFrame.rotation,
      );
      const proximal: IAutoMovieQuaternion = relative(
        AutoMovieEngineQuaternion.multiply(
          base.rotation,
          chain[first]!.rest.rotation,
        ),
        shoulder,
      );
      if (project[first]!(proximal) !== proximal) return false;
      const turn: IAutoMovieQuaternion = between(
        span,
        AutoMovieEngineVector3.subtract(tip, elbow),
      );
      const middle: IAutoMovieQuaternion = relative(
        AutoMovieEngineQuaternion.multiply(
          shoulder,
          chain[first + 1]!.rest.rotation,
        ),
        AutoMovieEngineQuaternion.multiply(turn, carried.rotation),
      );
      if (project[first + 1]!(middle) !== middle) return false;
      const foot: IAutoMovieQuaternion = terminal(
        AutoMovieEngineQuaternion.multiply(turn, distal),
        rotation,
      );
      if (project[n - 1]!(foot) !== foot) return false;
      rotations[first] = proximal;
      rotations[first + 1] = middle;
      rotations[n - 1] = foot;
      return true;
    }

    function aim(
      joint: number,
      parent: IAutoMovieRigidTransform,
      frame: IAutoMovieRigidTransform,
      actual: IAutoMovieVector3,
    ): boolean {
      const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        actual,
        frame.position,
      );
      const radius: number = joint === first + 1
        ? lower
        : AutoMovieEngineVector3.length(span);
      if (radius === 0) return false;
      const moved: IAutoMovieVector3 | null = onSpan(
        frame.position,
        tip,
        target,
        length,
        radius,
      );
      if (moved === null) return false;
      const turn: IAutoMovieQuaternion = between(
        span,
        AutoMovieEngineVector3.subtract(moved, frame.position),
      );
      const local: IAutoMovieQuaternion = relative(
        AutoMovieEngineQuaternion.multiply(
          parent.rotation,
          chain[joint]!.rest.rotation,
        ),
        AutoMovieEngineQuaternion.multiply(turn, frame.rotation),
      );
      if (project[joint]!(local) !== local) return false;
      const distal: IAutoMovieQuaternion = pivot(moved);
      const bend: IAutoMovieQuaternion = relative(
        AutoMovieEngineQuaternion.multiply(turn, bentRest),
        distal,
      );
      if (project[bent]!(bend) !== bend) return false;
      const foot: IAutoMovieQuaternion = terminal(distal, rotation);
      if (project[n - 1]!(foot) !== foot) return false;
      rotations[joint] = local;
      rotations[bent] = bend;
      rotations[n - 1] = foot;
      return true;
    }

    function pivot(moved: IAutoMovieVector3): IAutoMovieQuaternion {
      return AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          between(
            AutoMovieEngineVector3.subtract(tip, target),
            AutoMovieEngineVector3.subtract(tip, moved),
          ),
          attitude,
        ),
      );
    }
  };

  function terminal(
    carry: IAutoMovieQuaternion,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieQuaternion {
    return relative(
      AutoMovieEngineQuaternion.multiply(carry, restTip),
      rotation,
    );
  }

  function relative(
    rest: IAutoMovieQuaternion,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieQuaternion {
    return AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(rest),
        rotation,
      ),
    );
  }
}
