import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import type { IClipBody } from "./IClipBody";
import type { IClipFrame } from "./IClipFrame";
import type { IClipPose } from "./IClipPose";
import type { IClipPoseRate } from "./IClipPoseRate";
import type { IClipRow } from "./IClipRow";
import type { IClipSpent } from "./IClipSpent";
import { compareClipPoses } from "./compareClipPoses";
import { measureClipReach } from "./measureClipReach";
import { prepareClipGaps } from "./prepareClipGaps";
import type { prepareClipRows } from "./prepareClipRows";

/**
 * Prepare to prove that joined cubics hold every link, site and attitude within the tolerance around a sample.
 *
 * Lever arms bound most samples without a pose. Where they do not suffice, the joined pose and the poses of
 * both inner controls are placed, and only what the rig adds by turning on within the gap is bounded.
 */
export function prepareClipProof({ rig, led, tolerance, frames, poses, rates, rows, place, bodyAt, sweep, spentAt }: {
  readonly rig: IAutoMovieResolvedRig;
  readonly led: readonly ILedCoordinate[];
  readonly tolerance: AutoMovieKinematicsClipFitting.IProps["tolerance"];
  readonly frames: readonly IClipFrame[];
  readonly poses: readonly IClipPose[];
  readonly rates: readonly IClipPoseRate[];
  readonly rows: ReturnType<typeof prepareClipRows>;
  readonly place: (links: Float64Array) => IClipBody;

  /** The swept links at a sample. */
  readonly bodyAt: (index: number) => Float64Array;

  /** Place the links for a pose. */
  readonly sweep: (pose: IClipPose) => Float64Array;

  /** The part of the tolerance that is spent already on both sides of a sample. Absent, none. */
  readonly spentAt?: (index: number) => IClipSpent;
}): (props: {
  readonly from: number;
  readonly to: number;

  /** The sample, between both. */
  readonly at: number;

  /** The joined cubics there. */
  readonly joined: IClipRow;

  /** Their pose, its followers where their laws have them. */
  readonly pose: IClipPose;
}) => {
  /** Metres at the sample, or a bound of them. */
  readonly distance: number;

  /** The same in degrees. */
  readonly angle: number;

  /**
   * Whether the sample and the inner controls beside it prove their part of the tolerance. A gap between two samples
   * is proved when both of them, or the one beside a key, do so.
   */
  readonly isProved: boolean;
} {
  const reach: Float64Array = measureClipReach(rig, led, frames, poses, rates);
  const gapOf = prepareClipGaps(rig, led, reach);

  /** The samples that were compared with joined poses, each with its sites. */
  const placed: Map<number, IClipBody> = new Map();
  const sampled = (at: number): IClipBody => {
    const known: IClipBody = placed.get(at) ?? place(bodyAt(at));
    placed.set(at, known);
    return known;
  };

  /** Bound the miss at the sample itself by the lever arms. */
  const boundSample = (pose: IClipPose, at: number): ReturnType<typeof compareClipPoses> => {
    const { root, values } = poses[at]!;
    const about: number = AutoMovieGeometryQuaternion.angle(quaternionAt(pose.root, 3), quaternionAt(root, 3));
    let distance: number = AutoMovieGeometryVector3.distance(vectorAt(pose.root, 0), vectorAt(root, 0)) + about * reach[0]!;
    let angle: number = AutoMovieGeometryMath.degrees(about);
    for (const [c, { link, unit }] of rig.coordinates.entries()) {
      if (link < 0) continue;
      const change: number = Math.abs(pose.values[c]! - values[c]!);
      if (change === 0) continue;
      distance += unit === "deg" ? AutoMovieGeometryMath.radians(change) * reach[link]! : change;
      if (unit === "deg") angle += change;
    }
    return { distance, angle };
  };

  return ({ from, to, at, joined, pose }) => {
    const spent: IClipSpent | undefined = spentAt?.(at);
    const farthest: number = tolerance.distance - (spent?.distance ?? 0);
    const most: number = tolerance.angle - (spent?.angle ?? 0);
    const widest: number = AutoMovieGeometryMath.radians(most);
    const isNear = ({ distance, angle }: ReturnType<typeof compareClipPoses>): boolean =>
      distance <= farthest && angle <= most;
    const known: IClipRow = rows.sample(at);
    const gaps = [at + 1, at - 1].map((next) => gapOf({
      known,
      joined,
      far: () => ({ known: rows.sample(next), joined: rows.join(from, to, next) }),
      step: (frames[next]!.time - frames[at]!.time) / 3,
    }));
    const sums = gaps.map((gap) => gap.sum());
    if (sums.every(({ distance, turn }) => distance <= farthest && turn <= widest))
      return { ...boundSample(pose, at), isProved: true };

    const sample = compareClipPoses(place(sweep(pose)), sampled(at));
    if (!isNear(sample)) return { ...sample, isProved: false };
    const isProved: boolean = gaps.every((gap, side) => {
      const sum = sums[side]!;
      const holds = (miss: ReturnType<typeof compareClipPoses>, isInner: boolean): boolean => {
        // Along the way from the recorded pose to the joined one, a control moves a link by no more than
        // either bound. So each quantity and each control can take its lesser one.
        const { distance, turn } = gap.beyond(isInner);
        return Math.min(sum.distance, miss.distance + distance) <= farthest &&
          Math.min(sum.turn, AutoMovieGeometryMath.radians(miss.angle) + turn) <= widest;
      };
      const control: IClipPose | null = gap.control();
      if (control === null) return holds(sample, false);
      const inner = compareClipPoses(place(sweep(control)), sampled(at));
      return isNear(inner) && holds(sample, false) && holds(inner, true);
    });
    return { ...sample, isProved };
  };
}
