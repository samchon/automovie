import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawHumanTissue } from "./drawHumanTissue";
import { placeHumanPress } from "./placeHumanPress";
import { humanRegionMembers } from "./humanRegionMembers";
import { prepareHumanTissue } from "./prepareHumanTissue";

/** Millionth of a metre, far below the tenth of a millimetre to which a press is read. */
const ERROR: number = 1e-6;

/** Four places of a round segment of 50 mm: in front, behind, outside, inside. */
const ROUND: readonly (readonly [number, number])[] = [[0, 0.05], [0, -0.05], [0.05, 0], [-0.05, 0]];

/**
 * One segment from a joint 0.4 m up to the joint below it, on either side of the body. A link that
 * only carries skin hangs on it too and ends no bone.
 */
function segment(bone: string, next: string, side: number): {
  tissue: ReturnType<typeof prepareHumanTissue>;
  rest: number[];
} {
  const joint = (name: string, y: number) => ({ bone: name, worldPosition: { x: 0, y, z: -side * 0.1 } });
  const rest: number[] = ROUND.flatMap(([outside, front]) => [front, 0.2, -side * (0.1 + outside)]);
  const prepared = {
    restBones: [joint(bone, 0.4), joint("twist", 0.3), joint(next, 0)],
    model: {
      rig: {
        rig: {
          links: [{ id: bone }, { id: "twist" }, { id: next }],
          joints: [{ parent: bone, child: "twist" }, { parent: bone, child: next }],
        },
      },
    },
    mouthMeshes: [
      { name: "arch", material: "human.enamel" },
      { name: "mouth.teeth.soft", material: "human.gingiva" },
    ],
  } as unknown as IAutoMovieHumanPreparedSkin;
  return { tissue: prepareHumanTissue(prepared, rest, [bone, "eye.globe"], [0, 0, 0, 0]), rest };
}

test("the tissue is the way to the skin without the share that is bone", (): void => {
  const { tissue } = segment("leftUpperArm", "leftLowerArm", 1);
  for (let v: number = 0; v < 4; ++v) {
    const { thickness, share } = tissue("leftUpperArm", v)!;
    assert.ok(Math.abs(thickness - 0.05 * (1 - 1.5 / 4.2)) < ERROR);
    assert.equal(share, 0.5);
  }
});

test("a shin is bare in front and inside and carries its calf behind, alike on both sides", (): void => {
  const [left, right] = [segment("leftLowerLeg", "leftFoot", 1), segment("rightLowerLeg", "rightFoot", -1)];
  const ways: number[] = ROUND.map((_, v) => left.tissue("leftLowerLeg", v)!.thickness);
  ROUND.forEach((_, v) =>
    assert.ok(Math.abs(ways[v]! - right.tissue("rightLowerLeg", v)!.thickness) < ERROR));
  const [front, behind, outside, inside] = ways as [number, number, number, number];
  assert.ok(front < inside && inside < outside && outside < behind);
  // The shin axis lies 25 mm toward 125.9 degrees from the outside.
  assert.ok(Math.abs(front * 1000 - 19.90) < 0.01);
  assert.ok(Math.abs(outside * 1000 - 40.65) < 0.01);
});

test("a part of enamel gives nothing whatever its name, and a part without a bone has no tissue of this rule", (): void => {
  const { tissue } = segment("leftUpperArm", "leftLowerArm", 1);
  assert.deepEqual(tissue("arch", 0), { thickness: 0, share: 0 });
  assert.equal(tissue("mouth.teeth.soft", 0), null);
  assert.equal(tissue("eye.globe", 0), null);
});

test("a press is read at the deepest vertex and at the nearest one of the other side", (): void => {
  const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0.9, 0, 0.1, 5, 0, 0, 0, 5, 0];
  const surface = { regions: ["a", "b"], indices: Int32Array.of(0, 1, 2, 3, 4, 5) };
  const pair = {
    regions: ["a", "b"] as const,
    crossings: 1, crossingArea: 0, contactArea: 0, triangles: [], depth: 0.1,
  };
  const vertices: number[] = [0, 0, 0, 1, 1, 1];
  let reads = 0;
  const counted = new Proxy(vertices, {
    get(list, key) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
      return Reflect.get(list, key);
    },
  });
  const members = humanRegionMembers(counted);
  assert.equal(reads, 0);
  for (const offset of [0, 1, 0]) {
    const posed = positions.slice();
    posed[9] = offset ? 20 : 0.9;
    const press = { ...pair, pockets: [{ vertex: 1, depth: 0.1 }, null] as const };
    assert.deepEqual(placeHumanPress(press, posed, surface, counted, members),
      placeHumanPress(press, posed, surface, vertices));
    assert.equal(reads, vertices.length);
  }
  const met = { triangle: 0, other: 1, kind: "piercing" } as const;
  assert.deepEqual(
    placeHumanPress({ ...pair, pockets: [{ vertex: 1, depth: 0.1 }, null] }, positions, surface, vertices),
    [1, 3],
  );
  assert.deepEqual(
    placeHumanPress({ ...pair, pockets: [{ vertex: 0, depth: 0.05 }, { vertex: 3, depth: 0.1 }] }, positions, surface, vertices),
    [1, 3],
  );
  assert.deepEqual(placeHumanPress({ ...pair, pockets: null, witness: met }, positions, surface, vertices), [0, 3]);
  for (const indices of [
    [3, 4, 5, 0, 1, 2], [0, 3, 4, 5, 1, 2], [4, 0, 3, 2, 5, 1],
  ]) {
    const reverse = { ...surface, indices: Int32Array.from(indices) };
    assert.deepEqual(placeHumanPress({ ...pair, pockets: [null, null], witness: met }, positions, reverse, vertices),
      [indices[3] === 0 ? 0 : 1, 3]);
    assert.deepEqual(placeHumanPress({ ...pair, pockets: null, witness: met }, positions, reverse, vertices),
      [indices[3] === 0 ? 0 : 1, 3]);
  }
  assert.equal(placeHumanPress({ ...pair, pockets: null, witness: met }, positions, surface, [0, 0, 0, 0, 0, 0]), null);
  assert.equal(placeHumanPress({ ...pair, pockets: null }, positions, surface, vertices), null);
  // The face looks along +Z, so its tissue lies behind it.
  assert.deepEqual(
    drawHumanTissue({ vertex: 1, tissue: { thickness: 0.25, share: 0.5 } }, [0, 1, 2], positions),
    [1, 0, 0, 1, 0, -0.25],
  );
  assert.deepEqual(drawHumanTissue({ vertex: 1, tissue: null }, [0, 1, 2], positions), []);
});
