import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { SceneTrack } from "../scenes/SceneTrack";
import { checkHumanMotion } from "./checkHumanMotion";
import { checkPickupTakes } from "./checkPickupTakes";
import type { checkSceneTakes } from "./checkSceneTakes";

/** The session every take and reading of this file shares. */
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

test("a stored performer drawn two centimetres lower fails the floor bound its own performance holds", (): void => {
  const played: checkSceneTakes.IPlayed = checkPickupTakes.play(compiler, "column-to-square", 0);
  checkHumanMotion.read({ compiler, performance: played.performance, baked: played.baked });
  const { track, figures } = played.baked;
  const { offsets, width } = SceneTrack.prepare(track);
  const values: SceneTrack.Values = track.values.slice();
  // Stored positions are whole millimetres, and Y is each placement's second value.
  for (let frame: number = 0; frame < track.frames; ++frame)
    for (let at: number = offsets[0]!; at < (offsets[1] ?? width); at += SceneTrack.STRIDE)
      values[frame * width + at + 1]! -= 20;
  assert.throws(
    (): void => checkHumanMotion.read({
      compiler,
      performance: played.performance,
      baked: { ...played.baked, track: { ...track, values } },
    }),
    new RegExp(`${figures[0]!.subject}[^\\n]* floor `, "u"),
  );
}, 120_000);
