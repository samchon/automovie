import type { IAutoMovieCompilerQueryContext, IAutoMovieCompilerRegistry } from "@automovie/interface";
import type { AutoMoviePhysicsGarmentMotion as Garment } from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IReplayInput } from "./IReplayInput";
import { installReplay } from "./installReplay";

function garment(id: string, under?: IReplayInput): IReplayInput {
  return {
    boundaries: [], ...(under && { under }),
    domain: {
      type: "indexed-cloth", version: 1, id, units: "meter", rest: [], mass: [], indices: [], states: [], anchors: [],
      colliders: [], wind: null, selfCollision: true,
      solver: { fixedStepDuration: 1, gravity: { x: 0, y: 0, z: 0 }, drag: 0, iterations: 1, referenceSpeed: 1,
        maxSteps: 1, stretchCompliance: 0 },
    },
    worn: {
      wearer: "person", pattern: { panels: [] }, stretch: 0, clearance: 1, solids: [], approach: [], frames: [],
      topology: { flat: [], panels: [], particles: [], indices: [], masses: [], seams: [], rims: [] },
      fabric: { id: "sheet", density: 1, thickness: 0.001, warp: 1, weft: 1, shear: 1, bending: 1, damping: 0 },
    },
  };
}

/** Replay a chain with a solver that only notes what lies under each garment. */
function play(input: IReplayInput, failing?: string) {
  const solved: [string, string[]][] = [];
  const registry = { register: (definition: { execute: (context: unknown, key: unknown) => unknown }) =>
    (context: unknown, key: unknown) => definition.execute(context, key) } as unknown as IAutoMovieCompilerRegistry;
  const context = { service: (_name: string, _solve: unknown, props: { input: IReplayInput; below: Garment.ILayer[] }) => {
    const { id } = props.input.domain;
    solved.push([id, props.below.map((layer) => layer.id)]);
    return id === failing ? { success: false, value: null, errors: [] }
      : { success: true, value: { approach: [], frames: [], forces: [], rims: new Map() } };
  } } as unknown as IAutoMovieCompilerQueryContext;
  const result = installReplay(registry)(context, { type: "content", input });
  assert.ok(result.success);
  return { solved, done: result.value.success };
}

test("a garment is solved over every garment under it, each over its own", () => {
  const coat = garment("coat", garment("shirt", garment("vest")));
  const { solved, done } = play(coat);
  assert.ok(done);
  assert.deepEqual(solved.at(-1), ["coat", ["shirt", "vest"]]);
  assert.deepEqual(solved.find(([id]) => id === "shirt"), ["shirt", ["vest"]]);
  assert.deepEqual(solved.find(([id]) => id === "vest"), ["vest", []]);
  const failed = play(coat, "vest");
  assert.ok(!failed.done);
  assert.ok(failed.solved.every(([id]) => id === "vest"));
});
