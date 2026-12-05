import { AutoMovieEngineKeyframeSearch, AutoMovieEngineMotionCycle } from "@automovie/engine";
import type {
  IAutoMovieGaitTable,
  IAutoMovieMotionCycle,
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedFailure,
  IAutoMovieMotionTrajectory,
  IAutoMovieSpeedProfile,
} from "@automovie/interface";
import { type ILeggedStancesResult } from "../leggedStances-operations/ILeggedStancesResult";
import { planLeggedStances } from "../leggedStances-operations/planLeggedStances";
import { type ILeggedStride } from "../leggedStrides-operations/ILeggedStride";
import { planLeggedStrides } from "../leggedStrides-operations/planLeggedStrides";
import { type ILeggedTableReading } from "../leggedTable-operations/ILeggedTableReading";
import { readLeggedTablePairs } from "../leggedTable-operations/readLeggedTablePairs";
import { wrapLeggedTablePhase } from "../leggedTable-operations/wrapLeggedTablePhase";
import { prepareLeggedLead } from "../prepareLeggedLead";

/**
 * Footfall planning shared by the cue-only and posed plans.
 */
export function planFootfalls<Gait extends string, Effector extends string>(
  props: IAutoMovieMotionLegged.IProps<Gait, Effector, string>,
  reading: ILeggedTableReading<Gait, Effector>,
):
  | IAutoMovieMotionLegged.ISuccess<Gait, Effector>
  | IAutoMovieMotionLeggedFailure {
  const defect: IAutoMovieMotionLeggedFailure | null = admit(props);
  if (defect !== null) return defect;
  // `admit` refuses a timed or jerk-capped trajectory, whose profile is null.
  const profile: IAutoMovieSpeedProfile.IProfile = props.trajectory.profile!;
  const standing: boolean = props.trajectory.at(profile.start).speed === 0;
  const strides: ILeggedStride<Gait>[] | IAutoMovieMotionLeggedFailure =
    planLeggedStrides({
      reading,
      trajectory: props.trajectory,
      profile,
      cues: props.cues ?? [],
      direct: props.transition?.direct ?? 1,
      dissociating: props.transition?.dissociating ?? 2.5,
      lead: prepareLeggedLead(props.trajectory),
      standing,
    });
  if (!Array.isArray(strides)) return strides;
  const feet: ILeggedStancesResult<Effector> | IAutoMovieMotionLeggedFailure =
    planLeggedStances({
      reading,
      strides,
      trajectory: props.trajectory,
    });
  if ("success" in feet) return feet;
  // Each stride's footfalls, stated once and read by the published clock too.
  const footfalls: IAutoMovieMotionCycle.IFootfall[][] = strides.map(
    prepareFootfalls(reading),
  );
  return {
    success: true,
    value: {
      cycle: clock(strides, footfalls),
      strides: strides.map(
        (
          stride: ILeggedStride<Gait>,
        ): IAutoMovieMotionLegged.IStride<Gait, Effector> => ({
          index: stride.index,
          start: stride.start,
          end: stride.end,
          gait: stride.gait,
          lead: stride.lead,
          footfalls: footfalls[stride.index]!,
          settled: stride.settled,
          pairs: readLeggedTablePairs(reading, stride.slots)
            .map(
              (found: {
                pair: IAutoMovieMotionLegged.IPair<Effector>;
              }): IAutoMovieMotionLegged.IPair<Effector> => found.pair,
            ),
        }),
      ),
      stances: feet.stances,
      instants: feet.instants,
    },
  };
}

/**
 * The first defect of the props, in the order a reader fixes them: the trajectory,
 * the body, the cues and the transition.
 */
function admit<Gait extends string, Effector extends string>(
  props: IAutoMovieMotionLegged.IProps<Gait, Effector, string>,
): IAutoMovieMotionLeggedFailure | null {
  function refuse(
    axis: string,
    value: unknown,
    reason: string,
    fix: string,
    feasible: IAutoMovieMotionLegged.IRange | null = null,
  ): IAutoMovieMotionLeggedFailure {
    return { success: false, axis, value, feasible, reason, fix };
  }
  const trajectory: IAutoMovieMotionTrajectory.IPlan = props.trajectory;
  if (trajectory.profile === null)
    return trajectory.trajectory.kind === "timed"
      ? refuse(
          "trajectory",
          trajectory.trajectory.kind,
          "a timed trajectory has no speed profile to time strides by",
          "plan the path as a trajectory of legs",
        )
      : refuse(
          "trajectory.jerk",
          trajectory.trajectory.jerk,
          "a jerk-capped trajectory has no constant-acceleration speed profile to time strides by",
          "plan the trajectory without a jerk cap",
        );
  const legs: readonly IAutoMovieMotionTrajectory.ILeg[] = (
    trajectory.trajectory as IAutoMovieMotionTrajectory.ITrajectory
  ).legs;
  const backward: number = legs.findIndex(
    (leg: IAutoMovieMotionTrajectory.ILeg): boolean => leg.reverse === true,
  );
  if (backward >= 0 && props.table.backward === undefined)
    return refuse(
      `trajectory.legs[${backward}].reverse`,
      true,
      "the species' gait table names no backward gait to back in",
      "drive the leg forward, or plan a species that backs",
    );
  const body: IAutoMovieMotionLegged.IBody = props.body;
  if (body.withers <= 0)
    return refuse(
      "body.withers",
      body.withers,
      "a height is positive",
      "give the withers height in metres",
      { type: "range", minimum: 0, maximum: null, unit: "m" },
    );
  if (body.hip <= 0)
    return refuse(
      "body.hip",
      body.hip,
      "a height is positive",
      "give the hip joint's height in metres",
      { type: "range", minimum: 0, maximum: null, unit: "m" },
    );
  const tempo: number = body.tempo ?? 0;
  if (tempo < -1 || tempo > 1)
    return refuse(
      "body.tempo",
      tempo,
      "tempo places the stride time within the table's spread",
      "give a tempo from -1 to 1",
      { type: "range", minimum: -1, maximum: 1, unit: "" },
    );
  const massRule: boolean = Object.values<
    IAutoMovieGaitTable.IGait<Effector, string> | undefined
  >(props.table.gaits).some(
    (gait: IAutoMovieGaitTable.IGait<Effector, string> | undefined): boolean =>
      gait?.change?.type === "mass",
  );
  if (massRule && !((body.mass ?? 0) > 0))
    return refuse(
      "body.mass",
      body.mass,
      "the table changes gait by a mass scaling law",
      "give the body's mass in kilograms",
      { type: "range", minimum: 0, maximum: null, unit: "kg" },
    );
  if (props.table.limbs.length === 0)
    return refuse(
      "table.limbs",
      props.table.limbs,
      "a gait table needs at least one named planting effector",
      "give the table a limb whose contact will be planned",
    );
  const cues: readonly IAutoMovieMotionLegged.ICue<Gait>[] = props.cues ?? [];
  for (let k: number = 0; k < cues.length; ++k) {
    const cue: IAutoMovieMotionLegged.ICue<Gait> = cues[k]!;
    if (props.table.gaits[cue.gait] === undefined)
      return refuse(
        `cues[${k}].gait`,
        cue.gait,
        "the table declares no such gait",
        "command one of the table's gaits",
      );
    if (cue.end <= cue.start)
      return refuse(
        `cues[${k}].to`,
        cue.end,
        "a cue's window ends after it starts",
        "end the window after its start",
      );
    if (k > 0 && cue.start < cues[k - 1]!.end)
      return refuse(
        `cues[${k}].from`,
        cue.start,
        "cue windows increase and do not overlap",
        "start the window at or after the previous one's end",
      );
  }
  for (const field of ["direct", "dissociating"] as const) {
    const strides: number | undefined = props.transition?.[field];
    if (strides !== undefined && strides <= 0)
      return refuse(
        `transition.${field}`,
        strides,
        "a change takes a positive number of strides",
        "give a positive number of strides",
        { type: "range", minimum: 0, maximum: null, unit: "strides" },
      );
  }
  return null;
}

/**
 * The published stride clock: one turn per stride, read inside each stride
 * from its gait's clock, so it is continuous and non-decreasing across changes
 * of gait. Its footfalls are the stride in progress's.
 */
function clock<Gait extends string>(
  strides: readonly ILeggedStride<Gait>[],
  footfalls: readonly (readonly IAutoMovieMotionCycle.IFootfall[])[],
): IAutoMovieMotionCycle.IPlanned {
  // The stride in progress at a time: the last that has started, the first
  // before any has.
  const strideBy: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      strides.length,
      (index: number): number => strides[index]!.start,
    );
  function during(t: number): ILeggedStride<Gait> {
    return strides[Math.max(0, strideBy(t) - 1)]!;
  }
  function turns(t: number): number {
    const stride: ILeggedStride<Gait> = during(t);
    const ratio: number = (stride.cycle.turns(t) - stride.base) / stride.span;
    return (
      stride.index + (stride.end === Infinity ? ratio : Math.min(1, ratio))
    );
  }
  const first: number = turns(strides[0]!.start);
  return {
    ...AutoMovieEngineMotionCycle.prepareFromTurns({
      name: "stride",
      offset: first,
      turns,
      when: (target: number): number => {
        if (target <= first) return strides[0]!.start;
        const stride: ILeggedStride<Gait> =
          strides[Math.min(Math.floor(target), strides.length - 1)]!;
        // A trajectory that ends moving stops turning at its final stride.
        if (stride.end !== Infinity && target > stride.index + 1)
          return Infinity;
        return stride.cycle.when(
          stride.base + (target - stride.index) * stride.span,
        );
      },
      period: (t: number): number => {
        const stride: ILeggedStride<Gait> = during(t);
        return stride.cycle.period(t) * stride.span;
      },
    }),
    footfalls: (t: number): readonly IAutoMovieMotionCycle.IFootfall[] =>
      footfalls[during(t).index]!,
  };
}

/**
 * Prepare a stride's footfalls as the cycle contract states them: touchdown
 * ratios in [0, 1).
 */
function prepareFootfalls<Gait extends string, Effector extends string>(
  reading: ILeggedTableReading<Gait, Effector>,
): (stride: ILeggedStride<Gait>) => IAutoMovieMotionCycle.IFootfall[] {
  return (
    stride: ILeggedStride<Gait>,
  ): IAutoMovieMotionCycle.IFootfall[] =>
    reading.table.limbs.map(
      (
        limb: IAutoMovieGaitTable.ILimb<Effector, string>,
        e: number,
      ): IAutoMovieMotionCycle.IFootfall => ({
        effector: limb.effector,
        touchdown: wrapLeggedTablePhase(stride.slots[e]!.touchdown),
        duty: stride.slots[e]!.duty,
      }),
    );
}
