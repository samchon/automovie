import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  IAutoMovieGaitTable,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedFailure,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";
import type { ILeggedStride } from "../leggedStrides-operations/ILeggedStride";
import { type ILeggedTableReading } from "../leggedTable-operations/ILeggedTableReading";
import { type ILeggedTableSlot } from "../leggedTable-operations/ILeggedTableSlot";
import { readLeggedTableSlowest } from "../leggedTable-operations/readLeggedTableSlowest";
import { readLeggedTablePairs } from "../leggedTable-operations/readLeggedTablePairs";
import type { ILeggedStancesProps } from "./ILeggedStancesProps";
import type { ILeggedStancesResult } from "./ILeggedStancesResult";
import { prepareLeggedStopLookup } from "./prepareLeggedStopLookup";

/**
 * Plans each foot's stances over the strides along the trajectory.
 */
export function planLeggedStances<Gait extends string, Effector extends string>(
  props: ILeggedStancesProps<Gait, Effector>,
): ILeggedStancesResult<Effector> | IAutoMovieMotionLeggedFailure {
  const { reading, strides, trajectory } = props;
  const limbs: readonly IAutoMovieGaitTable.ILimb<Effector, string>[] =
    reading.table.limbs;
  const first: ILeggedStride<Gait> = strides[0]!;
  const start: number = first.start;
  const stops: number[] = trajectory.instants
    .filter(
      (instant: IAutoMovieMotionTrajectory.IPlanInstant): boolean =>
        /^stop\d*$/.test(instant.label) &&
        trajectory.at(instant.time).speed === 0,
    )
    .map(
      (instant: IAutoMovieMotionTrajectory.IPlanInstant): number =>
        instant.time,
    );
  const stopBetween: (lift: number, touchdown: number) => number | undefined =
    prepareLeggedStopLookup(stops);
  // Past the end of a trajectory that ends moving, a stride's clock runs on at
  // its period at the end; past one that stops, it never turns again.
  const finish: number = trajectory.knots[trajectory.knots.length - 1]!;
  const moving: boolean = trajectory.at(finish).speed > 0;
  const continuations: Map<IAutoMovieMotionCycle.IPlannedDistance, IContinuation> =
    new Map();
  function when(stride: ILeggedStride<Gait>, turn: number): number {
    const { cycle }: ILeggedStride<Gait> = stride;
    const t: number = cycle.when(turn);
    if (t !== Infinity || !moving) return t;
    let continuation: IContinuation | undefined = continuations.get(cycle);
    if (continuation === undefined) {
      continuation = {
        turns: cycle.turns(finish),
        period: cycle.periodAtEnd(),
      };
      continuations.set(cycle, continuation);
    }
    return finish + (turn - continuation.turns) * continuation.period;
  }

  const during: (t: number) => ILeggedStride<Gait> =
    prepareDuring(strides);
  const remaining: ReturnType<typeof prepareRemaining<Gait>> =
    prepareRemaining(during);
  const halt: (t: number) => number = prepareHalt(reading, during);
  const stances: IAutoMovieMotionLegged.IStance<Effector>[] = [];
  // Each stride's touchdown second per limb, for the pairs' cues; undefined where a foot did not land.
  const landed: (number | undefined)[][] = strides.map((): (number | undefined)[] =>
    limbs.map((): undefined => undefined),
  );
  for (let e: number = 0; e < limbs.length; ++e) {
    const effector: Effector = limbs[e]!.effector;
    const own: IAutoMovieMotionLegged.IStance<Effector>[] = [];
    // A flying start: the virtual stride before the first says whether the
    // foot stands at the start, or is taken as just lifting.
    if (!first.departs) {
      const lift: number =
        first.base + (first.slots[e]!.touchdown + first.slots[e]!.duty - 1);
      own.push(
        stance(
          effector,
          -1,
          start,
          lift >= first.cycle.turns(start) ? first.cycle.when(lift) : start,
        ),
      );
    }
    // One stride past the last, on its clock, lands a foot still in the air
    // when the trajectory stops for good.
    const last: ILeggedStride<Gait> = strides[strides.length - 1]!;
    const after: ILeggedStride<Gait> = {
      ...last,
      index: last.index + 1,
      base: last.base + last.span,
      span: 1,
      departs: false,
    };
    for (const stride of [...strides, after]) {
      const slot: ILeggedTableSlot = stride.slots[e]!;
      let touchdown: number = when(stride, stride.base + slot.touchdown);
      const liftoff: number = when(
        stride,
        stride.base + slot.touchdown + slot.duty,
      );
      if (stride.departs) {
        // Every foot stands at a departure. Its stance lasts until this
        // stride lifts it: at its virtual stance's lift-off, summed as the
        // departure offset is (`leggedStrides`) so the first foot to move
        // lifts exactly at the departure, or, for a foot whose virtual stance
        // has already ended, through this stride's own stance.
        const lift: number = stride.base + (slot.touchdown + slot.duty - 1);
        const early: boolean = lift >= stride.cycle.turns(stride.start);
        const end: number = early ? when(stride, lift) : liftoff;
        const standing: IAutoMovieMotionLegged.IStance<Effector> | undefined =
          own[own.length - 1];
        if (standing === undefined)
          own.push(stance(effector, stride.index - 1, stride.start, end));
        else standing.end = end;
        if (!early) continue;
      }
      const before: IAutoMovieMotionLegged.IStance<Effector> | undefined =
        own[own.length - 1];
      const stop: number | undefined =
        before === undefined ? undefined : stopBetween(before.end, touchdown);
      if (stop !== undefined)
        touchdown = Math.min(
          touchdown,
          stop +
            remaining(stride, slot, stop) * halt(stop),
        );
      if (touchdown === Infinity) break;
      // A stride the trajectory halts in lands nothing after it departs again,
      // but a foot finishing its swing at the halt.
      const next: ILeggedStride<Gait> | undefined =
        strides[stride.index + 1];
      if (
        stop === undefined &&
        next?.departs === true &&
        next.start === stride.end &&
        touchdown > stride.end
      )
        continue;
      if (before !== undefined && touchdown < before.end)
        return {
          success: false,
          axis: "transition",
          value: stride.index,
          feasible: null,
          reason: `the ${effector} would land before it lifts in stride ${stride.index}, where the gait changes too quickly`,
          fix: "give the change of gait more strides",
        };
      // A landing at the final halt belongs to the stride it halts in.
      own.push(
        stance(
          effector,
          Math.min(stride.index, last.index),
          touchdown,
          liftoff,
        ),
      );
      // The landing past a moving end is the swing's goal, not a cue.
      if (moving && touchdown > finish) break;
      if (stride !== after) landed[stride.index]![e] = touchdown;
    }
    own.forEach(
      (entry: IAutoMovieMotionLegged.IStance<Effector>, k: number): void => {
        entry.count = k + 1;
      },
    );
    stances.push(...own);
  }
  // The stances were pushed limb by limb in the table's order, and a sort
  // keeps equal starts in that order.
  stances.sort(
    (
      a: IAutoMovieMotionLegged.IStance<Effector>,
      b: IAutoMovieMotionLegged.IStance<Effector>,
    ): number => a.start - b.start,
  );
  return {
    stances,
    instants: cues(
      reading,
      strides,
      stances,
      landed,
      start,
      moving ? finish : Infinity,
    ),
  };
}

interface IContinuation {
  turns: number;
  period: number;
}

function stance<Effector extends string>(
  effector: Effector,
  stride: number,
  start: number,
  end: number,
): IAutoMovieMotionLegged.IStance<Effector> {
  return { effector, count: 0, stride, start, end };
}

/**
 * The strides of swing a foot still had to go when the clock stopped: its
 * touchdown's place in the plan's strides less the clock's at the stop.
 */
function prepareRemaining<Gait extends string>(
  during: (t: number) => ILeggedStride<Gait>,
): (
  stride: ILeggedStride<Gait>,
  slot: ILeggedTableSlot,
  stop: number,
) => number {
  return (
    stride: ILeggedStride<Gait>,
    slot: ILeggedTableSlot,
    stop: number,
  ): number => {
    const at: ILeggedStride<Gait> = during(stop);
    const now: number =
      at.index + (at.cycle.turns(stop) - at.base) / at.span;
    return Math.max(0, stride.index + slot.touchdown / stride.span - now);
  };
}

/** Prepare the slowest stride time of the gait in force at a time. */
function prepareHalt<Gait extends string, Effector extends string>(
  reading: ILeggedTableReading<Gait, Effector>,
  during: (t: number) => ILeggedStride<Gait>,
): (t: number) => number {
  return (t: number): number => readLeggedTableSlowest(reading, during(t).gait);
}

/** Prepare the stride in progress at a time. */
function prepareDuring<Gait extends string>(
  strides: readonly ILeggedStride<Gait>[],
): (t: number) => ILeggedStride<Gait> {
  const strideBy: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      strides.length,
      (index: number): number => strides[index]!.start,
    );
  return (t: number): ILeggedStride<Gait> =>
    strides[Math.max(0, strideBy(t) - 1)]!;
}

/**
 * The plan's cues in film-second order: each touchdown and lift-off, each
 * pair landing together, and each change of gait or lead where it takes
 * effect. A foot standing at the start gives no touchdown cue, and none is
 * named past the `horizon`, the end of a trajectory that ends moving.
 */
function cues<Gait extends string, Effector extends string>(
  reading: ILeggedTableReading<Gait, Effector>,
  strides: readonly ILeggedStride<Gait>[],
  stances: readonly IAutoMovieMotionLegged.IStance<Effector>[],
  landed: readonly (readonly (number | undefined)[])[],
  start: number,
  horizon: number,
): IAutoMovieMotionEntityPlan.IInstant[] {
  const instants: IAutoMovieMotionEntityPlan.IInstant[] = [];
  for (const entry of stances) {
    if (entry.start > start && entry.start <= horizon)
      instants.push({
        name: `${entry.effector}On${entry.count}`,
        time: entry.start,
      });
    if (entry.end !== Infinity && entry.end > start && entry.end <= horizon)
      instants.push({
        name: `${entry.effector}Off${entry.count}`,
        time: entry.end,
      });
  }
  const counts = {
    left: { Diagonal: 0, Lateral: 0 },
    right: { Diagonal: 0, Lateral: 0 },
  };
  for (const stride of strides) {
    for (const { fore, pair } of readLeggedTablePairs(reading, stride.slots)) {
      const time: number | undefined = landed[stride.index]![fore];
      if (time === undefined || time <= start) continue;
      const type: "Diagonal" | "Lateral" =
        pair.type === "diagonal" ? "Diagonal" : "Lateral";
      const count: number = ++counts[pair.side][type];
      instants.push({
        name: `${pair.side}${type}On${count}`,
        time,
      });
    }
    const before: ILeggedStride<Gait> | undefined =
      strides[stride.index - 1];
    if (before === undefined) continue;
    if (before.gait !== stride.gait)
      instants.push({
        name: `gait:${before.gait}-${stride.gait}`,
        time: stride.start,
      });
    else if (before.lead !== stride.lead)
      instants.push({
        name: `lead:${before.lead}-${stride.lead}`,
        time: stride.start,
      });
  }
  return instants.sort(
    (
      a: IAutoMovieMotionEntityPlan.IInstant,
      b: IAutoMovieMotionEntityPlan.IInstant,
    ): number => a.time - b.time,
  );
}
