import type { IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBox } from "./AutoMovieArchetypeBox";

test("folds each flap of the shut carton out over its own wall", () => {
  assertObjectPart(AutoMovieArchetypeBox.part(), { kg: 0.6, size: [0.43, 0.33, 0.36] });
  readObjects({ box: AutoMovieArchetypeBox.part() }, ({ site }) => {
    // Shut, the front and back flaps meet on the two side flaps; open, they hang outside.
    for (const [flap, shut, open] of [
      ["frontFlap", [0, 0.328, 0], [0, 0.324, 0.36]],
      ["backFlap", [0, 0.328, 0], [0, 0.324, -0.36]],
      ["leftFlap", [0.035, 0.324, 0], [0.395, 0.32, 0]],
      ["rightFlap", [-0.035, 0.324, 0], [-0.395, 0.32, 0]],
    ] as const) {
      assertTriple(site("box", `${flap}Edge`).at, shut, `${flap} shut`);
      assertTriple(site("box", `${flap}Edge`, { [flap]: 180 }).at, open, `${flap} open`);
      const { at } = site("box", `${flap}Edge`, { [flap]: 90 });
      assert.ok(at[1] > 0.49, `${flap} upright`);
    }
  });
});

test("carries a carton by its bars or by another handle", () => {
  const strap: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.004, depth: 0.04 },
      material: "fabric",
      weight: { type: "measured", kg: 0.05 },
    },
    ports: { base: { frame: { xyz: [0, -0.002, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" } },
    sites: {
      grip: { frame: { xyz: [0, 0.002, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
    },
  });
  assertObjectPart(AutoMovieArchetypeBox.part({ sideHandles: true, kg: 0.9 }), { kg: 0.9 });
  readObjects(
    { bars: AutoMovieArchetypeBox.part({ sideHandles: true }), straps: AutoMovieArchetypeBox.part({ sideHandles: true, leftHandle: strap }) },
    ({ site }) => {
      assertTriple(site("bars", "leftGrip").at, [0.215 + 0.065, 0.165, 0], "left bar");
      assertTriple(site("bars", "rightGrip").at, [-0.215 - 0.065, 0.165, 0], "right bar");
      assertTriple(site("straps", "leftGrip").at, [0.215 + 0.004, 0.165, 0], "left strap");
      assertTriple(site("straps", "rightGrip").at, [-0.215 - 0.065, 0.165, 0], "other bar");
    },
  );
});

test("weighs another carton by its board and refuses one without room", () => {
  const own = { width: 0.3, height: 0.2, depth: 0.2, board: 0.005, minorReach: 0.08 } as const;
  readObjects({ box: AutoMovieArchetypeBox.part(own) }, ({ weigh }) => {
    // Cardboard of 700 kg/m3: the floor, four walls, two flaps of 10 cm and two of 8 cm.
    const walls: number = 0.3 * 0.2 * 0.19 - 0.29 * 0.19 * 0.185;
    const flaps: number = 0.005 * (2 * 0.3 * 0.1 + 2 * 0.2 * 0.08);
    const { mass } = weigh("box");
    assert.ok(Math.abs(mass - 700 * (walls + flaps)) <= 1e-6, `${mass} kg`);
  });
  assert.throws(() => readObjects({ box: AutoMovieArchetypeBox.part({ ...own, board: 0.16 }) }, ({ weigh }) => weigh("box")));
});

test("supports taped-shut cartons, custom build, colors, load and rating limits", () => {
  const bar = { radius: 0.012, length: 0.14, stand: 0.05, mount: 0.008 };
  const taped = AutoMovieArchetypeBox.part({
    width: 0.6,
    height: 0.4,
    depth: 0.5,
    kg: 1.4,
    flaps: false,
    sideHandles: true,
    load: 10,
    rating: 25,
    build: { board: 0.007, bar },
    colors: { board: "#112233", bars: "#445566" },
  });
  assert.ok(taped.uses.drawn?.draw?.constraints?.some((c) => c.reason === "The contents stay within the carton's rating."));
  readObjects({ taped }, ({ site, weigh }) => {
    assert.ok(Math.abs(weigh("taped").mass - 11.4) <= 1e-9);
    assertTriple(site("taped", "leftGrip").at, [0.35, 0.2, 0], "custom bar stand");
  });
  assert.throws(() =>
    readObjects(
      { bad: AutoMovieArchetypeBox.part({ width: 0.43, height: 0.33, depth: 0.36, kg: 0.6, load: 25.5, rating: 25 }) },
      ({ weigh }) => weigh("bad"),
    ),
    /rating/,
  );
  assert.throws(() =>
    readObjects(
      { bad: AutoMovieArchetypeBox.part({ width: 0.43, height: 0.33, depth: 0.36, kg: 0.6, load: -1 }) },
      ({ weigh }) => weigh("bad"),
    ),
    /carton holds nothing or something/,
  );
});
