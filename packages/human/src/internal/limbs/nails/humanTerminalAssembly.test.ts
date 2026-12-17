import { nclose } from "@automovie/config";
import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanFootConstruction,
  IAutoMovieHumanHandConstruction,
  IAutoMovieHumanHandForm,
  IAutoMovieHumanHandScales,
  IAutoMovieHumanHandWrist,
  IAutoMovieHumanNailWindow,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanFootConstruction } from "../../../generation/foot/sole/AutoMovieHumanFootConstruction";
import { AutoMovieHumanHandConstruction } from "../../../generation/hand/palm/AutoMovieHumanHandConstruction";
import { humanHandForm } from "../../hand/hand-form/humanHandForm";
import { humanHandMapHandPoint } from "../../hand/hand-map/humanHandMapHandPoint";
import type { IHumanNailPlateParams } from "./IHumanNailPlateParams";
import type { IHumanRayPlates } from "./IHumanRayPlates";

const NARROW: IHumanNailPlateParams = {
  lengthShare: 0.4,
  widthShare: 0.35,
  liftShare: 0.03,
  sagShare: 0.08,
};
const WIDE: IHumanNailPlateParams = { ...NARROW, widthShare: 0.7 };

function calibration(): IAutoMovieHumanBodyCalibration {
  return { stature: 1700, chains: [], events: [], poles: [], apertures: [], eyes: [] };
}

test("bilateral foot construction applies plate measurements only on the requested rays", (): void => {
  const inputs: IAutoMovieHumanFootConstruction.IInputs = {
    left: { length: 258, breadth: 99, ankle: 69 },
    right: { length: 246, breadth: 94, ankle: 65 },
    scale: 1, fat: 0, muscularity: 0,
  };
  const before: IAutoMovieHumanBodyCalibration = AutoMovieHumanFootConstruction.add(
    calibration(), inputs, { left: { 0: NARROW }, right: { 3: WIDE } },
  );
  const after: IAutoMovieHumanBodyCalibration = AutoMovieHumanFootConstruction.add(
    calibration(), inputs, { left: { 0: WIDE }, right: { 3: NARROW } },
  );
  assert.equal(after.nails!.length, 10);
  for (let i: number = 0; i < 10; ++i) {
    const a: IAutoMovieHumanNailWindow = before.nails![i]!;
    const b: IAutoMovieHumanNailWindow = after.nails![i]!;
    const factor: number = i === 0 ? 2 : i === 8 ? 0.5 : 1;
    // A binary rescaling is exact. Window placement and axis stay unchanged.
    assert.deepEqual(b, { ...a, width: factor * a.width });
  }
  assert.deepEqual(after.poles, before.poles);
});

test("one hand form carries independent thumb and finger plates through reflection", (): void => {
  const hand: IAutoMovieHumanHandForm = humanHandForm();
  const across: AutoMovieVector3Tuple = [0.8, 0.6, 0];
  function build(
    side: "left" | "right",
    nails: IHumanRayPlates,
  ): IAutoMovieHumanHandConstruction.IBuilt<IAutoMovieHumanHandWrist> {
    return AutoMovieHumanHandConstruction.build({
      calibration: calibration(),
      side,
      given: { length: 188, palm: 106, breadth: 86, thumb: 60 },
      circumference: 200,
      wristTape: 165,
      lofted: true,
      makeArm(scales: IAutoMovieHumanHandScales): IAutoMovieHumanHandWrist {
        const wrist: AutoMovieVector3Tuple = [0, 850, 310];
        return {
          wrist,
          crease: humanHandMapHandPoint(hand.creaseCentre, scales, wrist),
          elbow: [0, 1100, 310],
          girth: (): number => 165,
        };
      },
    }, hand, { across, nails });
  }
  const left: IAutoMovieHumanHandConstruction.IBuilt<IAutoMovieHumanHandWrist> =
    build("left", { 0: NARROW, 2: WIDE });
  const right: IAutoMovieHumanHandConstruction.IBuilt<IAutoMovieHumanHandWrist> =
    build("right", { 0: WIDE, 2: NARROW });
  assert.equal(left.nails.length, 5);
  assert.equal(right.nails.length, 5);
  for (let i: number = 0; i < 5; ++i) {
    const a: IAutoMovieHumanNailWindow = left.nails[i]!;
    const b: IAutoMovieHumanNailWindow = right.nails[i]!;
    const factor: number = i === 0 ? 2 : i === 2 ? 0.5 : 1;
    // Roundoff from the two knuckle solves and unit-vector projections.
    assert.ok(nclose(b.width, a.width * factor, 1e-9));
    assert.ok(nclose(b.root, a.root, 1e-9));
    assert.ok(nclose(AutoMovieCoreSolidVector.dot(a.dorsal, across), 0, 1e-12));
    assert.ok(nclose(a.dorsal[2], -b.dorsal[2], 1e-12));
    assert.equal(a.chain, left.digits[i]!.name);
    assert.equal(b.chain, right.digits[i]!.name);
  }
});
