import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlatformDive,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanFlight } from "../../authoring/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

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
 * @throws {AutoMovieMotionHumanRefusal} `parameter` on `lineup` when it is
 *   not shorter than the flight after release, on `stop` when it is not
 *   positive; and the refusals of `Flight.solve`, `takeoff` and `prepareDive`.
 */
export function aerialPlatformDive(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlatformDive.IParams>,
): IAutoMovieMotionHumanPrepared {
  const p: IAutoMovieMotionHumanPlatformDive.IParams = context.params;
  const stop: number = AutoMovieMotionHumanRefusal.Bound.within(
    "stop",
    p.stop,
    0,
    Number.POSITIVE_INFINITY,
    "s",
    "minimum",
  );
  const flight: IAutoMovieMotionHumanFlight.ISolved = AutoMovieMotionHumanFlight.solve(
    context,
    {
      start: { type: "surface", under: context.entry.posture.root },
      end: p.to,
      apex: p.apex,
    },
  );
  const launch: IAutoMovieMotionHumanPhases<"start" | "push" | "flight" | "end"> =
    AutoMovieMotionHumanPhases.sequence<"push" | "flight">(context, {
      phases: [
        { name: "push", length: p.push, event: false },
        { name: "flight", length: flight.duration, fixed: true, event: false },
      ],
    });
  const takeoff: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFlight.takeoff(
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
  const release: number = launch.time("flight");
  const shape: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    pitch: p.shape.pitch,
    joints: p.shape.joints,
    limbs: {},
  };
  const dive: IAutoMovieMotionHumanFlight.IPreparedDive = AutoMovieMotionHumanFlight.prepareDive(
    AutoMovieMotionHumanAuthoring.over(context, [takeoff]),
    {
      support: p.support,
      water: p.water,
      shape,
      release,
    },
  );
  const lineup: number = AutoMovieMotionHumanRefusal.Bound.within(
    "lineup",
    p.lineup,
    0,
    dive.entry.time - release,
    "s",
    "both",
  );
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
      { name: "waterEntry", length: stop, fixed: true },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: takeoff,
    parts: [
      dive.prepareLineup({ phases, end: "lined" }),
      dive.entry.prepareImmersion({ phases, start: "lined", stop: "end" }),
    ],
    decisive: "waterEntry",
  });
}
