import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import { AutoMovieRenderFrameGrid } from "@automovie/render";
import assert from "node:assert/strict";

import { playgroundRefusal } from "../playground/package/playgroundRefusal";
import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";

/** The six textile actions supply moving native material to the drawn take. */
export const checkTextileScenes: checkSceneTakes.IReader = {
  scene: "cloth-and-rope",
  takes: [0, 2],
  read({ performance, baked }): void {
    const textiles = baked.textiles ?? [];
    assert.equal(textiles.length, 6);
    for (const [subject, actor, action, cue, part] of [
      ["towel", "folder", "foldTowel", "folded", "panel"],
      ["flag", "waver", "waveFlag", "reversed", "panel"],
      ["sheet", "shaker", "shakeSheet", "snapped", "panel"],
      ["rope", "cord", "pullRope", "pulled", "line"],
      ["lace", "cord", "tieShoelace", "cinched", "line"],
      ["banner", "bearer", "walkWithLoad", "arrive", "panel"],
    ] as const) {
      const track = textiles.find((textile) => textile.subject === subject);
      assert(track && track.replaces.some((replaced) => replaced.subject === subject && replaced.part === part));
      assert.equal(track.frames.length, baked.track.frames);
      if (part === "panel")
        assert(track.topology.indices !== null && track.topology.indices.length > 0,
          `${subject} has nonempty indexed panel topology`);
      else
        assert(track.shape?.type === "line" && Math.max(...[track.shape.radius].flat()) > 0);
      const segment = readPerformance.actions(performance, actor, false).find(
        ({ program }) => program === action,
      );
      const event = segment?.events.find(({ name }) => name === cue);
      assert(segment && event);
      const frame = AutoMovieRenderFrameGrid.nearest(
        event.filmSecond, baked.duration, baked.track.fps, baked.track.frames - 1,
      );
      const sample = AutoMovieRenderFrameGrid.time(frame, baked.duration, baked.track.fps);
      const positions = track.frames[frame]!.mesh.positions;
      const native = performance.soft(subject, { filmSecond: sample });
      if (!native.success) assert.fail(playgroundRefusal(native.errors, native.warnings).message);
      assert.equal(positions.length, native.value.length);
      assert(positions.every((value, index) => value === native.value[index]));
      const start = track.frames[0]!.mesh.positions;
      assert(positions.some((value, index) =>
        Math.abs(value - start[index]!) > AutoMovieGeometryFilmToleranceOperations.FILM_SITE),
      `${subject} has displayed material displacement at ${cue}`);
    }
    assert.deepEqual(
      textiles.find(({ subject }) => subject === "flag")?.replaces.map(({ subject }) => subject),
      ["flag", "staff"],
    );
  },
};
