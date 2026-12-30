import type { IAutoMovieTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { identity } from "../rigid-transforms/transform/identity";
import type { IPartWebSpec } from "./IPartWebSpec";
import { preparePartWebMesh } from "./preparePartWebMesh";

test.each([
  [16, true],
  [32, true],
  [16, false],
] as const)(
  "updates only moved-link anchors and incident strips for %i-row smooth=%s web and reuses snapshots",
  (rows, smooth): void => {
    const cols = 5;
    let anchorReads = 0;
    const anchors: IPartWebSpec.IAnchor[] = [];
    for (let r = 0; r < rows; ++r) {
      const angle = (2 * Math.PI * r) / rows;
      for (let c = 0; c < cols; ++c) {
        const y = c * 0.25;
        const point = { x: Math.cos(angle), y, z: Math.sin(angle) };
        anchors.push({
          // Mix one fixed root pole anchor (c=0) with moving per-row link anchors (c>=1).
          link: c === 0 ? "root" : `stem${r}`,
          get localPoint() {
            ++anchorReads;
            return point;
          },
        });
      }
    }
    const spec = { rows, cols, closed: true, smooth, anchors };
    const evaluator = preparePartWebMesh(spec);

    const moved = new Map<string, IAutoMovieTransform>();
    const frameOf = (link: string): IAutoMovieTransform => moved.get(link) ?? identity();

    // Cold init transforms all anchors once and updates all `rows` strips.
    const coldStrips: number[] = [];
    const first = evaluator.evaluate(frameOf, (s) => coldStrips.push(s));
    assert.equal(coldStrips.length, rows);
    assert.equal(anchorReads, rows * cols);

    // Unchanged frame returns exact cached snapshot with 0 anchor reads and 0 strip updates.
    anchorReads = 0;
    const idleStrips: number[] = [];
    const idle = evaluator.evaluate(frameOf, (s) => idleStrips.push(s));
    assert.equal(idle, first);
    assert.equal(anchorReads, 0);
    assert.deepEqual(idleStrips, []);

    // Moving a single link `stem3` transforms ONLY its `cols - 1` anchors (not `root` or neighbors)
    // and updates ONLY the 2 incident strips (2 and 3) in ascending order while sharing frozen indices.
    moved.set("stem3", {
      translation: { x: 0.1, y: 0.05, z: -0.02 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    });
    anchorReads = 0;
    const movedStrips: number[] = [];
    const updated = evaluator.evaluate(frameOf, (s) => movedStrips.push(s));
    assert.notEqual(updated, first);
    assert.equal(updated.indices, first.indices);
    assert.equal(anchorReads, cols - 1);
    assert.deepEqual(movedStrips, [2, 3]);

    // Exact bit-for-bit parity against a fresh cold evaluator at the moved pose.
    const fresh = preparePartWebMesh(spec).evaluate(frameOf);
    assert.deepEqual(updated.positions, fresh.positions);
    assert.deepEqual(updated.normals, fresh.normals);
    assert.deepEqual(updated.indices, fresh.indices);
  },
);
