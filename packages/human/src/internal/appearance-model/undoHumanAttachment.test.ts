import assert from "node:assert/strict";
import { test } from "vitest";

import { readHumanAttachmentFrame } from "./readHumanAttachmentFrame";
import { undoHumanAttachment } from "./undoHumanAttachment";

test("each keyed root prepares once and solves one point and one normal per supported vertex", () => {
  for (const n of [32, 64]) {
    const roots = [0, 1].map((i) => ({ count: n, shares: [[i, 1] as const] }));
    const rest = { positions: new Float32Array(6 * n), normals: new Float32Array(6 * n) };
    const draw = { positions: new Float32Array(6 * n), normals: new Float32Array(6 * n) };
    for (const sign of [1, -1, 0]) {
      const probe = new Float64Array(24);
      for (const root of [0, 1]) {
        // Quarter turn about Z, or a collapsed second root in the last pose.
        const s = sign || (root === 0 ? 1 : 0);
        probe.set([root, 0, 0, root, s, 0, root - s, 0, 0, root, 0, 1], 12 * root);
        for (let i = 0; i < n; ++i) {
          const at = 3 * (n * root + i);
          rest.positions.set([root, 0, i / 128], at);
          rest.normals.set([0, 0, 1], at);
          draw.positions.set([root, s / 4, i / 128], at);
          draw.normals.set([-s, 0, 0], at);
        }
      }
      const reads: number[] = [];
      const solves = [0, 0];
      const { lost, shift, turn } = undoHumanAttachment(roots, rest, draw, [], (root) => {
        reads.push(root);
        const frame = readHumanAttachmentFrame(probe, root);
        if (!frame) return null;
        return { ...frame, solve(rhs) {
          ++solves[root]!;
          return frame.solve(rhs);
        } };
      });
      assert.deepEqual(reads, [0, 1]);
      assert.deepEqual(solves, [2 * n, sign === 0 ? 0 : 2 * n]);
      assert.equal(lost, sign === 0);
      for (let i = 0; i < 2 * n; ++i) {
        const supported = i < n || sign !== 0;
        const at = 3 * i;
        assert.equal(shift[at], supported ? 0.25 : 0);
        assert.equal(turn[at + 1], supported ? 1 : 0);
        assert.equal(turn[at + 2], supported ? -1 : 0);
        assert.equal(Math.abs(shift[at + 1]!) + Math.abs(shift[at + 2]!) + Math.abs(turn[at]!), 0);
      }
    }
  }
});
