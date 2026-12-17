import type { AutoMovieHumanoidBone, IAutoMovieBone, IAutoMovieResolvedBones } from "@automovie/interface";
import { type AutoMovieMotionHumanPerformance, AutoMovieMotionHumanVerdicts } from "@automovie/motions";
import assert from "node:assert/strict";

import { SCENES } from "../scenes/SCENES";
import type { IScene } from "../scenes/structures/IScene";
import { FILM_FPS } from "../takes/FILM_FPS";
import type { checkSceneTakes } from "./checkSceneTakes";
import { prepareContactTrack } from "./prepareContactTrack";

/**
 * Hold every performer of every published take to the physical bounds that any
 * human motion keeps, whatever it means to do: no part passes into the body, a
 * partner or the floor, no plant slides or lifts, and no joint jumps, snaps or
 * leaves its range.
 *
 * Each take is read twice: as the performance moves, at the film rate, and with
 * the bones of the stored track as the player decodes and interpolates them, at
 * twice that rate so the middle between two stored frames is read. A fault only
 * the second reading finds comes from storing the take. Both use the
 * performance's declared contact windows, joint poses and props. The readings sample the film: a
 * finding is a counterexample, and a clean report proves nothing between its
 * samples.
 */
export namespace checkHumanMotion {
  /** Every take of every playing scene with a performer. */
  export const READERS: readonly checkSceneTakes.IReader[] = SCENES.filter(
    (scene: IScene): boolean =>
      scene.composition !== null &&
      scene.refusedUntil === undefined &&
      scene.composition.performers.length > 0,
  ).map((scene: IScene): checkSceneTakes.IReader => ({
    scene: scene.id,
    takes: scene.takes.map((_: IScene.ITake, index: number): number => index),
    read,
  }));

  /**
   * Hold one played take to the bounds.
   *
   * @param played The performance and its decoded track.
   * @throws AssertionError With every finding when a bound does not hold.
   */
  export function read(played: Pick<checkSceneTakes.IPlayed, "performance" | "baked">): void {
    const failures: string[] = [];
    for (const [source, performance] of [
      ["performance", played.performance],
      ["decoded", displayed(played)],
    ] as const) {
      const report = AutoMovieMotionHumanVerdicts.read(performance, 2 * FILM_FPS);
      if (!report.clean)
        failures.push([
          `${source}: ${AutoMovieMotionHumanVerdicts.describe(report)}`,
          ...(report.errors ?? []).map(({ reason }): string => `${source}: ${reason}`),
        ].join("\n"));
    }
    assert.equal(failures.length, 0, failures.join("\n"));
  }
}

/** The performance with the bones the player draws in place of its own. */
function displayed({ performance, baked }: Pick<checkSceneTakes.IPlayed, "performance" | "baked">): AutoMovieMotionHumanPerformance {
  const track = prepareContactTrack(baked);
  return Object.create(performance, {
    bones: {
      value: (subject: string): ((time: number) => IAutoMovieResolvedBones) => {
        const rig: readonly IAutoMovieBone[] = performance.segments(subject)[0]!.context.body.skeleton.bones;
        return track.bones(
          subject,
          rig,
          new Set(rig.map(({ bone }: IAutoMovieBone): AutoMovieHumanoidBone => bone)),
        );
      },
    },
  });
}
