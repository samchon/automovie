import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlatformDive,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanFlight } from "../../authoring/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";

/**
 * Prepare a hands-first dive from a platform (`IAutoMovieMotionHumanPlatformDive`).
 *
 * `Flight.solve` gives the take-off velocity from the floor under the root to
 * `to` through `apex`, `Flight.takeoff` pushes off both feet with it, and
 * `Flight.prepareDive` measures the water crossing from the displayed release.
 * Its dry line-up closes the body into the entry shape by `lined`, and its
 * immersion carries that shape through `waterEntry` to the stop at `end`.
 *
 * @param context The diver standing on the platform, and the dive.
 * @returns The prepared dive, decisive at the water entry.
 * @throws {Error} `parameter` on `lineup` when it is
 *   not shorter than the flight after release, on `stop` when it is not
 *   positive; and the refusals of `Flight.solve`, `takeoff` and `prepareDive`.
 */
export function aerialPlatformDive(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlatformDive.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const p: IAutoMovieMotionHumanPlatformDive.IParams = context.params;
  const stopping = admitHumanNumericRange("stop", p.stop, {
    kind: "range", minimum: 0, maximum: null, unit: "s", open: "minimum",
  });
  if (!stopping.success) return stopping;
  const solved = AutoMovieMotionHumanFlight.solve(
    context,
    {
      start: { type: "surface", under: context.entry.posture.root },
      end: p.to,
      apex: p.apex,
    },
  );
  if (!solved.success) return solved;
  const flight = solved.value;
  const launch: IAutoMovieMotionHumanPhases<"start" | "push" | "flight" | "end"> =
    AutoMovieMotionHumanPhases.sequence<"push" | "flight">(context, {
      phases: [
        { name: "push", length: p.push, event: false },
        { name: "flight", length: flight.duration, fixed: true, event: false },
      ],
    });
  const departure = AutoMovieMotionHumanFlight.takeoff(
    context,
    {
      phases: launch,
      start: "start",
      time: "flight",
      feet: "both",
      velocity: flight.velocity,
      ...(p.depth === undefined ? {} : { depth: p.depth }),
    },
  );
  if (!departure.success) return departure;
  const takeoff = departure.value;
  const release: number = launch.time("flight");
  const shape: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    pitch: p.shape.pitch,
    joints: p.shape.joints,
    limbs: {},
  };
  const measured = AutoMovieMotionHumanFlight.prepareDive(
    AutoMovieMotionHumanAuthoring.over(context, [takeoff]),
    {
      support: p.support,
      water: p.water,
      shape,
      release,
    },
  );
  if (!measured.success) return { ...measured, value: takeoffOnly() };
  const dive = measured.value;
  const opening = admitHumanNumericRange("lineup", p.lineup, {
    kind: "range", minimum: 0, maximum: dive.entry.time - release, unit: "s", open: "both",
  });
  if (!opening.success) return { ...opening, value: takeoffOnly() };
  const lineup = opening.value;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "launch" | "gather" | "lined" | "waterEntry" | "end"
  > = AutoMovieMotionHumanPhases.sequence<
    "launch" | "gather" | "lined" | "waterEntry"
  >(context, {
    phases: [
      { name: "launch", length: release, fixed: true, event: false },
      {
        name: "gather",
        length: dive.entry.time - lineup - release,
        fixed: true,
        event: false,
      },
      { name: "lined", length: lineup, fixed: true },
      { name: "waterEntry", length: stopping.value, fixed: true },
    ],
  });
  const dry = dive.prepareLineup({ phases, end: "lined" });
  if (!dry.success) return {
    ...dry,
    value: AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: { ...phases, events: () => [] },
      base: takeoff,
      parts: dry.value === null ? [] : [dry.value],
    }),
  };
  const immersed = dive.entry.prepareImmersion({ phases, start: "lined", stop: "end" });
  const value = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: immersed.success ? phases : { ...phases, events: () => [] },
    base: takeoff,
    parts: immersed.value === null ? [dry.value] : [dry.value, immersed.value],
    ...(immersed.success ? { decisive: "waterEntry" } : {}),
  });
  return { ...immersed, value };

  function takeoffOnly(): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: { ...launch, events: () => [] }, base: takeoff, parts: [],
    });
  }
}
