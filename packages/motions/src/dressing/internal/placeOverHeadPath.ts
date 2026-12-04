import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanStrikingBody,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  prepareAlignHumanHandSurface,
} from "../../posture/internal/prepareAlignHumanHandSurface";
import { StrikingBody } from "../../striking/internal/StrikingBody";

/*
 * The path of a neck loop set over a partner's head, as frames of the loop,
 * from where the hand holds it to where it is worn.
 *
 * The partner's head is read where it is: the crown, the nape, the throat and
 * the sternum regions on the displayed bones. The neck's axis runs from the
 * middle of the nape and the throat up to the crown; the head's forward is the
 * nape-to-throat direction across it. Five frames, each reached on a
 * minimum-jerk share of its own segment, the segments shared out by the
 * distance their pivot travels: the loop as the hands hold it; level above the
 * crown, `CLEAR` over it, its centre on the neck's axis and its front toward
 * the face; level around the neck, centred on the axis; slid back till its back
 * point lies on the nape; turned until its front clears the chest and both
 * grips clear the shoulders. Where both grips cannot settle at the nape, the
 * assisting hand releases after the loop clears the head. The carrier alone
 * then translates and pitches it to the nape on one segment.
 */
export namespace placeOverHeadPath {
  /*
   * What the path is prepared from.
   */
  export interface IProps {
    /*
     * The loop's back point (`wear`) in its own frame, metres.
     */
    wear: IAutoMovieVector3;

    /*
     * The loop's front (`front`) in its own frame, metres.
     */
    front: IAutoMovieVector3;

    /*
     * The loop's centre, the middle of its `opening`, in its own frame, metres.
     */
    centre: IAutoMovieVector3;

    /*
     * Half the opening's clear breadth, metres.
     */
    halfBreadth: number;

    /*
     * The partner's body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The partner's displayed bones where the path is read.
     */
    bones: IAutoMovieResolvedBones;

    /*
     * How far off the chest the hands holding the loop's front must stay,
     * metres: the gripping hand's depth below its handle and the audit's skin.
     */
    clearance: number;
  }

  /*
   * The checked parts as measurements of a candidate rigid loop frame.
   */
  export interface IHandGap {
    /*
     * Geometric gap of both grips to the partner's shoulders and chest.
     */
    shoulders: (frame: IAutoMovieRigidTransform) => number;

    /*
     * Sweeps are available when the loop declares its collision shapes.
     */
    sweeps?: IHandGapSweeps;
  }

  /*
   * Signed gap and maximum distance of any checked point from a pivot.
   */
  export interface ISweep {
    /*
     * The distance to the nearest obstacle at a placed frame, metres.
     */
    gap: (frame: IAutoMovieRigidTransform) => number;

    /*
     * A bound on the distance of any checked point from a local pivot.
     */
    radius: (pivot: IAutoMovieVector3) => number;
  }

  /*
   * The prepared path.
   */
  export interface IPath {
    /*
     * The loop's frame at a ratio of the path in [0, 1].
     */
    at: (ratio: number) => IAutoMovieRigidTransform;

    /*
     * The frame above the crown, where the hands reach highest.
     */
    apex: IAutoMovieRigidTransform;

    /*
     * The worn frame.
     */
    worn: IAutoMovieRigidTransform;

    /*
     * The length the pivots travel, metres.
     */
    length: number;

    /*
     * Where the assisting hand releases, as a fraction of the stroke.
     */
    assistUntil?: number;
  }

  /*
   * The fixed receiving geometry, ready before the loop is presented.
   */
  export interface IPlacement {
    /*
     * The frame above the crown that determines the loop's presentation turn.
     */
    apex: IAutoMovieRigidTransform;

    /*
     * Complete the path from the presented loop and the chosen hands' gaps.
     */
    path: (start: IAutoMovieRigidTransform, handGap?: IHandGap) => IPath;

    /** Select and certify the stop keys of an independently driven loop. */
    stops: (
      start: IAutoMovieRigidTransform,
      handGap: IHandGap,
      admit: AdmitSpan,
    ) => IStops;
  }

  /** The phase-dependent constraints of the actual custody spans. */
  export type AdmitSpan = (
    phase: "lift" | "lower" | "assistedSeat" | "carriedSeat",
    from: IAutoMovieRigidTransform,
    to: IAutoMovieRigidTransform,
  ) => boolean;

  /** The admitted prop poses and the length of each intervening span. */
  export interface IStops {
    frames: readonly IAutoMovieRigidTransform[];
    lengths: readonly number[];
    released: boolean;
  }

  /** Certify the origin and short rotation arc used by two custody stop keys. */
  export function clearsOriginSpan(
    from: IAutoMovieRigidTransform,
    to: IAutoMovieRigidTransform,
    sweep: ISweep,
    minimum: number,
  ): boolean {
    const position: (u: number) => IAutoMovieVector3 =
      AutoMovieEngineVector3.prepareLerp(from.position, to.position);
    const rotation: (u: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareSlerp(from.rotation, to.rotation);
    const travel: number = AutoMovieEngineVector3.distance(from.position, to.position) +
      sweep.radius(ZERO) * AutoMovieEngineQuaternion.angle(from.rotation, to.rotation);
    return clearsSweep(
      (u: number): number =>
        sweep.gap({ position: position(u), rotation: rotation(u) }),
      travel,
      minimum,
    );
  }

  /*
   * The terminal angle at or below the material's fall that leaves both hands
   * the audit skin's distance from the partner. Probe upward from the preferred
   * angle, then refine the first crossing bracket.
   * Parameter limit: The angle permitted by the medal and chest, in degrees.
   * Parameter gap: The smaller of the hands' signed clearances at the angle, in
   * metres.
   * Returns: The admitted terminal angle, or undefined when no bracket clears.
   */
  export function settledFall(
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

  /*
   * Arc length of the loop's front as it falls about the side-to-side axis
   * through the nape.
   * Parameter front: The front point in the loop's frame.
   * Parameter wear: The fixed nape point in the loop's frame.
   * Returns: Metres travelled by the front at a fall angle in degrees.
   */
  export function prepareFallArc(
    front: IAutoMovieVector3,
    wear: IAutoMovieVector3,
  ): (degrees: number) => number {
    const radius: number = Math.hypot(front.y - wear.y, front.z - wear.z);
    return (degrees: number): number => (radius * degrees * Math.PI) / 180;
  }

  /*
   * Certify the whole span of a signed-distance function by subdivision. A
   * signed distance changes by at most the distance its probe travels, and the
   * minimum of such distances inherits the same bound. The midpoint's remaining
   * margin therefore covers a whole subspan when it exceeds the maximum probe
   * travel from that midpoint to either end.
   * Parameter gap: The minimum signed distance along a uniform parameter.
   * Parameter travel: The largest change in probe position per unit parameter.
   * Parameter minimum: The required clearance, metres.
   * Returns: Whether all points of the span have the clearance.
   */
  export function clearsSweep(
    gap: (ratio: number) => number,
    travel: number,
    minimum: number,
  ): boolean {
    function check(start: number, end: number): boolean {
      const mid: number = (start + end) / 2;
      const margin: number = gap(mid) - minimum;
      const movement: number = (travel * (end - start)) / 2;
      if (margin >= movement) return true;
      return (
        margin >= 0 &&
        movement > SWEEP_RESOLUTION &&
        check(start, mid) &&
        check(mid, end)
      );
    }
    return gap(0) >= minimum && gap(1) >= minimum && check(0, 1);
  }

  /*
   * Bind the loop to the partner's fixed receiving frames before adding the
   * presentation and the hand clearances. As in Godot's skeleton binding,
   * the reference geometry is resolved before the varying transforms.
   */
  export function prepare(props: IProps): IPlacement {
    function region(
      name: AutoMovieHumanoidRegion,
    ): IAutoMovieMotionHumanStrikingBody.IRegionResult {
      return StrikingBody.prepareRegion(props.body, name)(props.bones);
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
      stops(start, handGap, admit): IStops {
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

    function path(start: IAutoMovieRigidTransform, handGap?: IHandGap): IPath {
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
      handGap?: IHandGap,
      admit?: AdmitSpan,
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
          const sweeps: IHandGap["sweeps"] = handGap.sweeps;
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

  /** The `sweeps` of `IHandGap`. */
  export interface IHandGapSweeps {
    /*
     * Passage around the head, when both hands hold the loop.
     */
    assisted: ISweep;

    /*
     * Final placement by the carrier alone.
     */
    carried: ISweep;

    /** The lift while the second grip is still free. */
    approaching: ISweep;

    /** The final wear contact with both grips still held. */
    seating: ISweep;
  }

  interface ICourse {
    keys: readonly IKey[];
    lengths: readonly number[];
    released: boolean;
  }

  /*
   * One key frame and the loop point it pivots on into the next.
   */
  interface IKey {
    /*
     * The loop's world frame.
     */
    frame: IAutoMovieRigidTransform;

    /*
     * The loop point, in its own frame, the segment from this key pivots on.
     */
    pivot: IAutoMovieVector3;
  }

  /*
   * Check a translation of the pivot combined with the shortest rotation.
   */
  function clear(a: IKey, b: IKey, sweep: ISweep): boolean {
    const pivotOf: ReturnType<typeof preparePivot> = preparePivot(a.pivot);
    const move: ReturnType<typeof prepareBetween> = prepareBetween(a, b);
    const travel: number =
      AutoMovieEngineVector3.distance(pivotOf(a.frame), pivotOf(b.frame)) +
      sweep.radius(a.pivot) *
        AutoMovieEngineQuaternion.angle(a.frame.rotation, b.frame.rotation);
    return clearsSweep(
      (ratio: number): number => sweep.gap(move(ratio)),
      travel,
      AutoMovieEngineFilmTolerance.SELF,
    );
  }

  /*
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

  /*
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
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/*
 * How far above the crown the loop's plane passes, metres (provisional: clear
 * of the hair).
 */
const CLEAR: number = 0.06;

/*
 * How far off the chest the loop's front rests beyond the holding hands'
 * clearance (`IProps.clearance`), metres: half a pendant's thickness.
 */
const REST: number = 0.003;

/*
 * How finely the front's fall is searched, degrees.
 */
const STEP: number = 1;

/*
 * Refuse an unresolved sweep within one hundredth of the skin distance.
 */
const SWEEP_RESOLUTION: number = AutoMovieEngineFilmTolerance.SELF / 100;

/*
 * The model's up, along which a loop's normal lies.
 */
const NORMAL: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * The model's forward, from a loop's back toward its front.
 */
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/*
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

/*
 * A loop point's world place on a frame.
 */
function preparePivot(
  local: IAutoMovieVector3,
): (frame: IAutoMovieRigidTransform) => IAutoMovieVector3 {
  return (frame: IAutoMovieRigidTransform): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, local),
    );
}
