import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { boundCurveDerivative } from "./boundCurveDerivative";

const DEG_TO_RAD: number = Math.PI / 180;

/**
 * Certified upper bound on every collider point's Euclidean speed over
 * `[from, to]` for FCL conservative advancement (`fcl` `ae86ecde78`,
 * `mesh_conservative_advancement_traversal_node-inl.h:150-164`, BSD-3-Clause;
 * Mirtich 1996).
 *
 * Returns `0` when the body holds still, a finite bound
 * `v_root + omega_root * bodyReach + sum(omega_joint * distalReach[bone])`
 * on pure `root`/`joint` segments, and `undefined` whenever a posture/limb
 * track, layer, overlay, stop, active transition offset, or segment seam could
 * exceed the bound.
 */
export function prepareBodySpeed(
  person: Pick<IAutoMovieMotionHumanSegment.IPerson, "layers" | "overlays">,
  segments: readonly IAutoMovieMotionHumanSegment[],
  still: (from: number, to: number) => boolean,
  bodyReach: number,
  distalReach: Float64Array,
): (from: number, to: number) => number | undefined {
  const hasLayersOrOverlays: boolean =
    person.layers.length !== 0 || person.overlays.length !== 0;

  return (from: number, to: number): number | undefined => {
    if (still(from, to)) return 0;
    if (hasLayersOrOverlays) return undefined;
    if (segments.length === 0) return 0;
    const firstEntry: number = segments[0]!.entryTime;
    const lastEnd: number = segments[segments.length - 1]!.end;
    if (to <= firstEntry || from >= lastEnd) return 0;

    let covering: IAutoMovieMotionHumanSegment | undefined;
    for (let i: number = 0; i < segments.length; ++i) {
      const seg: IAutoMovieMotionHumanSegment = segments[i]!;
      if (seg.end <= from || seg.entryTime >= to) continue;
      if (covering !== undefined) return undefined;
      covering = seg;
    }
    if (covering === undefined) return 0;
    if (from < covering.entryTime || to > covering.end) return undefined;
    if (covering.stops.length !== 0 || covering.anchors !== undefined)
      return undefined;
    const transition: IAutoMovieMotionHumanSegment.ITransition | undefined =
      covering.transition;
    if (
      transition !== undefined &&
      transition.offset !== undefined &&
      transition.duration > 0 &&
      from < transition.cut + transition.duration
    )
      return undefined;

    const tracks: readonly IAutoMovieMotionHumanPreparedTrack[] =
      covering.composed.motion.tracks;
    let rootV: number = 0;
    let rootW: number = 0;
    let addRootV: number = 0;
    let addRootW: number = 0;
    const jointBase: Map<number, number> = new Map();
    const jointAdd: Map<number, number> = new Map();

    for (let i: number = 0; i < tracks.length; ++i) {
      const track: IAutoMovieMotionHumanPreparedTrack = tracks[i]!;
      if (track.type === "prop") continue;
      if (track.type !== "root" && track.type !== "joint") return undefined;
      if (track.end <= from || track.start >= to) continue;
      if (
        track.source !== undefined ||
        track.weight !== undefined ||
        track.mask !== undefined ||
        track.start > from ||
        track.end < to
      )
        return undefined;
      if (track.type === "root") {
        const rootTrack: IAutoMovieMotionHumanPreparedRoot = track;
        if (rootTrack.input !== undefined) return undefined;
        const dp = boundCurveDerivative(rootTrack.position, from, to);
        const dr = boundCurveDerivative(rootTrack.rotation, from, to);
        if (dp === undefined || dr === undefined) return undefined;
        const v: number = Math.hypot(dp[0], dp[1], dp[2]);
        const w: number = Math.hypot(dr[0], dr[1], dr[2]);
        if (rootTrack.blend === "add") {
          addRootV += v;
          addRootW += w;
        } else {
          rootV = v;
          rootW = w;
          addRootV = 0;
          addRootW = 0;
        }
      } else {
        const jointTrack: IAutoMovieMotionHumanPreparedJoint = track;
        const da = boundCurveDerivative(jointTrack.angles, from, to);
        if (da === undefined) return undefined;
        const wRad: number = (da[0] + da[1] + da[2]) * DEG_TO_RAD;
        const boneIdx: number = AutoMovieEngineBoneIndex[jointTrack.bone];
        if (jointTrack.blend === "add") {
          jointAdd.set(boneIdx, (jointAdd.get(boneIdx) ?? 0) + wRad);
        } else {
          jointBase.set(boneIdx, wRad);
          jointAdd.delete(boneIdx);
        }
      }
    }

    let total: number =
      rootV + addRootV + (rootW + addRootW) * bodyReach;
    for (const [boneIdx, w] of jointBase)
      total += w * (distalReach[boneIdx] ?? 0);
    for (const [boneIdx, w] of jointAdd)
      total += w * (distalReach[boneIdx] ?? 0);
    return Number.isFinite(total)
      ? total * (1 + 8 * Number.EPSILON)
      : undefined;
  };
}
