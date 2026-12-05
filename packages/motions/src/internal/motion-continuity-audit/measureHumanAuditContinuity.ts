import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineBoneNames,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditContinuity,
  IAutoMovieMotionHumanAuditMeasure,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanAuditSampleTimes } from "../motion-audit-timing/readHumanAuditSampleTimes";
import type { IHumanAuditJointPoints } from "./IHumanAuditJointPoints";
import { prepareHumanAuditJointPoints } from "./prepareHumanAuditJointPoints";
import { prepareHumanAuditQuarter } from "./prepareHumanAuditQuarter";
import { readHumanAuditDisplacementLength } from "./readHumanAuditDisplacementLength";

/** Read joint jumps, reversals and speed independently of travelling hips. */
export function measureHumanAuditContinuity(
  motion: IAutoMovieMotionHumanAuditMotion,
  subject: string,
  rate: number = 24,
  limit: number = 0.005,
  floor: number = 0,
): IAutoMovieMotionHumanAuditContinuity.IResult {
  const times: number[] = readHumanAuditSampleTimes(
    0,
    motion.end,
    rate,
  );
  const points: (t: number) => IHumanAuditJointPoints = prepareHumanAuditJointPoints(motion, subject);
  const quarter: ReturnType<typeof prepareHumanAuditQuarter> = prepareHumanAuditQuarter(points, limit);
  const frames: IHumanAuditJointPoints[] = times.map(points);
  const result: IAutoMovieMotionHumanAuditContinuity.IResult = {
    jump: { value: 0, time: 0, where: "none" },
    reversal: { value: 0, time: 0, where: "none" },
    speed: { value: 0, time: 0, where: "none" },
  };
  // The reversal's own instants across two grid intervals: the grid's
  // own three when it is as fine as the reversal's, else as many equal
  // intervals as make each no longer than `1 / REVERSAL`.
  function finer(i: number): IFiner {
    const span: number = times[i + 2]! - times[i]!;
    const count: number = Math.max(2, Math.ceil(span * REVERSAL - 1e-9));
    const instants: number[] = Array.from(
      { length: count + 1 },
      (_: unknown, k: number): number => times[i]! + (span * k) / count,
    );
    return {
      times: instants,
      frames:
        instants.length === 3
          ? [frames[i]!, frames[i + 1]!, frames[i + 2]!]
          : instants.map(points),
    };
  }
  const hips: number = AutoMovieEngineBoneIndex.hips;
  for (let i: number = 0; i + 1 < times.length; i++) {
    let departs: boolean = false;
    // The body's bulk motion over the interval, read at the hips.
    const hipsHere: IAutoMovieVector3 | undefined =
      frames[i]![hips];
    const hipsNext: IAutoMovieVector3 | undefined = frames[i + 1]![hips];
    const hx: number =
      hipsHere === undefined || hipsNext === undefined
        ? 0
        : hipsNext.x - hipsHere.x;
    const hy: number =
      hipsHere === undefined || hipsNext === undefined
        ? 0
        : hipsNext.y - hipsHere.y;
    const hz: number =
      hipsHere === undefined || hipsNext === undefined
        ? 0
        : hipsNext.z - hipsHere.z;
    for (let b: number = 0; b < AutoMovieEngineBoneNames.length; ++b) {
      if (frames[i]![b] === undefined) continue;
      const bone: AutoMovieHumanoidBone = AutoMovieEngineBoneNames[b]!;
      // This interval's displacement, the one before and the one after (this
      // one's at either end of the motion), a component each: the numbers
      // the vector forms gave, without a record per displacement.
      const here: IAutoMovieVector3 = frames[i]![b]!;
      const next: IAutoMovieVector3 = frames[i + 1]![b]!;
      const nx: number = next.x - here.x;
      const ny: number = next.y - here.y;
      const nz: number = next.z - here.z;
      let bx: number = nx;
      let by: number = ny;
      let bz: number = nz;
      if (i > 0) {
        const last: IAutoMovieVector3 = frames[i - 1]![b]!;
        bx = here.x - last.x;
        by = here.y - last.y;
        bz = here.z - last.z;
      }
      let ax: number = nx;
      let ay: number = ny;
      let az: number = nz;
      if (i + 2 < times.length) {
        const far: IAutoMovieVector3 = frames[i + 2]![b]!;
        ax = far.x - next.x;
        ay = far.y - next.y;
        az = far.z - next.z;
      }
      const travelled: number = Math.hypot(nx, ny, nz);
      const speed: number =
        Math.hypot(nx - hx, ny - hy, nz - hz) / (times[i + 1]! - times[i]!);
      if (speed > result.speed.value)
        result.speed = { value: speed, time: times[i]!, where: bone };
      const coarse: number =
        i + 2 < times.length
          ? -(nx * ax + ny * ay + nz * az) /
            Math.max(travelled, Math.hypot(ax, ay, az))
          : 0;
      if (coarse > result.reversal.value && coarse <= floor)
        result.reversal = {
          value: coarse,
          time: times[i + 1]!,
          where: bone,
        };
      else if (coarse > result.reversal.value) {
        // A turn on the grid, read on the reversal's own intervals across
        // its two grid intervals when the grid is coarser than they are.
        // A smooth turn goes out and back less over the shorter intervals
        // than over the grid's, and a spike at a grid instant reads its
        // height on both, so a turn the grid reads below the worst found,
        // or below the caller's floor, is not read again.
        const read: IFiner = finer(i);
        for (let k: number = 0; k + 2 < read.frames.length; k++) {
          const out: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            read.frames[k + 1]![b]!,
            read.frames[k]![b]!,
          );
          const back: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            read.frames[k + 2]![b]!,
            read.frames[k + 1]![b]!,
          );
          const opposed: number = -AutoMovieEngineVector3.dot(out, back);
          if (opposed <= 0) continue;
          const reversal: number =
            opposed / Math.max(readHumanAuditDisplacementLength(out), readHumanAuditDisplacementLength(back));
          if (reversal > result.reversal.value)
            result.reversal = {
              value: reversal,
              time: read.times[k + 1]!,
              where: bone,
            };
        }
      }
      if (i >= 2 && i + 3 < times.length) {
        // Away from the ends, the displacement is predicted from the two
        // on each side by the quadratic through them, exact for any path
        // whose third derivative is constant: a smooth joint departs from
        // it by its fourth derivative times the interval to the fourth,
        // while a step departs by the step, so smooth fast motion (a
        // rider on a trot) is not quartered for nothing.
        const before: IAutoMovieVector3 = frames[i - 2]![b]!;
        const after: IAutoMovieVector3 = frames[i + 3]![b]!;
        const last: IAutoMovieVector3 = frames[i - 1]![b]!;
        const far: IAutoMovieVector3 = frames[i + 2]![b]!;
        const px: number =
          (-(last.x - before.x) + 4 * bx + 4 * ax - (after.x - far.x)) / 6;
        const py: number =
          (-(last.y - before.y) + 4 * by + 4 * ay - (after.y - far.y)) / 6;
        const pz: number =
          (-(last.z - before.z) + 4 * bz + 4 * az - (after.z - far.z)) / 6;
        if (Math.hypot(nx - px, ny - py, nz - pz) > limit) departs = true;
      } else if (
        Math.hypot(
          nx - (bx + ax) / 2,
          ny - (by + ay) / 2,
          nz - (bz + az) / 2,
        ) > limit
      )
        departs = true;
    }
    if (!departs) continue;
    const left: IAutoMovieMotionHumanAuditMeasure = quarter(
      times[i]!,
      times[i + 1]!,
      frames[i]!,
      frames[i + 1]!,
      0,
    );
    if (left.value > result.jump.value) result.jump = left;
  }
  return result;
}

/** Resolve apparent reversals at no less than 24 samples per second. */
const REVERSAL: number = 24;

interface IFiner {
  /**
   * The instants, film seconds.
   */
  times: readonly number[];

  /**
   * The joint centres at each.
   */
  frames: readonly IHumanAuditJointPoints[];
}
