import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieBodyMeasure, IAutoMovieHumanInput, IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeArmour } from "./AutoMovieArchetypeArmour";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const BODY: Partial<IAutoMovieBodyMeasure> = {
  headRadius: 0.1,
  chestBreadth: 0.34,
  chestDepth: 0.24,
  shoulderHeight: 1.45,
  waistHeight: 1.05,
  forearmRadius: 0.04,
  hand: 0.19,
  forearm: 0.27,
  shankRadius: 0.05,
  shank: 0.42,
};

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-6, `${label}: ${got}, ${wanted} expected`);
}

function size(part: IAutoMoviePartAssembly): { x: number; y: number; z: number; mass: number } {
  const fixture = openPartFixture({ piece: part });
  try {
    const { min, max } = fixture.extent("piece");
    return {
      x: max.x - min.x,
      y: max.y - min.y,
      z: max.z - min.z,
      mass: fixture.weigh("piece").mass,
    };
  } finally {
    fixture.close();
  }
}

describe("AutoMovieArchetypeArmour fit", (): void => {
  test("keeps an unfitted cuirass at its Met record's envelope and weight", (): void => {
    // Metropolitan Museum 22359: 36.2 cm high, 30.5 cm wide, authored depth 30.5 cm, 4.536 kg.
    const { x, y, z, mass } = size(
      AutoMovieArchetypeArmour.part({
        kind: "cuirass",
        width: 0.305,
        height: 0.362,
        depth: 0.305,
        kg: 4.536,
      }),
    );
    near(x, 0.305, "width");
    near(y, 0.362, "height");
    near(z, 0.305, "depth");
    near(mass, 4.536, "mass");
  });

  test("fits a closed helmet round the head by its three-quarter-inch pad and its plate", (): void => {
    // US Army: a helmet's pad is three quarters of an inch.
    const ball: number = BODY.headRadius! + 0.75 * AutoMovieArchetypeUnits.INCH + 0.002;
    const { x, z } = size(
      AutoMovieArchetypeArmour.part({
        kind: "closedHelmet",
        width: 2 * ball,
        depth: 2 * ball,
      }),
    );
    // Visor pivots extend past the skull shell, so the helmet envelope clears the padded head on both axes.
    assert.ok(x >= 2 * ball - 1e-6, `width ${x} clears padded head ${2 * ball}`);
    assert.ok(z >= 2 * ball - 1e-6, `depth ${z} clears padded head ${2 * ball}`);
  });

  test("fits a cuirass across the chest by its plate and from waist to shoulders", (): void => {
    const { x, y, z } = size(
      AutoMovieArchetypeArmour.part({
        kind: "cuirass",
        width: BODY.chestBreadth! + 2 * 0.002,
        height: BODY.shoulderHeight! - BODY.waistHeight!,
        depth: BODY.chestDepth! + 2 * 0.002,
      }),
    );
    near(x, 0.34 + 2 * 0.002, "across the chest");
    near(y, 1.45 - 1.05, "waist to shoulders");
    near(z, 0.24 + 2 * 0.002, "through the chest");
  });

  test("fits a vambrace and a greave round their limb by the plate and along the covered length", (): void => {
    for (const [kind, radius, length] of [
      ["vambrace", BODY.forearmRadius!, BODY.forearm!],
      ["greave", BODY.shankRadius!, BODY.shank!],
    ] as const) {
      const outer = 2 * (radius + 0.0015);
      const { x, y, z } = size(
        AutoMovieArchetypeArmour.part({
          kind,
          width: outer,
          height: length,
          depth: outer,
        }),
      );
      near(x, outer, `${kind} width round the limb`);
      near(z, outer, `${kind} depth round the limb`);
      near(y, length, `${kind} length`);
    }
  });

  test("missing forearm tape leaves independent human measurements available alongside fitted limb parts", (): void => {
    const eye = { palpebralFissureLength: 29, palpebralFissureHeight: 8 };
    const ear = { length: 65, breadth: 31, protrusion: 24 };
    const human: IAutoMovieHumanInput = {
      type: "human",
      id: "subject",
      prior: { type: "mass", massKg: 78, ageYears: 30 },
      parameters: {
        body: { anatomy: { sex: "male", stature: 1750, calfCircumference: 360 } },
        head: {
          length: 197, cephalicIndex: 77, circumference: 568, height: 227,
          faceHeight: 127, faceWidth: 140, mandibularWidth: 104, minimumFrontalWidth: 111,
          mouthOpening: 54, mandibularLaterotrusion: 11,
          face: {
            eyePair: { left: eye, right: eye }, intercanthalWidth: 33,
            nose: { width: 36, height: 57, protrusion: 21 },
            mouth: { width: 51, upperVermilionHeight: 7.5, lowerVermilionHeight: 8.7 },
          },
          earPair: { left: ear, right: ear },
        },
      },
    };
    const source = { target: "human", id: human.id } as const;
    const local = new AutoMovieCompiler();
    try {
      requireArchetypeFixture(local.replace([human]));
      const survey = requireArchetypeFixture(
        local.model.product(source, { type: "anthropometry" }),
      );
      assert.equal(survey.forearmCircumference.type, "estimated");
      const forearmRadius = survey.forearmCircumference.value / 2000 / Math.PI;
      const guards = (["gauntlet", "vambrace"] as const).map((kind) =>
        AutoMovieArchetypePart.model(
          kind,
          AutoMovieArchetypePart.use(
            AutoMovieArchetypeArmour.part({
              kind,
              side: "left",
              width: 2 * (forearmRadius + 0.0015),
              depth: 2 * (forearmRadius + 0.0015),
            }),
          ),
        ),
      );
      requireArchetypeFixture(local.parts.replace(guards));
      for (const kind of ["gauntlet", "vambrace"] as const) {
        const extent = requireArchetypeFixture(
          local.model.product(
            { type: "reference", target: "part-model", id: kind },
            { type: "restExtent" },
          ),
        )!;
        const expected = 2 * (forearmRadius + 0.0015);
        if (kind === "vambrace") {
          near(extent.max.x - extent.min.x, expected, `${kind} fitted width`);
        } else {
          assert.ok(extent.max.x - extent.min.x >= expected - 1e-6, `${kind} clears forearm`);
        }
      }
      near(
        requireArchetypeFixture(
          local.model.product(source, { type: "bodyMeasure", name: "shankRadius" }),
        ),
        0.36 / (2 * Math.PI),
        "measured calf radius",
      );
    } finally {
      local.close();
    }
  });

  test("walls a mail shirt equally outside the fitted chest and keeps its record's length", (): void => {
    // Metropolitan Museum 34324: 91.5 cm long.
    const wall = 0.02;
    const { x, y, z } = size(
      AutoMovieArchetypeArmour.part({
        kind: "mail",
        width: BODY.chestBreadth! + wall,
        height: 0.915,
        depth: BODY.chestDepth! + wall,
      }),
    );
    near(y, 0.915, "length");
    assert.ok(x > 0.34, `the mail lies outside the chest: ${x}`);
    near(x - 0.34, z - 0.24, "one wall all round");
  });
});
