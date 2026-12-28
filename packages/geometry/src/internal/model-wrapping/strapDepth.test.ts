import assert from "node:assert/strict";
import { test } from "vitest";

import { primitiveForm } from "../model-form/primitiveForm";
import { identity } from "../rigid-transforms/transform/identity";
import { prepareSurfaceGap } from "../surface-gap/prepareSurfaceGap";
import { boxCorners } from "../vectors/vector3";
import { strapDepth } from "./strapDepth";

test("four strap bars size their buffers for all three bodies before reading gaps", () => {
  const visits: number[] = [];
  const bodies = [0.25, 3, 0.5].map((y, i) => {
    const box = boxCorners({ x: -1, y, z: -1 }, { x: 1, y: y + 1, z: 1 });
    const body = prepareSurfaceGap({
      kind: "points", radius: 0, disc: null, parts: [i === 1 ? [{ x: 0, y, z: 0 }] : box],
    }).value!;
    return { ...body, cores: new Proxy(body.cores!, {
      get(target, name) {
        if (name === "0") visits.push(i);
        return Reflect.get(target, name);
      },
    }) };
  });
  const bars = [0, -4, 0, -2].map((y) => primitiveForm(
    { type: "box", width: 1, height: 0.25, depth: 0.5 },
    { ...identity(), translation: { x: 0, y, z: 0 } },
  ));
  const sphere = primitiveForm({ type: "sphere", radius: 1 });
  assert.equal(strapDepth([sphere], 0.5, 0.25, bodies, 0.25), 0);
  assert.equal(strapDepth(bars, 0.5, 0.25, [], 0.25), 0);
  assert.deepEqual(visits, []);
  assert.equal(strapDepth(bars, 0.5, 0.25, bodies, 0.25), 0.125);
  // Sizing visits each core once for the whole strap. Each bar then tests each core once in the same order.
  assert.deepEqual(visits, [0, 1, 2, ...bars.flatMap(() => [0, 1, 2])]);
  // What one bar leaves in the buffers changes nothing for the next one.
  assert.deepEqual(bars.map((bar) => strapDepth([bar], 0.5, 0.25, bodies, 0.25)), [0.125, 0, 0.125, 0]);
  assert.equal(strapDepth([...bars].reverse(), 0.5, 0.25, bodies, 0.25), 0.125);
});
