import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { OBJECT_TURNS } from "../../internal/object-parts/OBJECT_TURNS";
import { bodyGrip } from "../../internal/object-parts/bodyGrip";
import { boxPiece } from "../../internal/object-parts/boxPiece";
import { declareObjectPart } from "../../internal/object-parts/declareObjectPart";
import { rodPiece } from "../../internal/object-parts/rodPiece";
import { edgeLine } from "../../internal/stage-prop-parts/edgeLine";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeSword as Sword } from "./AutoMovieArchetypeSword";

const FULLER = { place: -0.05, width: 0.35, depth: 0.5, full: 0.6, ends: 0.75 } as const;

// Albion's pages of the Crecy, Regent, Knight and Poitiers, and the estimates of the other kinds.
test.each([
  ["crecy", Sword.part({ kind: "longsword" }), 1.39, 0.237, [undefined, 1.137, 0.22]],
  ["regent", Sword.part({ kind: "longsword", model: "regent" }), 1.59, 0.28, [undefined, 1.22, 0.22]],
  ["knight", Sword.part(), 1.2, 0.168, [undefined, 0.968, 0.18]],
  ["poitiers", Sword.part({ model: "poitiers" }), 1.19, 0.1698, [undefined, 0.9477, 0.18]],
  ["fullered knight", Sword.part({ kg: 1.2, build: { fuller: FULLER } }), 1.2, 0.168, [undefined, 0.968, 0.18]],
  ["officer", Sword.part({ kind: "sabre" }), 0.83, 0.135, undefined],
  ["trooper", Sword.part({ kind: "sabre", model: "trooper" }), 0.96, 0.135, undefined],
  ["katana", Sword.part({ kind: "katana" }), 1.05, 0.265, undefined],
  ["rapier", Sword.part({ kind: "rapier" }), 1, 0.16, [undefined, 1.2, undefined]],
  ["dagger", Sword.part({ kind: "dagger" }), 0.35, 0.145, [undefined, 0.475, 0.08]],
  ["knife", Sword.part({ kind: "knife" }), 0.32, 0.1236, [undefined, 0.3016, 0.05]],
] as const)("holds the sword %s up at its record's size and mass", (_, part, kg, hilt, size) =>
  assertObjectPart(part, { kg, foot: -hilt, ...(size !== undefined ? { size } : {}) }),
);

test("gives each kind of sword every place of its create", () => {
  for (const kind of Sword.KINDS) {
    const { double, reverse } = Sword.SHAPES[kind];
    assert.deepEqual(
      Object.keys(Sword.part({ kind }).sites!).sort(),
      ["edge", ...(double ? ["falseEdge"] : []), "flat", "grip", ...(reverse ? ["reverseGrip"] : []), "tip"],
      kind,
    );
  }
});

test("lays a curved sword's point back and leaves its edge outside the curve", () =>
  readObjects({ sabre: Sword.part({ kind: "sabre" }) }, ({ site }) => {
    // 0.835 m in a straight line, its end 7 cm back.
    assertTriple(site("sabre", "tip").at, [0, Math.sqrt(0.835 * 0.835 - 0.0049), -0.07], "tip");
    const edge = site("sabre", "edge");
    assertTriple(edge.at, [0, 0.41931505, 0.00404384], "edge");
    assertTriple(edge.out, [0, 0, 1], "the way that it cuts");
    assertTriple(edge.along, [0, 1, 0], "along the blade");
  }));

test("turns the reverse grip of a knife's sword part end for end", () =>
  readObjects({ knife: Sword.part({ kind: "knife" }) }, ({ site }) => {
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
      own: Sword.part({ bladeLength: 0.82 }),
      longer: Sword.part({ bladeLength: 0.83 }),
      light: Sword.part({ bladeKg: 0.6 }),
      heavy: Sword.part({ bladeKg: 0.8 }),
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
  const blade: IAutoMoviePartAssembly = declareObjectPart({
    pieces: { bar: boxPiece([0.006, 0.6, 0.04], { matter: "wood", at: [0, 0.3, 0], kg: 0.1 }) },
    sites: {
      edge: { at: [0, 0.3, 0.02], turn: OBJECT_TURNS.UPRIGHT_FACING_POS_Z, surface: edgeLine(0.6) },
      falseEdge: { at: [0, 0.3, -0.02], turn: OBJECT_TURNS.UPRIGHT_FACING_NEG_Z, surface: edgeLine(0.6) },
      flat: { at: [0.003, 0.3, 0], turn: OBJECT_TURNS.UPRIGHT_FACING_POS_X, surface: { type: "point" } },
      tip: { at: [0, 0.6, 0], surface: { type: "point" } },
    },
  });
  const hilt: IAutoMoviePartAssembly = declareObjectPart({
    pieces: { rod: rodPiece(0.015, 0.3, { matter: "wood", at: [0, 0.15, 0], kg: 0.2 }) },
    sites: { grip: bodyGrip([0, 0.15, 0], "y-z", 0.3, 0.015, { matter: "wood" }) },
  });
  readObjects({ practice: Sword.part({ blade, hilt }), blunt: Sword.part({ blade }) }, ({ site, weigh, extent }) => {
    assert.ok(Math.abs(weigh("practice").mass - 0.3) <= 1e-9);
    assertTriple(site("practice", "tip").at, [0, 0.6, 0], "tip");
    assertTriple(site("practice", "grip").at, [0, -0.15, 0], "grip");
    assert.ok(Math.abs(extent("practice").min.y + 0.3) <= 1e-6);
    assertTriple(site("blunt", "tip").at, [0, 0.6, 0], "tip on the own hilt");
    assert.ok(Math.abs(extent("blunt").min.y + 0.168) <= 1e-6);
  });
});
