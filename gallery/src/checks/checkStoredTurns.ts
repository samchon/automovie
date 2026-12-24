import type { AutoMovieAffordanceKind } from "@automovie/interface";
import assert from "node:assert/strict";

import { SCENES } from "../scenes/SCENES";
import { SceneArchetype } from "../scenes/package/SceneArchetype";
import type { IScene } from "../scenes/structures/IScene";
import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";
import { measureStoredTurns } from "./measureStoredTurns";

/**
 * Hold every turning joint of what the people of a take use or ride to less than
 * half a turn between two stored frames, because the player shows no more.
 *
 * `checkEntityMotion` asks the same of the studies without people. The turn of a
 * whole body, such as a ball in flight, has no joint and is not judged here.
 */
export namespace checkStoredTurns {
  /** Every take of every playing scene with a performer. */
  export const READERS: readonly checkSceneTakes.IReader[] = SCENES.filter(
    (scene: IScene): boolean => scene.planned === undefined && scene.cast.length > 0,
  ).map((scene: IScene): checkSceneTakes.IReader => ({
    scene: scene.id,
    get takes(): readonly number[] {
      return scene.takes.map((_: IScene.ITake, index: number): number => index);
    },
    read,
  }));

  /**
   * Judge one played take.
   *
   * @param played The take with its composition and performance.
   * @returns How many objects with a turning joint were judged.
   * @throws AssertionError With every joint that turns too far.
   */
  export function read(
    { scene, composition, performance, baked, compiler }: checkSceneTakes.IPlayed,
  ): number {
    const objects = composition.objects ?? [];
    const failures: string[] = [];
    let judged: number = 0;
    for (const object of objects) {
      const model: SceneArchetype.Model = SceneArchetype.drawn(object, baked.figures, objects, compiler);
      const turning: ReadonlySet<string> = joints(model);
      if (turning.size === 0) continue;
      ++judged;
      const state = readPerformance.state(performance, object.subject);
      failures.push(...measureStoredTurns(
        (seconds: number): Record<string, number> =>
          Object.fromEntries(Object.entries(state(seconds)).filter(([joint]) => turning.has(joint))),
        performance.interval.end,
      ).map((line: string): string => `${scene.id}: ${object.subject} ${line}`));
    }
    assert.equal(failures.length, 0, failures.join("\n"));
    return judged;
  }
}

/** The joints whose value is an angle, among the model's own joints and those of its rig. */
function joints(model: SceneArchetype.Model): ReadonlySet<string> {
  return new Set([
    ...model.affordances.filter(({ kind }) => TURNS.has(kind)).map(({ id }) => id),
    ...(model.entity?.rig.bones ?? [])
      .filter(({ joint }) => joint.type === "revolute" || joint.type === "continuous")
      .map(({ bone }) => bone),
  ]);
}

/** The kinds of joint whose travel is stated in degrees. */
const TURNS: ReadonlySet<AutoMovieAffordanceKind> = new Set<AutoMovieAffordanceKind>([
  "hinge", "knob", "crank", "wheel",
]);
