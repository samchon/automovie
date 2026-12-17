import {
  AutoMovieCoreMotionSampling,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePlaceHumanArm } from "../../arm-placement/preparePlaceHumanArm";
import type { IHumanArmTrajectoryDetour } from "../clearance/IHumanArmTrajectoryDetour";
import { prepareHumanArmDetourWeight } from "../clearance/prepareHumanArmDetourWeight";
import type { ISite as IHumanArmTrajectoryModelSite } from "../human-arm-trajectory-model/ISite";
import { UNIT as HUMAN_ARM_TRAJECTORY_MODEL_UNIT } from "../human-arm-trajectory-model/UNIT";
import { prepareRanged as humanArmTrajectoryModelPrepareRanged } from "../human-arm-trajectory-model/prepareRanged";
import {
  prepareHumanArmTrajectoryBridge,
} from "../solver/prepareHumanArmTrajectoryBridge";
import { HUMAN_ARM_TRAJECTORY_SPEED } from "../timing/HUMAN_ARM_TRAJECTORY_SPEED";
import type {
  IHumanArmTrajectoryLayScope,
} from "./IHumanArmTrajectoryLayScope";
import type {
  IHumanArmTrajectoryLayTransport,
} from "./IHumanArmTrajectoryLayTransport";
import {
  prepareHumanArmTrajectoryEffector,
} from "./prepareHumanArmTrajectoryEffector";

/**
 * Bind a transport to two fixed endpoints for the duration of admission.
 *
 * Call without detours for the initial wrist bridge. A retry supplies a
 * joint path, with an empty list for the original straight blend. Only a
 * reach or return that sets its own speed needs the original pace.
 */
export function prepareHumanArmTrajectoryLay(
  scope: IHumanArmTrajectoryLayScope,
  from: number,
  to: number,
  needPace: boolean,
): (
  detours?: readonly IHumanArmTrajectoryDetour[],
) => IHumanArmTrajectoryLayTransport {
  const { context, read, times, x }: IHumanArmTrajectoryLayScope = scope;
  const start: number = times[from]!;
  const length: number = times[to]! - start;
  const single: boolean = to - from === 1;
  if (length <= 0 || (single && !needPace))
    return (): IHumanArmTrajectoryLayTransport => ({
      ratios: along([]), pace: 0, effector: false, poses: undefined,
    });
  const ends: [readonly number[], readonly number[]][] = x.map(
    (
      arm: readonly (readonly number[])[],
    ): [readonly number[], readonly number[]] =>
      [arm[from]!, arm[to]!],
  );
  const arms: readonly IArm[] = context.setups.map(
    (setup: IAutoMovieMotionHumanArmGeometry.ISetup, a: number): IArm => ({
      setup,
      start: context.frames[a]![from]!,
      ranged: humanArmTrajectoryModelPrepareRanged(context, a),
    }),
  );
  // The waypoints on the minimum-jerk time law (Flash and Hogan 1985): the
  // ratio of the arc reached at a ratio `w` of the span is `10 w^3 - 15 w^4 +
  // 6 w^5`, whose peak speed is `HumanArmTrajectoryModel.UNIT` times the arc
  // over the span, the law's own pace on a straight lay.
  const reached: number[] = [];
  if (!single) {
    const { share }: ReturnType<typeof AutoMovieCoreMotionSampling.prepareMinimumJerk> =
      AutoMovieCoreMotionSampling.prepareMinimumJerk();
    for (let k: number = from + 1; k < to; ++k)
      reached.push(share((times[k]! - start) / length));
  }
  // Each waypoint's place along the transport, at its waypoint.
  function along(inner: readonly number[]): number[] {
    const places: number[] = [];
    places[from] = 0;
    places[to] = 1;
    inner.forEach((ratio: number, i: number): void => {
      places[from + 1 + i] = ratio;
    });
    return places;
  }
  function blend(a: number, ratio: number): number[] {
    return mix(ends[a]![0], ends[a]![1], ratio);
  }
  function measure(path: typeof blend): number[] {
    function placed(
      ratio: number,
    ): IAutoMovieMotionHumanArmGeometry.IPlaced[] {
      return arms.map(
        (
          arm: IArm,
          a: number,
        ): IAutoMovieMotionHumanArmGeometry.IPlaced =>
          (arm.placing ??= preparePlaceHumanArm(arm.setup, false)(arm.start))(
            arm.ranged(path(a, ratio)),
          ),
      );
    }
    const arcs: number[] = [0];
    let before: IAutoMovieMotionHumanArmGeometry.IPlaced[] = placed(0);
    for (let s: number = 1; s <= ARC; ++s) {
      const now: IAutoMovieMotionHumanArmGeometry.IPlaced[] = placed(s / ARC);
      let step: number = 0;
      for (let a: number = 0; a < now.length; ++a)
        for (const p of HUMAN_ARM_TRAJECTORY_SPEED)
          step = Math.max(
            step,
            AutoMovieCoreVector3.length(
              AutoMovieCoreVector3.subtract(
                now[a]!.probes[p]![0],
                before[a]!.probes[p]![0],
              ),
            ),
          );
      arcs.push(arcs[s - 1]! + step);
      before = now;
    }
    return arcs;
  }
  // Only this transport can reuse the straight arc. A changed detour needs
  // its own distances even though it keeps the original speed bound.
  let straight: readonly number[] | undefined = needPace
    ? measure(blend)
    : undefined;
  const pace: number = straight === undefined
    ? 0
    : (HUMAN_ARM_TRAJECTORY_MODEL_UNIT * straight[ARC]!) / length;
  return (
    detours?: readonly IHumanArmTrajectoryDetour[],
  ): IHumanArmTrajectoryLayTransport => {
    // A single interval has a pace but no interior waypoint to lay.
    if (single)
      return { ratios: along([]), pace, effector: false, poses: undefined };

    // Lay a shoulder-relative sweep unless an end requires a material
    // approach. Each endpoint is expressed in its own carrier frame. The
    // joint arc is the alternative where the analytic wrist path falls
    // outside the arm's admitted space.
    if (detours === undefined) {
      const bridge: ReturnType<typeof prepareHumanArmTrajectoryBridge> =
        prepareHumanArmTrajectoryBridge(times.slice(from, to + 1), reached);
      const tried: number[][][] | undefined = bridge(
        ends,
        arms.map(
          (
            arm: IArm,
            a: number,
          ): ReturnType<ReturnType<typeof prepareHumanArmTrajectoryEffector>> => {
            const { sites }: IHumanArmTrajectoryLayScope["read"]["arms"][number] =
              read.arms[a]!;
            const leaves: IHumanArmTrajectoryModelSite | undefined = sites[from];
            const meets: IHumanArmTrajectoryModelSite | undefined = sites[to];
            const contact: IAutoMovieVector3 | undefined =
              leaves?.rotation !== undefined &&
                (leaves.transportContact || leaves.touch === true || leaves.skinDistance !== undefined)
                ? leaves.contact
                : meets?.rotation !== undefined &&
                    (meets.transportContact || meets.touch === true || meets.skinDistance !== undefined)
                  ? meets.contact
                  : undefined;
            return prepareHumanArmTrajectoryEffector(arm.setup, arms.length === 2)(
              { frame: arm.start, coordinates: ends[a]![0] },
              { frame: context.frames[a]![to]!, coordinates: ends[a]![1] },
              contact,
            );
          },
        ),
        blend,
      );
      if (tried !== undefined)
        return {
          ratios: along(reached),
          pace,
          effector: true,
          poses: tried.map((rows: number[][], a: number): number[][] =>
            rows.map((row: number[]): number[] => arms[a]!.ranged(row)),
          ),
        };
    }

    // The waypoints on the minimum-jerk time law of the arc. A detour's
    // longer arc, or a base whose own change adds to a probe's step, can
    // pass the pace; the reading below refuses that stretch to the
    // optimiser, which alone may leave the closed form.
    const bumps: readonly IBump[] = (detours ?? []).map(
      ({ ratio, delta }: IHumanArmTrajectoryDetour): IBump => ({
        weight: prepareHumanArmDetourWeight(ratio),
        delta,
      }),
    );
    function path(a: number, ratio: number): number[] {
      const out: number[] = blend(a, ratio);
      for (const { weight, delta } of bumps) {
        const w: number = weight(ratio);
        if (w > 0)
          delta[a]!.forEach((v: number, d: number): void => {
            out[d]! += w * v;
          });
      }
      return out;
    }
    const arcs: readonly number[] = bumps.length === 0
      ? (straight ??= measure(blend))
      : measure(path);
    const arc: number = arcs[ARC]!;
    const ratios: number[] = [];
    let s: number = 1;
    for (const w of reached) {
      const distance: number = arc * w;
      while (s < ARC && arcs[s]! < distance) ++s;
      const span: number = arcs[s]! - arcs[s - 1]!;
      ratios.push(
        (s - 1 + (span > 1e-12 ? (distance - arcs[s - 1]!) / span : 0)) / ARC,
      );
    }
    return {
      ratios: along(ratios),
      pace,
      effector: false,
      poses: arms.map((arm: IArm, a: number): number[][] =>
        ratios.map((ratio: number): number[] => arm.ranged(path(a, ratio))),
      ),
    };
  };
}

/**
 * What every lay of a transport reads of one arm.
 */
interface IArm {
  /**
   * Its setup.
   */
  setup: IAutoMovieMotionHumanArmGeometry.ISetup;

  /**
   * Its frame at the transport's first waypoint.
   */
  start: IAutoMovieMotionHumanArmGeometry.IFrame;

  /**
   * Its coordinates projected onto their ranges.
   */
  ranged: ReturnType<typeof humanArmTrajectoryModelPrepareRanged>;

  /**
   * Its coordinates placed in its frame at the first waypoint.
   */
  placing?: ReturnType<ReturnType<typeof preparePlaceHumanArm>>;
}

/**
 * A detour as the path takes it.
 */
interface IBump {
  /**
   * Its weight at a ratio of the path.
   */
  weight: ReturnType<typeof prepareHumanArmDetourWeight>;

  /**
   * Each arm's change.
   */
  delta: readonly (readonly number[])[];
}

/**
 * A blend of two coordinate lists by a weight.
 */
function mix(p: readonly number[], q: readonly number[], w: number): number[] {
  return p.map((v: number, d: number): number => v + (q[d]! - v) * w);
}

/**
 * The samples a laid transport's arc is read on (provisional: under a degree of
 * any joint's travel apiece on a daily reach).
 */
const ARC: number = 48;
