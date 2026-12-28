import type { IAutoMovieSuppliedEntity } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { foldEntity } from "./foldEntity";

test("foldEntity indexes body parts by link once instead of filtering bodies per joint", (): void => {
  const count: number = 60;
  let linkReads: number = 0;
  const identityFrame = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const entity: IAutoMovieSuppliedEntity = {
    id: "chain",
    root: { id: "root", frame: identityFrame },
    joints: Array.from({ length: count }, (_, i) => ({
      parent: i === 0 ? "root" : `link_${i - 1}`,
      child: `link_${i}`,
      frame: identityFrame,
      motion: {
        type: "axes" as const,
        axes: [{
          id: "turn",
          motion: "turn" as const,
          direction: { x: 0, y: 1, z: 0 },
          range: { least: -45, most: 45 },
          rest: 0,
        }],
      },
    })),
    bodies: Array.from({ length: count }, (_, i) => {
      const target: string = `link_${i}`;
      return {
        get link(): string {
          ++linkReads;
          return target;
        },
        parts: [`part_${i}`],
        shapes: [],
        body: null,
      };
    }),
    sites: [],
  };
  const errors: string[] = [];
  const folded = foldEntity(entity, (_seg, reason) => errors.push(reason));
  assert.deepEqual(errors, []);
  assert.equal(folded.joints.length, count);
  for (let i: number = 0; i < count; ++i)
    assert.deepEqual(folded.joints[i]!.parts, [`part_${i}`]);
  // Old entity.bodies.filter per joint read body.link 60*60 + 60 = 3,660 times;
  // pre-indexing bodies by link reads body.link <= 180 times.
  assert.ok(linkReads <= 180, `expected <= 180 body.link reads, got ${linkReads}`);
});
