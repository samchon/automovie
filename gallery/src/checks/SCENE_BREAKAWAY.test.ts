import { AutoMovieEngineFilmTolerance, AutoMovieEngineVector3 } from "@automovie/engine";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SceneTrack } from "../scenes/SceneTrack";
import { SceneArchetype } from "../scenes/package/SceneArchetype";
import { FILM_FPS } from "../takes/FILM_FPS";
import type { ITake } from "../takes/structures/ITake";
import { checkSceneTakes } from "./checkSceneTakes";

/** Read the gallery bake at the replacement cue and every displayed film frame afterwards. */
for (const job of checkSceneTakes.list(["breakaway"]))
  test(`the carton splits on the mat and the pieces stay supported in ${job.label}`, (): void => {
    const result: checkSceneTakes.IResult = checkSceneTakes.play(job, checkSceneTakes.compose(job));
    if (!result.success) assert.fail(result.errors.map(({ reason }) => reason).join("\n"));
    const { baked, composition } = result.value;
    const mat: IPlaygroundComposition.IObject | undefined =
      composition.objects?.find(({ subject }): boolean => subject === "mat");
    assert(mat);
    const surface: number = SceneArchetype.model(mat).affordance("surface").frame.translation.y;
    const fracture: ITake.IFracture | undefined =
      baked.fractures?.find(({ subject }): boolean => subject === "carton");
    assert(fracture && "impact" in fracture);
    const group: number = baked.props.indexOf(fracture.subject);
    const track: SceneTrack.IPrepared = SceneTrack.prepare(baked.track);
    const impact: SceneTrack.IPlacement[] = track.sample(fracture.impact)[group]!;
    const gap: number = impact[0]!.position.y - surface;
    assert(Math.abs(gap) <= AutoMovieEngineFilmTolerance.SITE,
      `the carton breaks ${gap} m above the mat`);
    for (const piece of impact.slice(1))
      assert(AutoMovieEngineVector3.length(piece.position) <= AutoMovieEngineFilmTolerance.SITE,
        `${piece.bone} has already separated at contact`);

    const previous: Map<string, number> = new Map();
    for (let frame: number = Math.ceil(fracture.impact * FILM_FPS); frame <= Math.ceil(baked.duration * FILM_FPS); ++frame) {
      const time: number = Math.min(frame / FILM_FPS, baked.duration);
      const poses: SceneTrack.IPlacement[] = track.sample(time)[group]!;
      for (const { bone, position } of poses.slice(1)) {
        const clearance: number = poses[0]!.position.y + position.y - surface;
        assert(clearance >= -AutoMovieEngineFilmTolerance.RIGID && clearance <= AutoMovieEngineFilmTolerance.SITE,
          `${bone} is ${clearance} m off the mat at ${time} s`);
        const distance: number = Math.hypot(position.x, position.z);
        assert(distance >= (previous.get(bone) ?? 0), `${bone} reverses at ${time} s`);
        previous.set(bone, distance);
      }
    }
    assert.equal(previous.size, 4);
    for (const [bone, distance] of previous)
      assert(distance > AutoMovieEngineFilmTolerance.SITE, `${bone} never separates`);
  });
