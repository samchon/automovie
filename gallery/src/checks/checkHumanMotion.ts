import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerMotion,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import { SCENES } from "../scenes/SCENES";
import { SceneTrack } from "../scenes/SceneTrack";
import type { IScene } from "../scenes/structures/IScene";
import { FILM_FPS } from "../takes/FILM_FPS";
import { describeHumanVerdicts } from "../takes/package/describeHumanVerdicts";
import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";
import { canonicalBoneOf } from "./readStoredFigure";

/**
 * Hold every performer of every published take to the physical bounds that any
 * human motion keeps, whatever it means to do: no part passes into the body, a
 * partner or the floor, no plant slides or lifts, and no joint jumps, snaps or
 * leaves its range.
 *
 * Each take is read twice: as the performance moves, at twice the film rate,
 * and with the bones of the stored track as the player decodes and interpolates
 * them via `compiler.motion.audit.humanVerdicts`'s `IDisplayedCast` observation.
 * Shapes and mass are requested on demand here rather than during normal take
 * playback.
 */
export namespace checkHumanMotion {
  /** Every take of every playing scene with a performer. */
  export const READERS: readonly checkSceneTakes.IReader[] = SCENES.filter(
    (scene: IScene): boolean =>
      scene.planned === undefined &&
      scene.refusedUntil === undefined &&
      scene.cast.length > 0,
  ).map((scene: IScene): checkSceneTakes.IReader => ({
    scene: scene.id,
    get takes(): readonly number[] {
      return scene.takes.map((_: IScene.ITake, index: number): number => index);
    },
    read,
  }));

  /**
   * Decode a baked take's stored figures into the compiler's `IDisplayedCast`
   * observation, reading canonical world bone placements in one `track.seek`
   * per audit instant without fabricating a performance reader.
   */
  export function displayedCast(
    baked: {
      readonly track: checkSceneTakes.IPlayed["baked"]["track"];
      readonly figures: readonly Pick<checkSceneTakes.IPlayed["baked"]["figures"][number], "subject">[];
    },
  ): IAutoMovieCompilerMotion.IDisplayedCast {
    const track = SceneTrack.prepare(baked.track);
    const subjects = baked.figures.map((figure, group) => {
      const base = track.offsets[group]!;
      const order = baked.track.orders[group]!;
      const slots: { bone: AutoMovieHumanoidBone; offset: number }[] = [];
      for (let i = 0; i < order.length; ++i) {
        const bone = canonicalBoneOf(order[i]!);
        if (bone === undefined) continue;
        slots.push({ bone, offset: base + i * SceneTrack.STRIDE });
      }
      return { subject: figure.subject, slots };
    });
    const frame: SceneTrack.ITransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    return {
      read(seconds: number): readonly IAutoMovieCompilerMotion.IDisplayedSubject[] {
        track.seek(seconds);
        const out: IAutoMovieCompilerMotion.IDisplayedSubject[] = new Array(subjects.length);
        const pos = frame.position;
        const rot = frame.rotation;
        for (let s: number = 0; s < subjects.length; ++s) {
          const { subject, slots } = subjects[s]!;
          const bones: IAutoMovieCompilerMotion.IDisplayedBone[] = new Array(slots.length);
          for (let b: number = 0; b < slots.length; ++b) {
            const slot = slots[b]!;
            track.read(slot.offset, frame);
            // Undo Human's X/Z display reflection directly into the canonical world bone.
            bones[b] = {
              bone: slot.bone,
              position: { x: pos.z, y: pos.y, z: pos.x },
              rotation: { x: -rot.z, y: -rot.y, z: -rot.x, w: rot.w },
            };
          }
          out[s] = { subject, bones };
        }
        return out;
      },
    };
  }

  /**
   * Hold one played take to the bounds.
   *
   * @param played The performance, decoded track, and optional composition
   *   (when present, shapes and mass are requested on demand).
   * @throws AssertionError With every finding when a bound does not hold.
   */
  export function read(
    played: Pick<checkSceneTakes.IPlayed, "performance" | "baked"> &
      Partial<Pick<checkSceneTakes.IPlayed, "composition">>,
  ): void {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    const failures: string[] = [];
    try {
      let live: IAutoMoviePerformanceReader = played.performance;
      if (played.composition !== undefined) {
        const people: string[] = played.composition.performers.map(({ subject }) => subject);
        const prepared = PlaygroundPerformance.prepare(
          played.composition,
          undefined,
          undefined,
          false,
          { keypoints: people, shapes: people, mass: people },
          compiler,
        );
        assert.ok(prepared.success, prepared.success ? undefined : JSON.stringify(prepared.errors));
        live = prepared.value.performance;
      }
      const decoded: IAutoMovieCompilerMotion.IDisplayedCast = displayedCast(played.baked);
      for (const [source, display] of [
        ["performance", undefined],
        ["decoded", decoded],
      ] as const) {
        const audited = readPerformance.humanVerdicts(
          live,
          2 * FILM_FPS,
          undefined,
          display,
          compiler,
        );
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
    } finally {
      compiler.close();
    }
    assert.equal(failures.length, 0, failures.join("\n"));
  }
}
