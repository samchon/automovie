import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMoviePerformanceReader,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import { SCENES } from "../scenes/SCENES";
import type { IScene } from "../scenes/structures/IScene";
import { FILM_FPS } from "../takes/FILM_FPS";
import { describeHumanVerdicts } from "../takes/package/describeHumanVerdicts";
import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";
import { prepareContactTrack } from "./prepareContactTrack";

/**
 * Hold every performer of every published take to the physical bounds that any
 * human motion keeps, whatever it means to do: no part passes into the body, a
 * partner or the floor, no plant slides or lifts, and no joint jumps, snaps or
 * leaves its range.
 *
 * Each take is read twice: as the performance moves, at twice the film rate,
 * and with the bones of the stored track as the player decodes and interpolates
 * them. Shapes and mass are requested on demand here rather than during normal
 * take playback.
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
   * @param played The composition, performance and its decoded track.
   * @throws AssertionError With every finding when a bound does not hold.
   */
  export function read(played: Pick<checkSceneTakes.IPlayed, "composition" | "performance" | "baked">): void {
    const people: string[] = played.composition.performers.map(({ subject }) => subject);
    const prepared = PlaygroundPerformance.prepare(
      played.composition,
      undefined,
      undefined,
      false,
      { keypoints: people, shapes: people, mass: people },
    );
    assert.ok(prepared.success, prepared.success ? undefined : JSON.stringify(prepared.errors));
    const live: IAutoMoviePerformanceReader = prepared.value.performance;
    const failures: string[] = [];
    for (const [source, performance] of [
      ["performance", live],
      ["decoded", displayed(live, played.composition, played.baked)],
    ] as const) {
      const audited = readPerformance.humanVerdicts(performance, 2 * FILM_FPS);
      if (!audited.success) {
        failures.push(...audited.errors.map(({ reason }) => `${source}: ${reason}`));
        continue;
      }
      const report = audited.value;
      if (!report.clean)
        failures.push([
          `${source}: ${describeHumanVerdicts(report)}`,
          ...(report.errors ?? []).map(({ reason }): string => `${source}: ${reason}`),
        ].join("\n"));
    }
    assert.equal(failures.length, 0, failures.join("\n"));
  }
}

/** The performance with the bones the player draws in place of its own. */
function displayed(
  performance: IAutoMoviePerformanceReader,
  composition: checkSceneTakes.IPlayed["composition"],
  baked: checkSceneTakes.IPlayed["baked"],
): IAutoMoviePerformanceReader {
  const track = prepareContactTrack(baked);
  const readers = new Map<string, (time: number) => IAutoMovieResolvedBones>();
  for (const { subject, body } of composition.performers) {
    const rig: readonly IAutoMovieBone[] = readPerformance.skeleton(body, subject).bones;
    readers.set(
      subject,
      track.bones(
        subject,
        rig,
        new Set(rig.map(({ bone }: IAutoMovieBone): AutoMovieHumanoidBone => bone)),
      ),
    );
  }
  return Object.create(performance, {
    read: {
      value: (instant: IAutoMoviePerformanceReader.IInstant) => {
        const result = performance.read(instant);
        if (!result.success) return result;
        const { filmSecond } = instant;
        return {
          ...result,
          value: {
            ...result.value,
            performers: result.value.performers.map((actor) => {
              const readBones = readers.get(actor.id);
              if (readBones === undefined || actor.bones === null) return actor;
              const invRoot = AutoMovieGeometryRigidTransform.prepareCompose(
                AutoMovieGeometryRigidTransform.inverse(actor.root),
              );
              const worldBones = readBones(filmSecond);
              const localBones: IAutoMovieResolvedBones = worldBones.map(
                (bone: IAutoMovieResolvedBone | undefined): IAutoMovieResolvedBone | undefined => {
                  if (bone === undefined) return undefined;
                  const local = invRoot({
                    position: bone.worldPosition,
                    rotation: bone.worldRotation,
                  });
                  return {
                    ...bone,
                    worldPosition: local.position,
                    worldRotation: local.rotation,
                  };
                },
              );
              return { ...actor, bones: localBones };
            }),
          },
        };
      },
    },
  });
}
