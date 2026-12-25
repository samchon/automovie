import type {
  IAutoMovieDressingSurface,
  IAutoMovieHumanParameters,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieHumanGarmentWearer } from "../../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { humanBodyAnatomyResolve } from "../../../internal/body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../../../internal/test/people/HUMAN_TEST_PEOPLE";
import { declareHumanOutfit } from "./declareHumanOutfit";

test("resolved body girths let a person who omits arm, hand and knee girths wear every outfit", (): void => {
  const minimalAuthor: IAutoMovieHumanParameters = {
    body: { anatomy: { sex: "female", stature: 1650 } },
    head: HUMAN_TEST_PEOPLE.averageWoman.params.head,
  };
  // Omitting arm/hand/knee girths fails against raw authored anatomy,
  // while resolved body anatomy supplies conditional estimates for every outfit.
  const wearer: IAutoMovieDressingSurface = {
    type: "surface",
    positions: new Float32Array([0, 0, 0, 0.1, 0, 0, 0, 0.1, 0]),
    indices: [0, 1, 2],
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
      hpsToWaistBack: 0.41,
      hpsToBust: 0.26,
      waistToArmpit: 0.21,
      waistToHips: 0.11,
      waistToSeat: 0.20,
      waistToSeatSide: 0.21,
      waistToUpperLeg: 0.25,
      crossSeam: 0.68,
      crossSeamFront: 0.30,
    },
  };
  assert.throws(
    () => declareHumanOutfit(wearer, measurement, minimalAuthor.body.anatomy, "shirt"),
    /girths of the arm, the hand and the knee/u,
  );
  const resolved = humanBodyAnatomyResolve(minimalAuthor);
  for (const outfit of ["shirt", "coat", "hoodie"] as const) {
    const dressing = declareHumanOutfit(wearer, measurement, resolved, outfit);
    assert.equal(dressing.id, outfit);
    assert.ok(dressing.layers.length >= 2);
  }
});
