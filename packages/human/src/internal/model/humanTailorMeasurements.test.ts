import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type { IAutoMovieHumanInput, IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanTailorMeasurements } from "./humanTailorMeasurements";

type Lengths = Readonly<Record<keyof typeof grown, number>>;

/** Lengths of three bodies of other builds, millimetres. */
const grown = {
  inseam: 720, cervicaleHeight: 1500, waistHeight: 1050, waistCircumference: 800,
  hipCircumference: 950, crotchLength: 650, posteriorCrotchLength: 350,
  glutealFurrowHeight: 760, thighCircumference: 550, kneeCircumference: 380,
  midpatellaHeight: 460, heelAnkleCircumference: 330,
};
const child: Lengths = {
  inseam: 480, cervicaleHeight: 980, waistHeight: 690, waistCircumference: 540,
  hipCircumference: 620, crotchLength: 470, posteriorCrotchLength: 250,
  glutealFurrowHeight: 510, thighCircumference: 340, kneeCircumference: 260,
  midpatellaHeight: 300, heelAnkleCircumference: 230,
};
const heavy: Lengths = {
  ...grown, inseam: 800, cervicaleHeight: 1660, waistHeight: 1160, waistCircumference: 1300,
  hipCircumference: 1280, crotchLength: 960, posteriorCrotchLength: 520,
};

/** Measures a body of which nothing else than these lengths is known. */
function measure(lengths: Partial<Lengths>, left: number, right: number): ReturnType<typeof humanTailorMeasurements> {
  const anatomy = Object.fromEntries(Object.keys(grown).map((name) => {
    const value: number | undefined = lengths[name as keyof Lengths];
    return [name, value === undefined ? { type: "missing", reason: "not surveyed" } : { type: "observed", value }];
  })) as unknown as IAutoMovieModelProducts.IAnthropometry;
  return humanTailorMeasurements(anatomy, left, right);
}

function block(lengths: Lengths, left: number, right: number): IAutoMovieModelProducts.ITailorMeasurements {
  const result = measure(lengths, left, right);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

test("the seat and the seams are measured from the waist", (): void => {
  // A crotch at 800 mm and a trunk of 700 mm put the seat at 851.1 mm and the navel at 1022.6 mm.
  const value = block(grown, 75, 85);
  assert.ok(nclose(value.waistToSeat, 0.1989, 1e-9));
  assert.ok(nclose(value.crotchFront, 0.3274, 1e-9));
  assert.ok(nclose(value.crotchBack, 0.3774, 1e-9));
});

test.each([["grown", grown], ["child", child], ["heavy", heavy]] as const)("the block of a %s body keeps its laws", (_, lengths): void => {
  const value = block(lengths, 70, 70);
  // Both seams go on from the navel to the waist by the same length.
  assert.ok(nclose(
    value.crotchFront + value.crotchBack - lengths.crotchLength / 1000,
    2 * (value.crotchBack - lengths.posteriorCrotchLength / 1000), 1e-9,
  ));
  // The crotch is a height above the floor, so what the ankle gains the inseam loses.
  assert.ok(nclose(block({ ...lengths, inseam: lengths.inseam - 20 }, 90, 90).waistToSeat, value.waistToSeat, 1e-9));
  // Only the mean of both ankles counts.
  assert.deepEqual(block(lengths, 60, 80), value);
});

test("an ankle at the floor is told, and a missing length has no block", (): void => {
  const flat = measure(grown, 0, 85);
  assert.ok(flat.success);
  assert.deepEqual(flat.warnings!.map(({ kind, segments }) => [kind, segments.at(-1)]), [["range", "ankleHeight"]]);
  const { inseam: _, ...rest } = grown;
  const missing = measure(rest, 75, 85);
  assert.ok(!missing.success);
  assert.deepEqual(missing.errors.map(({ segments }) => segments.at(-1)), ["inseam"]);
});

test("a declared body gives the block of its own lengths, and one with a length unsaid still has a block", (): void => {
  const compiler = new AutoMovieCompiler();
  const subject = (anatomy: Partial<Lengths>): IAutoMovieHumanInput => ({
    type: "human", id: "tailor",
    parameters: {
      head: {}, body: { anatomy },
      extremities: { feet: { left: { ankleHeight: 75 }, right: { ankleHeight: 85 } } },
    } as unknown as NonNullable<IAutoMovieHumanInput["parameters"]>,
  });
  try {
    const whole = compiler.model.product(subject(grown), { type: "tailorMeasurements" });
    if (!whole.success) assert.fail(JSON.stringify(whole.errors));
    assert.deepEqual(whole.value, block(grown, 75, 85));
    const { inseam: _, ...rest } = grown;
    const partial = compiler.model.product(subject(rest), { type: "tailorMeasurements" });
    if (!partial.success) assert.fail(JSON.stringify(partial.errors));
    assert.ok(partial.value.inseam > 0 && partial.value.inseam < partial.value.waistHeight);
    for (const absent of [
      compiler.model.product({ target: "human", id: "absent" }, { type: "tailorMeasurements" }),
      compiler.model.product({ target: "human", id: "absent" }, { type: "bodySections" }),
    ]) {
      assert.ok(!absent.success);
      assert.equal(absent.errors[0]!.kind, "unsupported");
    }
  } finally {
    compiler.close();
  }
});
