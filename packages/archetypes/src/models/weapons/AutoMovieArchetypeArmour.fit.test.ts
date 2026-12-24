import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";
import type { IAutoMovieBodyMeasure, IAutoMovieHumanInput, IAutoMovieModelPublication, IAutoMovieModelReader } from "@automovie/interface";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeArmour } from "./AutoMovieArchetypeArmour";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function compile(declaration: ReturnType<typeof AutoMovieArchetypeArmour.create>) {
  return requireArchetypeFixture(compiler.model.compile(declaration));
}

function prepare(piece: IAutoMovieModelPublication): IAutoMovieModelReader {
  return requireArchetypeFixture(compiler.model.prepare(piece, { tables: ["extent"], sites: [] }));
}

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
  assert.ok(Math.abs(got - wanted) <= 1e-9, `${label}: ${got}, ${wanted} expected`);
}

/**
 * Half the least width of the piece across the horizontal plane, over a turn
 * of directions a quarter degree apart: the radius of the circle its outer
 * faces touch, whether round or faceted.
 */
function inscribed(piece: IAutoMovieModelPublication): number {
  const reader = prepare(piece);
  let least: number = Infinity;
  for (let step: number = 0; step < 720; ++step) {
    const angle: number = (step * Math.PI) / 720;
    const { min: low, max: high } = requireArchetypeFixture(reader.read({
      type: "extent", state: {}, parts: null, along: { x: Math.cos(angle), y: 0, z: Math.sin(angle) },
    }));
    least = Math.min(least, (high - low) / 2);
  }
  return least;
}

function size(piece: IAutoMovieModelPublication): { x: number; y: number; z: number } {
  const reader = prepare(piece);
  const span = (x: number, y: number, z: number): number => {
    const { min, max } = requireArchetypeFixture(reader.read({
      type: "extent", state: {}, parts: null, along: { x, y, z },
    }));
    return max - min;
  };
  return { x: span(1, 0, 0), y: span(0, 1, 0), z: span(0, 0, 1) };
}

describe("AutoMovieArchetypeArmour fit", (): void => {
  test("keeps an unfitted cuirass at its Met record's envelope and weight", (): void => {
    // Metropolitan Museum 22359: 36.2 cm high, 30.5 cm wide, authored depth 30.5 cm, 4.536 kg.
    const piece = compile(
      AutoMovieArchetypeArmour.create({ location: { file: "src/models/weapons/AutoMovieArchetypeArmour.fit.test.ts", line: 71, column: 7 },  kind: "cuirass", model: "met22359", thickness: 0.002, depth: 0.305 }),
    );
    const { x, y, z } = size(piece);
    near(x, 0.305, "width");
    near(y, 0.362, "height");
    near(z, 0.305, "depth");
    near(piece.model.properties!.mass, 4.536, "mass");
  });

  test("fits a closed helmet round the head by its three-quarter-inch pad and its plate", (): void => {
    // US Army: a helmet's pad is three quarters of an inch.
    const ball: number = 0.1 + 0.75 * AutoMovieArchetypeUnits.INCH + 0.002;
    const piece = compile(
      AutoMovieArchetypeArmour.create({ location: { file: "src/models/weapons/AutoMovieArchetypeArmour.fit.test.ts", line: 84, column: 7 },  kind: "closedHelmet", model: "met23232", pad: 0.75 * AutoMovieArchetypeUnits.INCH, thickness: 0.002, measure: BODY }),
    );
    near(piece.model.dimensions.width!, 2 * ball, "width fitted to");
    near(piece.model.dimensions.depth!, 2 * ball, "depth fitted to");
    assert.ok(inscribed(piece) >= ball, `the plate lies outside the padded head: ${inscribed(piece)}`);
  });

  test("fits a cuirass across the chest by its plate and from waist to shoulders", (): void => {
    const { x, y, z } = size(
      compile(
        AutoMovieArchetypeArmour.create({ location: { file: "src/models/weapons/AutoMovieArchetypeArmour.fit.test.ts", line: 94, column: 9 },  kind: "cuirass", model: "met22359", thickness: 0.002, measure: BODY }),
      ),
    );
    near(x, 0.34 + 2 * 0.002, "across the chest");
    near(y, 1.45 - 1.05, "waist to shoulders");
    near(z, 0.24 + 2 * 0.002, "through the chest");
  });

  test("fits a vambrace and a greave round their limb by the plate and along the covered length", (): void => {
    for (const [guard, radius, length] of [
      [{ kind: "vambrace" }, 0.04, 0.27],
      [{ kind: "greave" }, 0.05, 0.42],
    ] as const) {
      const { kind } = guard;
      const piece = compile(AutoMovieArchetypeArmour.create({ location: { file: "src/models/weapons/AutoMovieArchetypeArmour.fit.test.ts", line: 107, column: 29 }, ...guard, thickness: 0.0015, measure: BODY }, 4));
      assert.ok(Math.abs(inscribed(piece) - (radius + 0.0015)) <= 1e-5, `${kind} round the limb: ${inscribed(piece)}`);
      near(size(piece).y, length, `${kind} length`);
    }
  });

  test("reports absent padding and plate measurements separately", (): void => {
    const result = compiler.model.compile(AutoMovieArchetypeArmour.create({ location: { file: "src/models/weapons/AutoMovieArchetypeArmour.fit.test.ts", line: 114, column: 43 },
      kind: "closedHelmet", model: "met23232", measure: BODY,
    }));
    const faults = requireDrawnFaults(result);
    const fields = faults.map(({ segments }) => segments.at(-1));
    assert.ok(fields.includes("pad"));
    assert.ok(fields.includes("thickness"));
  });

  test("requests only the named wearer's forearm measurements for a right vambrace", (): void => {
    const declaration = AutoMovieArchetypeArmour.create({ location: { file: "src/models/weapons/AutoMovieArchetypeArmour.fit.test.ts", line: 124, column: 25 },
      kind: "vambrace", model: "met24896", thickness: 0.0015, side: "right",
      wearer: {
        type: "reference", target: "human", id: "wearer",
        location: { file: "src/models/weapons/AutoMovieArchetypeArmour.fit.test.ts", line: 121, column: 15 },
      },
    });
    assert.equal(declaration.attachment?.id, "rightLowerArm");
    assert.deepEqual(declaration.draw.wearer, { forearmRadius: "forearmRadius", forearm: "forearm" });
    requireDrawnFaults(compiler.model.compile(declaration));
  });

  test("missing forearm tape survives attachment and leaves independent measurements available", (): void => {
    const location = { file: "src/models/weapons/AutoMovieArchetypeArmour.fit.test.ts", line: 140, column: 5 };
    const eye = { palpebralFissureLength: 29, palpebralFissureHeight: 8 };
    const ear = { length: 65, breadth: 31, protrusion: 24 };
    const human: IAutoMovieHumanInput = {
      type: "human", id: "subject", location,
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
      const guards = (["gauntlet", "vambrace"] as const).map((kind) =>
        AutoMovieArchetypeArmour.create({
          id: kind, location, kind, thickness: 0.0015, side: "left",
          wearer: { ...source, type: "reference", location },
        }, 4),
      );
      requireArchetypeFixture(local.replace([human, ...guards]));
      for (const guard of guards) {
        const result = local.model.compile(guard.id);
        const faults = requireDrawnFaults(result);
        assert.ok(faults.some(({ segments }) =>
          segments.slice(-4).join(".") === "parameters.body.anatomy.forearmCircumference",
        ), JSON.stringify(faults));
        near(requireArchetypeFixture(local.model.product(source, {
          type: "bodyMeasure", name: "shankRadius",
        })), 0.36 / (2 * Math.PI), "measured calf radius");
      }
    } finally {
      local.close();
    }
  });

  test("walls a mail shirt equally outside the fitted chest and keeps its record's length", (): void => {
    // Metropolitan Museum 34324: 91.5 cm long.
    const { x, y, z } = size(
      compile(AutoMovieArchetypeArmour.create({ location: { file: "src/models/weapons/AutoMovieArchetypeArmour.fit.test.ts", line: 139, column: 15 },  kind: "mail", model: "met34324", measure: BODY })),
    );
    near(y, 0.915, "length");
    assert.ok(x > 0.34, `the mail lies outside the chest: ${x}`);
    near(x - 0.34, z - 0.24, "one wall all round");
  });
});
