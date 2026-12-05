import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanStrikingBody,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import {
  prepareAlignHumanHandSurface,
} from "../../hand-kinematics/prepareAlignHumanHandSurface";
import { prepareStrikingRegion } from "../../striking-body/prepareStrikingRegion";
import type { IOverheadPathProps } from "./IOverheadPathProps";
import type { IOverheadHandGap } from "./IOverheadHandGap";
import type { IOverheadSweep } from "./IOverheadSweep";
import type { IOverheadPath } from "./IOverheadPath";
import type { IOverheadPlacement } from "./IOverheadPlacement";
import type { AdmitOverheadSpan } from "./AdmitOverheadSpan";
import type { IOverheadStops } from "./IOverheadStops";
import { clearsOverheadSweep } from "./clearsOverheadSweep";
import { wornItemPoint } from "../../worn-prop/wornItemPoint";

/**
 * Bind the loop to the partner's fixed receiving frames before adding the
 * presentation and the hand clearances. As in Godot's skeleton binding,
 * the reference geometry is resolved before the varying transforms.
 */
export function prepareOverheadPath(props: IOverheadPathProps): IOverheadPlacement {
  function region(
    name: AutoMovieHumanoidRegion,
  ): IAutoMovieMotionHumanStrikingBody.IRegionResult {
    return prepareStrikingRegion(props.body, name)(props.bones);
  }
  const crown: IAutoMovieVector3 = region("crown").point;
  const nape: IAutoMovieVector3 = region("nape").point;
  const throat: IAutoMovieVector3 = region("throat").point;
  const chest: IAutoMovieMotionHumanStrikingBody.IRegionResult =
    region("sternum");
  const neck: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    nape,
    throat,
  )(0.5);
  const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(crown, neck),
  );
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    throat,
    nape,
  );
  const forward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      across,
      AutoMovieEngineVector3.scale(
        up,
        AutoMovieEngineVector3.dot(across, up),
      ),
    ),
  );
  const level: IAutoMovieQuaternion = prepareAlignHumanHandSurface({
    normal: NORMAL,
    forward: FORWARD,
  })({ normal: up, forward });
  // The front's fall about the nape's side-to-side axis.
  const side: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    level,
    {
      x: 1,
      y: 0,
      z: 0,
    },
  );
  const tilt: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(side);
  const worn: ReturnType<typeof prepareAligned> = prepareAligned(props.wear);
  const centred: ReturnType<typeof prepareAligned> = prepareAligned(
    props.centre,
  );
  const arcAt: (degrees: number) => number = prepareFallArc(
    props.front,
    props.wear,
  );
  const chestClearance: number = REST + props.clearance;
  function tilted(degrees: number): IAutoMovieQuaternion {
    return AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(tilt(degrees), level),
    );
  }
  function atFall(degrees: number): IAutoMovieRigidTransform {
    return worn(tilted(degrees), nape);
  }
  function gap(degrees: number): number {
    const frame: IAutoMovieRigidTransform = atFall(degrees);
    const front: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, props.front),
    );
    return (
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(front, chest.point),
        chest.normal,
      ) -
      REST -
      props.clearance
    );
  }
  // The hands hold the front until the loop is worn, so its front comes no
  // nearer the chest than they can: a loop whose front is already within
  // that clearance when level cannot be lowered onto the chest by hand.
  const levelGap: number = gap(0);
  if (levelGap <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "prop",
      value: levelGap + REST + props.clearance,
      feasible: {
        kind: "range",
        minimum: chestClearance,
        maximum: null,
        unit: "m",
      },
      reason: `the loop's front, held level at the nape, lies within the holding hands' clearance of ${(1000 * chestClearance).toFixed(0)} mm off the partner's chest`,
      fix: "use a loop whose front hangs farther from the nape",
    });
  let limit: number = 90;
  for (let d: number = STEP; d <= 90; d += STEP)
    if (gap(d) <= 0) {
      let lo: number = Math.max(0, d - STEP);
      let hi: number = d;
      for (let i: number = 0; i < 40; ++i) {
        const mid: number = (lo + hi) / 2;
        if (gap(mid) > 0) lo = mid;
        else hi = mid;
      }
      limit = lo;
      break;
    }
  const apex: IKey = {
    frame: centred(
      level,
      AutoMovieEngineVector3.add(
        crown,
        AutoMovieEngineVector3.scale(up, CLEAR),
      ),
    ),
    pivot: props.centre,
  };
  const neckLevel: IKey = {
    frame: centred(level, neck),
    pivot: props.wear,
  };

  return {
    apex: apex.frame,
    path,
    stops(start, handGap, admit): IOverheadStops {
      const { keys, lengths, released }: ICourse = choose(
        start,
        handGap,
        admit,
      );
      return {
        frames: keys.map(({ frame }: IKey): IAutoMovieRigidTransform => frame),
        lengths,
        released,
      };
    },
  };

  function path(start: IAutoMovieRigidTransform, handGap?: IOverheadHandGap): IOverheadPath {
    const { keys, lengths, released }: ICourse = choose(start, handGap);
    const moves: readonly ReturnType<typeof prepareBetween>[] = keys
      .slice(0, -1)
      .map((key: IKey, i: number) => prepareBetween(key, keys[i + 1]!));
    const eased: (u: number) => number =
      AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
    const total: number = lengths.reduce(
      (a: number, b: number): number => a + b,
      0,
    );
    return {
      apex: keys[1]!.frame,
      worn: keys.at(-1)!.frame,
      length: total,
      ...(released ? { assistUntil: 1 - lengths.at(-1)! / total } : {}),
      at: (ratio: number): IAutoMovieRigidTransform => {
        let left: number = Math.min(1, Math.max(0, ratio)) * total;
        let i: number = 0;
        for (; i < lengths.length - 1 && left > lengths[i]!; ++i)
          left -= lengths[i]!;
        return moves[i]!(eased(Math.min(1, left / lengths[i]!)));
      },
    };
  }

  function choose(
    start: IAutoMovieRigidTransform,
    handGap?: IOverheadHandGap,
    admit?: AdmitOverheadSpan,
  ): ICourse {
    const lowered: IAutoMovieRigidTransform = atFall(0);
    if (admit !== undefined && !admit("lift", start, apex.frame))
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "prop",
        value: "lift",
        reason: "the loop or a carrying hand meets an upper body on the lift to the crown",
        fix: "present the loop clear of both bodies before lifting",
      });
    let fall: number = limit;
    let neckKey: IKey = neckLevel;
    let released: boolean = false;
    if (handGap !== undefined) {
      const candidate: number | undefined = settledFall(
        fall,
        (degrees: number): number => handGap.shoulders(atFall(degrees)),
      );
      const settled: number | undefined =
        admit === undefined || candidate === undefined
          ? candidate
          : admit("lower", apex.frame, neckLevel.frame) &&
              admit("assistedSeat", neckLevel.frame, lowered)
            ? admittedFall(lowered, candidate, atFall, (from, to) =>
                admit("assistedSeat", from, to),
              )
            : undefined;
      if (settled !== undefined) fall = settled;
      else {
        // Use half the opening's spare radial clearance to pass behind the
        // head. Check the complete passage before letting the assistant go.
        const spare: number =
          props.halfBreadth - props.body.measure.headRadius;
        const behind: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          neck,
          AutoMovieEngineVector3.scale(forward, spare / 2),
        );
        neckKey = {
          frame: centred(level, behind),
          pivot: props.wear,
        };
        const sweeps: IOverheadHandGap["sweeps"] = handGap.sweeps;
        const carrierFall: number | undefined =
          admit === undefined
            ? sweeps !== undefined && clear(apex, neckKey, sweeps.assisted)
              ? admittedFall(neckKey.frame, fall, atFall, (from, to) =>
                  clear(
                    { frame: from, pivot: neckKey.pivot },
                    { frame: to, pivot: neckKey.pivot },
                    sweeps.carried,
                  ),
                )
              : undefined
            : admit("lower", apex.frame, neckKey.frame)
              ? admittedFall(neckKey.frame, fall, atFall, (from, to) =>
                  admit("carriedSeat", from, to),
                )
              : undefined;
        if (carrierFall === undefined)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: "prop",
            value: handGap.shoulders(atFall(0)),
            reason:
              "the loop cannot clear the partner during handover at the nape",
            fix: "use a loop whose grips reach farther from the partner or adjust their entry pose",
          });
        fall = carrierFall;
        released = true;
      }
    }
    const final: IAutoMovieRigidTransform = atFall(fall);
    const keys: IKey[] = [
      { frame: start, pivot: props.centre },
      apex,
      neckKey,
    ];
    if (!released) keys.push({ frame: lowered, pivot: props.wear });
    keys.push({ frame: final, pivot: props.wear });

    // The last segment includes the front's travel about the nape as well
    // as any translation of the pivot.
    const turnLength: number = arcAt(fall);
    const lengths: number[] = keys
      .slice(0, -1)
      .map((key: IKey, i: number): number => {
        const last: boolean = i + 2 === keys.length;
        if (last && !released) return Math.max(1e-6, turnLength);
        const pivotOf: ReturnType<typeof preparePivot> = preparePivot(
          key.pivot,
        );
        const travel: number = AutoMovieEngineVector3.distance(
          pivotOf(key.frame),
          pivotOf(keys[i + 1]!.frame),
        );
        return Math.max(1e-6, travel + (last ? turnLength : 0));
      });
    return { keys, lengths, released };
  }
}

/**
 * The terminal angle at or below the material's fall that leaves both hands
 * the audit skin's distance from the partner. Probe upward from the preferred
 * angle, then refine the first crossing bracket.
 * Parameter limit: The angle permitted by the medal and chest, in degrees.
 * Parameter gap: The smaller of the hands' signed clearances at the angle, in
 * metres.
 * Returns: The admitted terminal angle, or undefined when no bracket clears.
 */
function settledFall(
  limit: number,
  gap: (degrees: number) => number,
): number | undefined {
  function clear(degrees: number): boolean {
    return gap(degrees) >= AutoMovieEngineFilmTolerance.SELF;
  }
  if (clear(limit)) return limit;
  let off: number = Math.max(0, limit - STEP);
  while (off > 0 && !clear(off)) off = Math.max(0, off - STEP);
  if (!clear(off)) return undefined;
  let on: number = Math.min(limit, off + STEP);
  for (let i: number = 0; i < 40; ++i) {
    const mid: number = (off + on) / 2;
    if (clear(mid)) off = mid;
    else on = mid;
  }
  return off;
}

/**
 * Arc length of the loop's front as it falls about the side-to-side axis
 * through the nape.
 * Parameter front: The front point in the loop's frame.
 * Parameter wear: The fixed nape point in the loop's frame.
 * Returns: Metres travelled by the front at a fall angle in degrees.
 */
function prepareFallArc(
  front: IAutoMovieVector3,
  wear: IAutoMovieVector3,
): (degrees: number) => number {
  const radius: number = Math.hypot(front.y - wear.y, front.z - wear.z);
  return (degrees: number): number => (radius * degrees * Math.PI) / 180;
}

interface ICourse {
  keys: readonly IKey[];
  lengths: readonly number[];
  released: boolean;
}

/**
 * One key frame and the loop point it pivots on into the next.
 */
interface IKey {
  /**
   * The loop's world frame.
   */
  frame: IAutoMovieRigidTransform;

  /**
   * The loop point, in its own frame, the segment from this key pivots on.
   */
  pivot: IAutoMovieVector3;
}

/**
 * Check a translation of the pivot combined with the shortest rotation.
 */
function clear(a: IKey, b: IKey, sweep: IOverheadSweep): boolean {
  const pivotOf: ReturnType<typeof preparePivot> = preparePivot(a.pivot);
  const move: ReturnType<typeof prepareBetween> = prepareBetween(a, b);
  const travel: number =
    AutoMovieEngineVector3.distance(pivotOf(a.frame), pivotOf(b.frame)) +
    sweep.radius(a.pivot) *
      AutoMovieEngineQuaternion.angle(a.frame.rotation, b.frame.rotation);
  return clearsOverheadSweep(
    (ratio: number): number => sweep.gap(move(ratio)),
    travel,
    AutoMovieEngineFilmTolerance.SELF,
  );
}

/**
 * Descend from the preferred fall to the first certified seating span.
 */
function admittedFall(
  from: IAutoMovieRigidTransform,
  limit: number,
  atFall: (degrees: number) => IAutoMovieRigidTransform,
  admits: (
    from: IAutoMovieRigidTransform,
    to: IAutoMovieRigidTransform,
  ) => boolean,
): number | undefined {
  for (let degrees: number = limit; ; degrees = Math.max(0, degrees - STEP)) {
    if (admits(from, atFall(degrees))) return degrees;
    if (degrees === 0) return undefined;
  }
}

/**
 * The same uniform motion is used by the certificate and the path.
 */
function prepareBetween(
  a: IKey,
  b: IKey,
): (u: number) => IAutoMovieRigidTransform {
  const pivotOf: ReturnType<typeof preparePivot> = preparePivot(a.pivot);
  const aligned: ReturnType<typeof prepareAligned> = prepareAligned(a.pivot);
  const from: IAutoMovieVector3 = pivotOf(a.frame);
  const to: IAutoMovieVector3 = pivotOf(b.frame);
  const turn: (u: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(
      a.frame.rotation,
      b.frame.rotation,
    );
  const slide: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(from, to);
  return (u: number): IAutoMovieRigidTransform => aligned(turn(u), slide(u));
}

/**
 * How far above the crown the loop's plane passes, metres (provisional: clear
 * of the hair).
 */
const CLEAR: number = 0.06;

/**
 * How far off the chest the loop's front rests beyond the holding hands'
 * clearance (`IOverheadPathProps.clearance`), metres: half a pendant's thickness.
 */
const REST: number = 0.003;

/**
 * How finely the front's fall is searched, degrees.
 */
const STEP: number = 1;

/**
 * The model's up, along which a loop's normal lies.
 */
const NORMAL: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * The model's forward, from a loop's back toward its front.
 */
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/**
 * Put a loop's local pivot on the world anchor under the chosen rotation.
 */
function prepareAligned(
  local: IAutoMovieVector3,
): (
  rotation: IAutoMovieQuaternion,
  world: IAutoMovieVector3,
) => IAutoMovieRigidTransform {
  return (
    rotation: IAutoMovieQuaternion,
    world: IAutoMovieVector3,
  ): IAutoMovieRigidTransform => ({
    position: AutoMovieEngineVector3.subtract(
      world,
      AutoMovieEngineQuaternion.rotateVector(rotation, local),
    ),
    rotation,
  });
}

/**
 * A loop point's world place on a frame.
 */
function preparePivot(
  local: IAutoMovieVector3,
): (frame: IAutoMovieRigidTransform) => IAutoMovieVector3 {
  return (frame: IAutoMovieRigidTransform): IAutoMovieVector3 =>
    wornItemPoint(frame, local);
}
