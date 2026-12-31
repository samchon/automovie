import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeSword } from "./AutoMovieArchetypeSword";

const FULLER = { place: -0.05, width: 0.35, depth: 0.5, full: 0.6, ends: 0.75 } as const;

// Albion's pages of the Crecy, Regent, Knight and Poitiers, and the estimates of the other kinds.
test.each([
  ["crecy", AutoMovieArchetypeSword.part({ kind: "longsword" }), 1.39, 0.237, [undefined, 1.137, 0.22]],
  ["regent", AutoMovieArchetypeSword.part({ kind: "longsword", model: "regent" }), 1.59, 0.28, [undefined, 1.22, 0.22]],
  ["knight", AutoMovieArchetypeSword.part(), 1.2, 0.168, [undefined, 0.968, 0.18]],
  ["poitiers", AutoMovieArchetypeSword.part({ model: "poitiers" }), 1.19, 0.1698, [undefined, 0.9477, 0.18]],
  ["fullered knight", AutoMovieArchetypeSword.part({ kg: 1.2, build: { fuller: FULLER } }), 1.2, 0.168, [undefined, 0.968, 0.18]],
  ["officer", AutoMovieArchetypeSword.part({ kind: "sabre" }), 0.83, 0.135, undefined],
  ["trooper", AutoMovieArchetypeSword.part({ kind: "sabre", model: "trooper" }), 0.96, 0.135, undefined],
  ["katana", AutoMovieArchetypeSword.part({ kind: "katana" }), 1.05, 0.265, undefined],
  ["rapier", AutoMovieArchetypeSword.part({ kind: "rapier" }), 1, 0.16, [undefined, 1.2, undefined]],
  ["dagger", AutoMovieArchetypeSword.part({ kind: "dagger" }), 0.35, 0.145, [undefined, 0.475, 0.08]],
  ["knife", AutoMovieArchetypeSword.part({ kind: "knife" }), 0.32, 0.1236, [undefined, 0.3016, 0.05]],
] as const)("holds the sword %s up at its record's size and mass", (_, part, kg, hilt, size) =>
  assertObjectPart(part, { kg, foot: -hilt, ...(size !== undefined ? { size } : {}) }),
);

test("gives each kind of sword every place of its create", () => {
  for (const kind of AutoMovieArchetypeSword.KINDS) {
    const { double, reverse } = AutoMovieArchetypeSword.SHAPES[kind];
    const sword = AutoMovieArchetypeSword.part({ kind });
    const expected = ["edge", ...(double ? ["falseEdge"] : []), "flat", "grip", ...(reverse ? ["reverseGrip"] : []), "tip"];
    assert.deepEqual(Object.keys(sword.sites!).sort(), expected, kind);
    readObjects({ sword }, ({ sites }) => assert.deepEqual(sites("sword").slice().sort(), expected, kind));
  }
});

test("lays a curved sword's point back and leaves its edge outside the curve", () =>
  readObjects({ sabre: AutoMovieArchetypeSword.part({ kind: "sabre" }) }, ({ site }) => {
    // 0.835 m in a straight line, its end 7 cm back.
    assertTriple(site("sabre", "tip").at, [0, Math.sqrt(0.835 * 0.835 - 0.0049), -0.07], "tip");
    const edge = site("sabre", "edge");
    assertTriple(edge.at, [0, 0.41931505, 0.00404384], "edge");
    assertTriple(edge.out, [0, 0, 1], "the way that it cuts");
    assertTriple(edge.along, [0, 1, 0], "along the blade");
  }));

test("turns the reverse grip of a knife's sword part end for end", () =>
  readObjects({ knife: AutoMovieArchetypeSword.part({ kind: "knife" }) }, ({ site }) => {
    const [grip, reverse] = [site("knife", "grip"), site("knife", "reverseGrip")];
    // Between a guard of 6 mm and a cap of 12 mm.
    assertTriple(grip.at, [0, -0.0588, 0], "grip");
    assertTriple(reverse.at, grip.at, "reverse grip");
    assertTriple(grip.out, [0, 0, -1], "palm");
    assertTriple(reverse.out, [0, 0, -1], "palm of the reverse grip");
    assertTriple(grip.along, [0, 1, 0], "thumb toward the blade");
    assertTriple(reverse.along, [0, -1, 0], "thumb toward the pommel");
  }));

test("weighs a changed sword by its matter and moves its balance with its blade", () =>
  readObjects(
    {
      own: AutoMovieArchetypeSword.part({ bladeLength: 0.82 }),
      longer: AutoMovieArchetypeSword.part({ bladeLength: 0.83 }),
      light: AutoMovieArchetypeSword.part({ bladeKg: 0.6 }),
      heavy: AutoMovieArchetypeSword.part({ bladeKg: 0.8 }),
    },
    ({ weigh }) => {
      // One centimetre more of a blade 5.24 cm wide and 5.5 mm thick at the guard, which has lost
      // four tenths of both where its point begins, at 94 hundredths of its length.
      const left: number = 1 - (0.4 * 0.5) / 0.94;
      const more: number = 0.5 * 7850 * (0.0524 * left) * (0.0055 * left) * 0.01;
      assert.ok(Math.abs(weigh("longer").mass - weigh("own").mass - more) <= 1e-9);
      const [light, heavy] = [weigh("light"), weigh("heavy")];
      assert.ok(Math.abs(light.mass - 1.2) <= 1e-9 && Math.abs(heavy.mass - 1.2) <= 1e-9);
      assert.ok(heavy.centre[1] > light.centre[1] + 0.05);
    },
  ));

test("takes another blade and another hilt for a sword", () => {
  const line = {
    type: "line", points: [{ x: -0.3, y: 0, z: 0 }, { x: 0.3, y: 0, z: 0 }], closed: false, radius: 0,
  } as const;
  const blade = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.006, height: 0.6, depth: 0.04 },
      material: "wood", weight: { type: "measured", kg: 0.1 },
    },
    ports: { base: { accepts: "base", frame: { xyz: [0, -0.3, 0], xyzw: [0, 0, 0, 1] } } },
    sites: {
      edge: { frame: { xyz: [0, 0, 0.02], xyzw: [0.5, 0.5, 0.5, 0.5] }, surface: line },
      falseEdge: { frame: { xyz: [0, 0, -0.02], xyzw: [-0.5, -0.5, 0.5, 0.5] }, surface: line },
      flat: {
        frame: { xyz: [0.003, 0, 0], xyzw: [Math.SQRT1_2, Math.SQRT1_2, 0, 0] },
        surface: { type: "point" },
      },
      tip: { frame: { xyz: [0, 0.3, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
    },
  });
  const hilt = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "cylinder", radius: 0.015, height: 0.3 },
      material: "wood", weight: { type: "measured", kg: 0.2 },
    },
    ports: { base: { accepts: "base", frame: { xyz: [0, -0.15, 0], xyzw: [0, 0, 0, 1] } } },
    sites: {
      grip: {
        frame: { xyz: [0, 0, 0], xyzw: [-0.5, -0.5, 0.5, 0.5] },
        surface: { type: "span", radius: 0.015, length: 0.3 }, material: "wood",
      },
    },
  });
  const { tip: _tip, ...withoutTip } = blade.sites!;
  refusePart(AutoMovieArchetypeSword.part({ blade: { ...blade, sites: withoutTip }, hilt }), /tip/);
  refusePart(AutoMovieArchetypeSword.part({ blade, hilt: { ...hilt, sites: {} } }), /grip/);
  readObjects({ practice: AutoMovieArchetypeSword.part({ blade, hilt }), blunt: AutoMovieArchetypeSword.part({ blade }) }, ({ site, weigh, extent }) => {
    assert.ok(Math.abs(weigh("practice").mass - 0.3) <= 1e-9);
    assertTriple(site("practice", "tip").at, [0, 0.6, 0], "tip");
    assertTriple(site("practice", "grip").at, [0, -0.15, 0], "grip");
    assert.ok(Math.abs(extent("practice").min.y + 0.3) <= 1e-6);
    assertTriple(site("blunt", "tip").at, [0, 0.6, 0], "tip on the own hilt");
    assert.ok(Math.abs(extent("blunt").min.y + 0.168) <= 1e-6);
  });
  const foreign = AutoMovieArchetypeSword.part({
    blade, hilt, bladeKg: 10,
    build: { curve: 1, fuller: { ...FULLER, depth: 1 }, guardHeight: 1 },
  });
  readObjects({ foreign }, ({ site, weigh }) => {
    assert.ok(Math.abs(weigh("foreign").mass - 0.3) <= 1e-9);
    assertTriple(site("foreign", "tip").at, [0, 0.6, 0], "replacement tip");
    assertTriple(site("foreign", "grip").at, [0, -0.15, 0], "replacement grip");
  });
});

test("reports a foreign model and invalid hollow dimensions on the supplied blade", () => {
  // @ts-expect-error The source of a part may arrive from outside TypeScript.
  refusePart(AutoMovieArchetypeSword.part({ kind: "sabre", model: "knight" }), /model|knight/);
  for (const [change, reason] of [
    [{ depth: 1 }, /fullerDepth|web/],
    [{ ends: 0.5 }, /ends|runs out/],
    [{ place: 0.45 }, /true edge/],
    [{ place: -0.45 }, /inside the back/],
  ] as const)
    refusePart(AutoMovieArchetypeSword.part({ build: { fuller: { ...FULLER, ...change } } }), reason);
});

test("places both edges and the flat at a stated blade's halfway section", () => {
  const sword = AutoMovieArchetypeSword.part({
    kind: "armingSword", bladeLength: 0.8, bladeWidth: 0.04,
    build: { fuller: null, curve: 0, pointPlace: 0, pointLength: 0.2,
      thickness: 0.008, narrowing: 0.6, thinning: 0.4 },
  });
  // At 400 of the 640 mm before the point the width has lost 10 mm
  // and the thickness has lost 3 mm.
  readObjects({ sword }, ({ site }) => {
    assertTriple(site("sword", "edge").at, [0, 0.4, 0.015], "true edge");
    assertTriple(site("sword", "falseEdge").at, [0, 0.4, -0.015], "false edge");
    assertTriple(site("sword", "flat").at, [0.0025, 0.4, 0], "flat");
  });
});
