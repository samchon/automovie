import {
  AutoMovieEngineMotionChain,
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
import { STRAIGHT } from "./STRAIGHT";
import { prepareAdvance } from "./prepareAdvance";

/**
 * The chain's articulation with its tip link's joint on `tip` and the tip
 * link at `rotation`, from guides on a free chain of three links or more.
 * With three, the first two links reach the tip's joint directly. A supplied
 * world bend direction chooses the intermediate joint's side independently
 * of how the parent is tilted. A world attitude can also guide the bent link
 * above the tip while the proximal links change their bend.
 */
export function prepareLeggedArticulationClosure(
  chain: readonly IAutoMovieMotionChain.ILink[],
  side: IAutoMovieVector3,
): (
  parent: IAutoMovieRigidTransform,
  guides: readonly IAutoMovieQuaternion[],
  tip: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  guide?: ILeggedArticulationClosureGuide,
) => IAutoMovieQuaternion[] {
  const n: number = chain.length;
  if (n === 3) return prepareReachTip(chain, side);
  const bent: number = n - 2;
  const first: number = n - 4;
  const offset: IAutoMovieVector3 = chain[n - 1]!.rest.position;
  // The pair's span: the sum and difference of its two links' lengths.
  const upper: number = AutoMovieEngineVector3.length(
    chain[first + 1]!.rest.position,
  );
  const lower: number = AutoMovieEngineVector3.length(
    chain[bent]!.rest.position,
  );
  const near: number = Math.abs(upper - lower);
  const far: number = upper + lower;
  const bending: ReturnType<typeof prepareBend> = prepareBend(
    [chain[first]!, chain[first + 1]!],
    side,
    chain[bent]!.rest.position,
  );
  // Each link's world frame from its parent's, by its rest placement.
  const advances: ReturnType<typeof prepareAdvance>[] = chain.map(
    (link: IAutoMovieMotionChain.ILink): ReturnType<typeof prepareAdvance> =>
      prepareAdvance(link.rest),
  );
  return (
    parent: IAutoMovieRigidTransform,
    guides: readonly IAutoMovieQuaternion[],
    tip: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    guide?: ILeggedArticulationClosureGuide,
  ): IAutoMovieQuaternion[] => {
    const frames: IAutoMovieRigidTransform[] = [];
    let frame: IAutoMovieRigidTransform = parent;
    for (let j: number = 0; j <= bent; ++j) {
      frame = advances[j]!(frame, guides[j]!);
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
        AutoMovieEngineVector3.length(offset),
        distance > far ? far : near,
      );
      if (moved !== null) {
        attitude = AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            between(
              AutoMovieEngineVector3.subtract(tip, target),
              AutoMovieEngineVector3.subtract(tip, moved),
            ),
            attitude,
          ),
        );
        target = moved;
      }
    }
    const rotations: IAutoMovieQuaternion[] = [...guides];
    const pair: readonly IAutoMovieQuaternion[] | null = bending(
      [guides[first]!, guides[first + 1]!],
      base,
      root,
      target,
      guide?.bend,
    );
    if (pair !== null) {
      rotations[first] = pair[0]!;
      rotations[first + 1] = pair[1]!;
    }
    const carried: IAutoMovieRigidTransform = advances[first + 1]!(
      advances[first]!(base, rotations[first]!),
      rotations[first + 1]!,
    );
    rotations[bent] = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(
          AutoMovieEngineQuaternion.multiply(
            carried.rotation,
            chain[bent]!.rest.rotation,
          ),
        ),
        attitude,
      ),
    );
    rotations[n - 1] = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(
          AutoMovieEngineQuaternion.multiply(
            attitude,
            chain[n - 1]!.rest.rotation,
          ),
        ),
        rotation,
      ),
    );
    return rotations;
  };
}

/**
 * The point at `length` from `center` and `radius` from `root` nearest
 * `toward`: the two spheres' circle, toward the given point. None when the
 * spheres do not meet.
 */
function onSpan(
  root: IAutoMovieVector3,
  center: IAutoMovieVector3,
  toward: IAutoMovieVector3,
  length: number,
  radius: number,
): IAutoMovieVector3 | null {
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(center, root);
  const d: number = AutoMovieEngineVector3.length(line);
  if (!(d > 0) || d > radius + length || d < Math.abs(radius - length))
    return null;
  const u: IAutoMovieVector3 = AutoMovieEngineVector3.scale(line, 1 / d);
  const along: number = (d * d + radius * radius - length * length) / (2 * d);
  const ring: number = Math.sqrt(Math.max(0, radius * radius - along * along));
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    root,
    u,
    along,
  );
  const off: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    toward,
    centre,
  );
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    off,
    AutoMovieEngineVector3.scale(u, AutoMovieEngineVector3.dot(off, u)),
  );
  const size: number = AutoMovieEngineVector3.length(across);
  if (!(size > 0)) return null;
  return AutoMovieEngineVector3.addScaled(centre, across, ring / size);
}

/** The least rotation carrying one direction onto another. */
function between(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const a: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(from);
  const b: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(to);
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(a, b);
  const sine: number = AutoMovieEngineVector3.length(axis);
  if (!(sine > 0)) return { x: 0, y: 0, z: 0, w: 1 };
  return AutoMovieEngineQuaternion.prepareAxisAngle(
    AutoMovieEngineVector3.scale(axis, 1 / sine),
  )((Math.atan2(sine, AutoMovieEngineVector3.dot(a, b)) * 180) / Math.PI);
}

/**
 * The first two links of a chain from guides onto a target for a point of the
 * second, by the two-link closed form bent toward end, a direction in the
 * frame carrying the pair; none when that direction lies along the line to the
 * target.
 */
function prepareBend(
  pair: readonly [IAutoMovieMotionChain.ILink, IAutoMovieMotionChain.ILink],
  bend: IAutoMovieVector3,
  point: IAutoMovieVector3,
): (
  guides: readonly [IAutoMovieQuaternion, IAutoMovieQuaternion],
  parent: IAutoMovieRigidTransform,
  root: IAutoMovieVector3,
  target: IAutoMovieVector3,
  bendDirection?: IAutoMovieVector3,
) => readonly IAutoMovieQuaternion[] | null {
  const reach: ReturnType<typeof AutoMovieEngineMotionChain.prepareReach> =
    AutoMovieEngineMotionChain.prepareReach({
      chain: [...pair],
      point,
      solver: { type: "twoBone" },
    });
  return (
    guides: readonly [IAutoMovieQuaternion, IAutoMovieQuaternion],
    parent: IAutoMovieRigidTransform,
    root: IAutoMovieVector3,
    target: IAutoMovieVector3,
    bendDirection?: IAutoMovieVector3,
  ): readonly IAutoMovieQuaternion[] | null => {
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      target,
      root,
    );
    const side: IAutoMovieVector3 = bendDirection ??
      AutoMovieEngineQuaternion.rotateVector(parent.rotation, bend);
    const squared: number = AutoMovieEngineVector3.dot(line, line);
    if (
      !(squared > 0) ||
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          side,
          AutoMovieEngineVector3.scale(
            line,
            AutoMovieEngineVector3.dot(side, line) / squared,
          ),
        ),
      ) <=
        STRAIGHT * AutoMovieEngineVector3.length(side)
    )
      return null;
    return reach({
      base: [...guides],
      parent,
      target,
      pole: AutoMovieEngineVector3.add(root, side),
    }).rotations;
  };
}

/** A three-link chain's first two links onto the tip's joint, the tip after. */
function prepareReachTip(
  chain: readonly IAutoMovieMotionChain.ILink[],
  side: IAutoMovieVector3,
): (
  parent: IAutoMovieRigidTransform,
  guides: readonly IAutoMovieQuaternion[],
  tip: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  guide?: ILeggedArticulationClosureGuide,
) => IAutoMovieQuaternion[] {
  const bending: ReturnType<typeof prepareBend> = prepareBend(
    [chain[0]!, chain[1]!],
    side,
    chain[2]!.rest.position,
  );
  const advanceFirst: ReturnType<typeof prepareAdvance> = prepareAdvance(
    chain[0]!.rest,
  );
  const advanceSecond: ReturnType<typeof prepareAdvance> = prepareAdvance(
    chain[1]!.rest,
  );
  return (
    parent: IAutoMovieRigidTransform,
    guides: readonly IAutoMovieQuaternion[],
    tip: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    guide?: ILeggedArticulationClosureGuide,
  ): IAutoMovieQuaternion[] => {
    const first: IAutoMovieRigidTransform = advanceFirst(parent, guides[0]!);
    const rotations: IAutoMovieQuaternion[] = [...guides];
    const pair: readonly IAutoMovieQuaternion[] | null = bending(
      [guides[0]!, guides[1]!],
      parent,
      first.position,
      tip,
      guide?.bend,
    );
    if (pair !== null) {
      rotations[0] = pair[0]!;
      rotations[1] = pair[1]!;
    }
    const carried: IAutoMovieRigidTransform = advanceSecond(
      advanceFirst(parent, rotations[0]!),
      rotations[1]!,
    );
    rotations[2] = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(
          AutoMovieEngineQuaternion.multiply(
            carried.rotation,
            chain[2]!.rest.rotation,
          ),
        ),
        rotation,
      ),
    );
    return rotations;
  };
}
