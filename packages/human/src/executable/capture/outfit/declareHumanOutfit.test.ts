import { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieDressing,
  IAutoMovieDressingSurface,
  IAutoMovieGarmentCoverage,
  IAutoMovieGarmentCut,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanParameters,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieHumanGarmentWearer } from "../../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { humanBodyAnatomyResolve } from "../../../internal/body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../../../internal/test/people/HUMAN_TEST_PEOPLE";
import { takeHumanProduct } from "../../takeHumanProduct";
import { declareHumanOutfit } from "./declareHumanOutfit";

const minimalAuthor: IAutoMovieHumanParameters = {
  body: { anatomy: { sex: "female", stature: 1650 } },
  head: HUMAN_TEST_PEOPLE.averageWoman.params.head,
};
// Closed outward-wound box (0.12 m × 1.65 m × 0.20 m, waist girth 0.64 m) inside the garments.
const HALF_X: number = 0.06;
const HALF_Z: number = 0.10;
const HEIGHT: number = 1.65;
const wearer: IAutoMovieDressingSurface = {
  type: "surface",
  positions: new Float32Array([
    -HALF_X, 0, -HALF_Z, HALF_X, 0, -HALF_Z, HALF_X, 0, HALF_Z, -HALF_X, 0, HALF_Z,
    -HALF_X, HEIGHT, -HALF_Z, HALF_X, HEIGHT, -HALF_Z, HALF_X, HEIGHT, HALF_Z, -HALF_X, HEIGHT, HALF_Z,
  ]),
  indices: [
    0, 1, 2, 0, 2, 3,
    4, 6, 5, 4, 7, 6,
    1, 5, 6, 1, 6, 2,
    0, 3, 7, 0, 7, 4,
    3, 2, 6, 3, 6, 7,
    0, 4, 5, 0, 5, 1,
  ],
  joints: {
    neck: { x: 0, y: 1.42, z: 0 },
    leftUpperArm: { x: 0, y: 1.37, z: 0.19 },
    leftLowerArm: { x: -0.02, y: 1.11, z: 0.24 },
    leftHand: { x: 0.04, y: 0.86, z: 0.26 },
    leftLowerLeg: { x: 0, y: 0.45, z: 0.09 },
    leftFoot: { x: 0, y: 0.07, z: 0.09 },
  },
};
const measurement: AutoMovieHumanGarmentWearer.IMeasurement = {
  waist: { x: 0, y: 1.02, z: 0 },
  measures: {
    neck: 0.35,
    chest: 0.90,
    waist: 0.72,
    waistBack: 0.35,
    hips: 0.96,
    seat: 0.98,
    seatBack: 0.49,
    upperLeg: 0.56,
    shoulderToShoulder: 0.39,
    shoulderSlope: 18,
    shoulderSlopeFront: 17,
    shoulderSlopeBack: 19,
    hpsToWaistBack: 0.41,
    hpsToBust: 0.26,
    hpsToWaistFront: 0.42,
    waistToArmpit: 0.21,
    waistToHips: 0.11,
    waistToSeat: 0.20,
    waistToSeatSide: 0.21,
    waistToUpperLeg: 0.25,
    crossSeam: 0.68,
    crossSeamFront: 0.30,
  },
};

test("resolved body girths let a person who omits arm, hand and knee girths wear every outfit", (): void => {
  assert.throws(
    (): IAutoMovieDressing =>
      declareHumanOutfit(wearer, measurement, minimalAuthor.body.anatomy, "shirt", minimalAuthor.head.circumference),
    /girths of the arm, the hand and the knee/u,
  );
  const resolved: IAutoMovieHumanBodyAnatomy = humanBodyAnatomyResolve(minimalAuthor);
  for (const outfit of ["shirt", "coat", "hoodie"] as const) {
    const dressing: IAutoMovieDressing =
      declareHumanOutfit(wearer, measurement, resolved, outfit, minimalAuthor.head.circumference);
    assert.equal(dressing.id, outfit);
    assert.ok(dressing.layers.length >= 2);
    assert.deepEqual(dressing.coverage?.regions, AutoMovieArchetypeUnderwear.COVERAGE.regions.map(
      (region: IAutoMovieGarmentCoverage.IRegion): IAutoMovieGarmentCoverage.IRegion => ({
        ...region,
        by: [region.name === "chest" ? outfit === "coat" ? "shirt" : outfit : "trousers"],
      }),
    ));
    for (const layer of dressing.layers.slice(1)) {
      assert.ok("type" in layer.at && layer.at.type === "joint" && layer.at.name === "neck", layer.id);
    }
  }
});

// The seat is narrower than the waist in front and wider at the back.
const taken: AutoMovieHumanGarmentWearer.IMeasurement = {
  ...measurement,
  measures: {
    ...measurement.measures, neck: 0.425, waist: 0.842, waistBack: 0.427,
    seat: 1.002, seatBack: 0.593, waistToSeatSide: 0.205,
  },
};

function cut(index: number): IAutoMovieGarmentCut {
  const dressing: IAutoMovieDressing =
    declareHumanOutfit(wearer, taken, humanBodyAnatomyResolve(minimalAuthor), "hoodie", minimalAuthor.head.circumference);
  const layer: IAutoMovieDressing.ILayer = dressing.layers[index]!;
  assert.ok(layer.garment.type === "garment");
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const layers: IAutoMovieModelProducts["layers"] = takeHumanProduct(
      layer.id,
      compiler.model.product({ ...dressing, layers: [layer], coverage: undefined }, { type: "layers" }),
      true,
    );
    return layers[0]!.cut;
  } finally {
    compiler.close();
  }
}

test("a pullover passes the measured head independently of the neck and uses symbolic wearer landmarks", (): void => {
  const dressing: IAutoMovieDressing =
    declareHumanOutfit(wearer, taken, humanBodyAnatomyResolve(minimalAuthor), "hoodie", minimalAuthor.head.circumference);
  const { garment } = dressing.layers[1]!;
  assert.ok(garment.type === "garment");
  const head: number = minimalAuthor.head.circumference / 1000;
  assert.equal(garment.figures?.find(({ id }) => id === "head")?.value, head);
  assert.ok(garment.figures?.some(({ id }) => id === "anchor.drop"));
  const serialized: string = JSON.stringify(garment.figures);
  assert.ok(serialized.includes('"type":"wearerJoint"'));
  assert.ok(serialized.includes('"type":"wearerDistance"'));
  const { solution }: IAutoMovieGarmentCut = cut(1);
  assert.equal(solution.head, head);
  assert.ok(solution["left.hoodBase"]! + solution["right.hoodBase"]! >= head);
});

test("trousers take up the excess at the back, leave a wider front waist undarted, and use symbolic leg landmarks", (): void => {
  const dressing: IAutoMovieDressing =
    declareHumanOutfit(wearer, taken, humanBodyAnatomyResolve(minimalAuthor), "hoodie", minimalAuthor.head.circumference);
  const { garment } = dressing.layers[0]!;
  assert.ok(garment.type === "garment");
  const serialized: string = JSON.stringify(garment.figures);
  assert.ok(serialized.includes('"joint":"leftLowerLeg"'));
  assert.ok(serialized.includes('"joint":"leftFoot"'));
  for (const side of ["left", "right"]) {
    assert.ok(garment.figures?.some(({ id }) => id === `${side}.front.intake`));
    assert.ok(garment.figures?.some(({ id }) => id === `${side}.back.intake`));
    assert.ok(garment.limits?.filter(({ path }) => path.startsWith("darts[") && !path.endsWith(".quarter")).every(({ when }) => when?.positive === true));
  }
  const { solution }: IAutoMovieGarmentCut = cut(0);
  for (const side of ["left", "right"]) {
    assert.equal(solution[`${side}.front.reach`], solution[`${side}.front.waistArc`]);
    assert.ok(solution[`${side}.back.reach`]! > solution[`${side}.back.waistArc`]!);
    assert.ok(solution[`${side}.back.cutWaist`]! < solution[`${side}.back.seatArc`]!);
  }
});
