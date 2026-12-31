import type { IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLiddedCase } from "./AutoMovieArchetypeLiddedCase";

const UNLOCKED = { leftLatch: 120, rightLatch: 120 } as const;

// The makers state 40 cm of height and depth inside, their boards and the mass. The plates of
// the latches stand 3 mm before the front.
test.each([
  ["thon60", 10.5, [0.614, 0.414, 0.417]],
  ["flyht120", 25.6, [1.22, 0.42, 0.423]],
] as const)("stands the maker's case %s at its size and mass", (model, kg, size) =>
  assertObjectPart(AutoMovieArchetypeLiddedCase.part({ model }), { kg, size, after: { lid: UNLOCKED } }),
);

test("raises the lid about its back edge only with both latches down", () =>
  readObjects({ box: AutoMovieArchetypeLiddedCase.part() }, ({ compiler, site }) => {
    const { at } = site("box", "lidGrip");
    assertTriple(at, [0, 0.4105, 0.207], "shut");
    assertTriple(
      site("box", "lidGrip", { ...UNLOCKED, lid: 90 }).at,
      [0, 0.407 + 0.414, -0.207 - 0.0035],
      "open",
    );
    assertTriple(site("box", "inside", { ...UNLOCKED, lid: 90 }).at, [0, 0.007, 0], "floor");
    for (const loose of ["leftLatch", "rightLatch"]) {
      const reader = compiler.parts.prepare("box", { ports: [], controls: ["lid", loose] });
      assert.ok(reader.success);
      assert.ok(!reader.value.pose({ [loose]: 120, lid: 30 }, { [loose]: 120 }).success);
      reader.value.close();
    }
  }));

test("weighs an author's own case by its boards and takes other handles", () => {
  const handle: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.12, height: 0.02, depth: 0.03 },
      material: "steel",
      weight: { type: "measured", kg: 0.25 },
    },
    ports: { base: { frame: { xyz: [0, -0.01, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" } },
    sites: {
      grip: { frame: { xyz: [0, 0.01, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
    },
  });
  const own = { width: 0.5, height: 0.3, depth: 0.4, wall: 0.01 } as const;
  readObjects(
    {
      plain: AutoMovieArchetypeLiddedCase.part(own),
      held: AutoMovieArchetypeLiddedCase.part({ ...own, leftHandle: handle, rightHandle: handle }),
    },
    ({ site, weigh }) => {
      const difference: number = weigh("held").mass - weigh("plain").mass;
      assert.ok(Math.abs(difference - 0.5) <= 1e-9, `${difference} kg of handles`);
      // Beech of 800 kg/m3 round 48 x 28 x 38 cm, and two steel plates of 5 x 6 x 0.3 cm.
      const boards: number = 0.5 * 0.3 * 0.4 - 0.48 * 0.28 * 0.38;
      const plates: number = 2 * 0.05 * 0.06 * 0.003;
      const { mass } = weigh("plain");
      assert.ok(Math.abs(mass - 800 * boards - 7850 * plates) <= 1e-6, `${mass} kg`);
      assertTriple(site("held", "leftGrip").at, [0.27, 0.15, 0], "left handle");
      assertTriple(site("held", "rightGrip").at, [-0.27, 0.15, 0], "right handle");
      assertTriple(site("held", "rightGrip").out, [-1, 0, 0], "right handle's way");
    },
  );
});
