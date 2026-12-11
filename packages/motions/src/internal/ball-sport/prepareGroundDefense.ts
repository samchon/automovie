import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanDive,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFlight } from "../../authoring/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/** Prepare a keeper's sideways arrival or a forward slide from a real push. */
export function prepareGroundDefense(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanDive.IGoalkeeperDive | IAutoMovieMotionHumanDive.ISlidingTackle
  >,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const p = context.params;
  const tackle = "lean" in p;
  const mirror = p.side === "left" ? 1 : -1;
  const heading = AutoMovieMotionHumanFrame.prepareAt(context, { target: { type: "root" } })(0).rotation;
  const local = AutoMovieEngineQuaternion.rotateVector(AutoMovieEngineQuaternion.inverse(heading), p.velocity);
  const along = tackle ? local.z : mirror * local.x;
  if (!(along > 0))
    return refuseHumanMotion({
      kind: "parameter", axis: "velocity", value: p.velocity,
      reason: tackle ? "the tackle has to travel forward" : "the dive has to travel toward its selected side",
      fix: "aim the supported launch where the action carries the actor",
    });
  const { push, settle, friction } = p;
  for (const [axis, value, unit] of [["push", push, "s"], ["settle", settle, "s"], ["friction", friction, ""]] as const) {
    const bound = admitHumanNumericRange(axis, value, {
      kind: "range", minimum: 0, maximum: null, open: "minimum", unit,
    });
    if (!bound.success) return bound;
  }
  const lean = tackle ? admitHumanNumericRange("lean", p.lean, {
    kind: "range", minimum: 0, maximum: 0.25, open: "both", unit: "turns",
  }) : { success: true as const, value: 0 };
  if (!lean.success) return lean;
  const twists = mirror * lean.value;
  const launchClock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"push">> = AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: [{ name: "push", length: push, fixed: true }],
  });
  if (!launchClock.success) return launchClock;
  const warnings: IAutoMovieMotionError[] = [...(launchClock.warnings ?? [])];
  const launch: typeof launchClock.value = launchClock.value;
  const departure: ReturnType<typeof AutoMovieMotionHumanFlight.takeoff> = AutoMovieMotionHumanFlight.takeoff(context, {
    phases: launch,
    start: "start",
    time: "end",
    feet: p.feet,
    velocity: p.velocity,
    arms: !tackle,
  });
  if (!departure.success) return withEarlierWarnings(departure);
  warnings.push(...(departure.warnings ?? []));
  const takeoff: IAutoMovieMotionHumanPreparedPart = departure.value;
  const pushed: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(context, [takeoff]);
  const turn: Omit<IAutoMovieMotionHumanFlight.IMeasureRotate, "release"> = {
    axis: tackle ? "transverse" : "sagittal",
    somersaults: tackle ? -0.25 : mirror * 0.25,
    twists,
    shape: "straight",
    velocity: p.velocity,
    land: AutoMovieMotionHumanFoot.entryContact(context, p.feet === "both" ? p.side : p.feet).target,
    landing: "body",
    landingPlacement: "height",
  };
  const measured: ReturnType<typeof AutoMovieMotionHumanFlight.measureRotate> = AutoMovieMotionHumanFlight.measureRotate(pushed, {
    ...turn,
    release: push,
  });
  if (!measured.success) return withEarlierWarnings(AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases: launch, base: takeoff, parts: [measured],
  }));
  warnings.push(...(measured.warnings ?? []));
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"push" | "flight" | "touchdown">> = AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: [
      { name: "push", length: push, fixed: true, event: false },
      { name: "flight", length: measured.value.duration, fixed: true },
      { name: "touchdown", length: settle, fixed: true },
    ],
  });
  if (!clock.success) return withEarlierWarnings(AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases: launch, base: takeoff, parts: [clock],
  }));
  warnings.push(...(clock.warnings ?? []));
  const phases: typeof clock.value = clock.value;
  const turning: ReturnType<typeof AutoMovieMotionHumanFlight.rotate> = AutoMovieMotionHumanFlight.rotate(pushed, {
    ...turn,
    phases,
    start: "flight",
    end: "touchdown",
  });
  if (!turning.success) return withEarlierWarnings(AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases, base: takeoff, parts: [turning],
  }));
  warnings.push(...(turning.warnings ?? []));
  const { ends: _airborne, ...flight }: IAutoMovieMotionHumanPreparedPart = turning.value;
  const slide: ReturnType<typeof AutoMovieMotionHumanBase.slide> = AutoMovieMotionHumanBase.slide(
    AutoMovieMotionHumanAuthoring.over(context, [takeoff, flight]),
    {
      phases,
      approach: "flight",
      start: "touchdown",
      end: "end",
      part: tackle ? `${p.side}Hip` : `${p.side}Side`,
      friction,
    },
  );
  const share: number = launch.end / phases.end;
  return withEarlierWarnings(AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    family: tackle ? "slidingTackle" : "goalkeeperDive",
    base: {
      ...takeoff,
      contacts: takeoff.contacts.map((contact) => ({
        ...contact,
        start: contact.start * share,
        end: contact.end * share,
      })),
    },
    parts: [flight, slide],
    decisive: "touchdown",
  }));

  function withEarlierWarnings(result: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult>): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
    return warnings.length === 0 ? result : { ...result, warnings: [...warnings, ...(result.warnings ?? [])] };
  }
}
