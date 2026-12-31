import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareLocalPoint } from "../rigid-transforms/rigidTransform";
import { digestTestContent } from "../test/model/digestTestContent";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { environmentElementResults } from "./environmentElementResults";
import { environmentFrame } from "./environmentFrame";
import { environmentGround } from "./environmentGround";

test("samples both relief extrema in a narrow gallery after moving and restoring it", () => {
  const input = (moved: boolean, amplitude: number, depth = 0.001, wavelength = 1 / 64): IEnvironmentInput => ({
    scope: [], models: { next: new Map() }, source: {
      type: "environment", id: "set",
      frame: moved ? environmentFrame({ x: 1, y: 0, z: 0.25 }, 37) : environmentFrame(),
      entries: [
        { type: "place", id: "sliver", content: { type: "enclosed",
          extrude: { height: 1, base: 1,
            outline: { type: "rectangle", x: 0, z: 0, width: 2, depth } },
          roughness: { floor: { amplitude, wavelength } },
        } },
        { type: "place", id: "stone", content: { type: "mass", height: 3,
          outline: { type: "rectangle", x: -1, z: -1, width: 4, depth: 3 },
          finish: { color: "#999999" }, hollows: [["sliver"]],
        } },
      ],
    },
  });
  const read = (source: IEnvironmentInput, previous?: environmentElementResults.ISnapshot, depth = 0.001) => {
    const result = environmentElementResults.evaluate(source, digestTestContent, previous);
    const floor = result.drawings.find((drawing) => drawing.placement === "set/stone/hollow/sliver")!
      .model.parts.find((part) => part.id === "floor")!.geometry;
    assert.equal(floor.type, "mesh");
    const vertices = floor.mesh.positions;
    const local = prepareLocalPoint(source.source.frame!);
    let low = 0;
    let high = 0;
    for (let i = 0; i < vertices.length; i += 3) {
      const p = local({ x: vertices[i]!, y: vertices[i + 1]!, z: vertices[i + 2]! });
      low = Math.min(low, p.y - 1);
      high = Math.max(high, p.y - 1);
      if (Math.min(p.x, 2 - p.x, p.z, depth - p.z) < 1e-13)
        assert.ok(Math.abs(p.y - 1) < 1e-10);
    }
    return { result, low, high, findings: result.faults.map((fault) => [fault.segments, fault.message]) };
  };
  const start = read(input(false, 0.02));
  const moved = read(input(true, 0.02), start.result);
  const fresh = read(input(true, 0.02));
  assert.deepEqual(moved.findings, fresh.findings);
  assert.deepEqual(moved.result.drawings, fresh.result.drawings);
  const restored = read(input(false, 0.02), moved.result);
  assert.deepEqual(restored.result.drawings, start.result.drawings);
  for (const sample of [start, moved, restored]) {
    assert.equal(sample.findings.length, 1);
    assert.ok(sample.low < -0.019999 && sample.high > 0.019999);
  }
  const flat = read(input(false, 0), restored.result);
  for (const shifted of [false, true]) {
    const square = read(input(shifted, 0.02, 2, 2 / 384), flat.result, 2);
    assert.ok(square.low < -0.019999 && square.high > 0.019999);
  }
  assert.deepEqual(flat.findings, []);
  assert.equal(flat.low, 0);
  assert.equal(flat.high, 0);
  assert.deepEqual(flat.result.collisions, start.result.collisions);
  const ground = environmentGround(start.result.state.patches, new Set(["set/sliver"]));
  assert.equal(ground({ spaceId: "set/sliver", x: 0.5, z: 0.0005 })?.height, 1);
});
