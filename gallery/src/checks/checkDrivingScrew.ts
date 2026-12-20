import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";
import { strict as assert } from "node:assert";

import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../scenes/package/SceneArchetype";
import type { IScene } from "../scenes/structures/IScene";
import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";
import { sceneAffordanceFrame } from "./sceneAffordanceFrame";

/** The working contact bound between the tip and the bench top, metres. */
const TIP: number = 0.01;

/**
 * Check the displayed screwdriver tip against the named bench on both published
 * bodies.
 */
export namespace checkDrivingScrew {
  /** The played takes it reads: the two published bodies. */
  export const READERS: readonly checkSceneTakes.IReader[] = [
    { scene: "driving-a-screw", takes: [0, 2], read },
  ];
}

/** The driver's tip on the bench through one played take's screw. */
function read(played: checkSceneTakes.IPlayed): void {
  const take: IScene.ITake = played.take;
  const composition: IPlaygroundComposition = played.composition;
  const performance: IAutoMoviePerformanceReader = played.performance;
  const actions: readonly IAutoMoviePerformanceReader.IAction[] =
    readPerformance.actions(performance, "w5", false);
  const screw: IAutoMoviePerformanceReader.IAction = actions.find(
    ({ program }): boolean => program === "useTool",
  )!;
  assert(
    actions.some(
      ({ program, interval }): boolean =>
        program === "pickUp" && interval.end <= screw.entry,
    ),
    take.label + " picks the driver up first",
  );
  const contacts = screw.events.filter(
    ({ name }): boolean => name === "ready" || name.startsWith("contact"),
  );
  assert(contacts.length > 1, take.label);
  const driverAt = mount(performance, composition, "driver");
  const benchAt = mount(performance, composition, "bench");
  for (const event of contacts) {
    const at: number = event.filmSecond;
    const tip: IAutoMovieVector3 = driverAt(at)("face").pose.translation;
    const work: IAutoMovieVector3 = benchAt(at)("top").pose.translation;
    assert(
      AutoMovieGeometryVector3.distance(tip, work) <= TIP,
      take.label + " " + event.name,
    );
  }
  readPerformance.bones(performance, "w5")(screw.interval.end);
}

/** Bind a placed prop's archetype model and affordance reader once for the check. */
function mount(
  performance: IAutoMoviePerformanceReader,
  composition: IPlaygroundComposition,
  subject: string,
): (seconds: number) => sceneAffordanceFrame.AtTime {
  const model: SceneArchetype.Model = SceneArchetype.model(
    composition.objects!.find(
      (object: IPlaygroundComposition.IObject): boolean =>
        object.subject === subject,
    )!,
  );
  return sceneAffordanceFrame.prepare(performance, model, subject);
}
