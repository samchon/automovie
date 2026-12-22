import type { IAutoMovieMotionPerformance as Performance } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "./index";
import { box } from "./internal/test/box";

const location = { file: "scene.ts", line: 1, column: 1 };
const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/** Clinical coordinates need a human, so a box that enters with them is refused. */
function performer(id: string, refused: boolean): Performance.IPerformer {
  return {
    id, location, actions: [], source: { type: "spawn", subject: box(), frame },
    ...(refused ? { pose: { type: "clinical", pose: {} } } : {}),
  };
}

/** A prop that is both fixed and worn has two authorities over its place. */
function prop(id: string, refused: boolean): Performance.IProp {
  return {
    id, location, frame, points: {}, fixed: true,
    ...(refused ? { worn: { subject: "sound", bone: "head", offset: frame } } : {}),
  };
}

function scene(refused: readonly string[]): Performance {
  return {
    type: "performance", id: "scene", location,
    performers: ["left", "sound", "right"].map((id) => performer(id, refused.includes(id))),
    props: ["cup", "hat"].map((id) => prop(id, refused.includes(id))),
  };
}

test("one preparation reports every independent refusal of performers and props once", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const report = (refused: readonly string[]) => {
      const result = compiler.motion.author.prepare(scene(refused));
      return result.success ? [] : result.errors.map((error) => [error.kind, error.value]);
    };
    assert.deepEqual(report(["left", "right", "cup", "hat"]), [
      ["parameter", "left"], ["parameter", "right"], ["conflict", "cup"], ["conflict", "hat"],
    ]);
    // A repair removes its own finding and uncovers no other.
    assert.deepEqual(report(["right", "hat"]), [["parameter", "right"], ["conflict", "hat"]]);
    assert.deepEqual(report([]), []);
  } finally {
    compiler.close();
  }
});
