import { AutoMovieArchetypeTrousers } from "@automovie/archetypes";
import { AutoMovieCoreGarmentCompiler } from "@automovie/core";
import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentSupport,
  IAutoMovieGarmentWearer,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieHumanBodyAnatomy } from "../../generation/anatomy/AutoMovieHumanBodyAnatomy";
import { AutoMovieHumanBodyLaw } from "../../generation/anatomy/AutoMovieHumanBodyLaw";
import { AutoMovieHumanGarmentWearer } from "../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { F_AVERAGE } from "../test/people/F_AVERAGE";

const STRETCH: number = 0.08;

const FABRIC: IAutoMovieGarmentFabric = {
  id: "twill",
  density: 0.2,
  thickness: 0.001,
  warp: 691.472,
  weft: 425.985,
  shear: 89.21,
  bending: 3.6145e-6,
  damping: 0,
};

function even(value: number): AutoMovieArchetypeTrousers.IQuarters {
  return {
    frontLeft: value,
    frontRight: value,
    backLeft: value,
    backRight: value,
  };
}

/** One average person, prepared once. */
function prepare() {
  const definition = AutoMovieHumanBodyLaw.define(F_AVERAGE.params);
  assert.ok(definition.success);
  const inputs = AutoMovieHumanPreparedSkin.bodyInputs(definition.value);
  const skin = AutoMovieHumanPreparedSkin.prepare(
    inputs.mesh,
    inputs.frames,
    inputs.options,
  );
  const binding = AutoMovieHumanGarmentWearer.prepare(skin);
  assert.ok(binding.success, JSON.stringify(binding));
  return { binding: binding.value, tape: AutoMovieHumanBodyAnatomy.resolve(F_AVERAGE.params) };
}

describe("trousers on a prepared person", (): void => {
  const person = prepare();
  const wearer: IAutoMovieGarmentWearer = person.binding.neutral;
  const { tape } = person;
  const left = wearer.joints.leftUpperLeg!;
  const right = wearer.joints.rightUpperLeg!;
  const middle = { x: (left.x + right.x) / 2, z: (left.z + right.z) / 2 };
  const waist = { x: middle.x, y: tape.waistHeight / 1000, z: middle.z };
  // The measures the cut needs, taken on the skin from the natural waist.
  const taken = person.binding.measure();
  assert.ok(taken.success, JSON.stringify(taken));
  const { crossSeam, crossSeamFront, waistToSeat } = taken.value.measures;
  // The section at the fullest seat.
  const seat = { x: middle.x, y: waist.y - waistToSeat, z: middle.z };

  /** Cut to the person's own girths, scaled in width. */
  function draft(scale: number): IAutoMovieGarmentCut {
    const w = person.binding.section(waist);
    const s = person.binding.section(seat);
    assert.ok(w.success && s.success, JSON.stringify([w, s]));
    const quarters = (
      one: typeof w.value,
    ): AutoMovieArchetypeTrousers.IQuarters => ({
      frontLeft: scale * one.frontLeft,
      frontRight: scale * one.frontRight,
      backLeft: scale * one.backLeft,
      backRight: scale * one.backRight,
    });
    const fork: number = (tape.inseam + 0.05) / 1000 + 0.04;
    const leg: AutoMovieArchetypeTrousers.ILeg = {
      thigh: (scale * tape.thighCircumference) / 1000,
      ease: 0.04,
      knee: fork - tape.midpatellaHeight / 1000,
      kneeGirth: (scale * tape.kneeCircumference) / 1000,
      hem: 0.4,
      passage: (scale * tape.heelAnkleCircumference) / 1000,
      inseam: tape.inseam / 1000,
    };
    const rise: number = waist.y - fork;
    const cut = AutoMovieArchetypeTrousers.draft({
      density: FABRIC.density,
      waist: quarters(w.value),
      waistEase: even(0),
      seat: quarters(s.value),
      seatEase: even(0.01),
      crotch: { front: crossSeamFront, back: crossSeam - crossSeamFront },
      crotchEase: { front: 0, back: 0.01 },
      centre: { front: 0.01, back: 0.03 },
      rise,
      depth: waistToSeat,
      band: 0.035,
      left: leg,
      right: leg,
      levels: [],
      darts: [],
      allowance: { seam: 0.01, waist: 0.01, hem: 0.03 },
      segments: 8,
      spacing: 0.03,
    });
    assert.ok(cut.success, JSON.stringify(cut));
    return cut.value;
  }

  function support(
    worn: IAutoMovieGarmentWearer,
  ): IAutoMovieGarmentSupport {
    return {
      wearer: worn,
      at: waist,
      fabric: FABRIC,
      clearance: 0.002,
      stretch: STRETCH,
    };
  }

  it("rest on the person within the stretch", (): void => {
    const started: number = Date.now();
    const fit = AutoMovieCoreGarmentCompiler.wear(draft(1), support(wearer));
    const seconds: number = (Date.now() - started) / 1000;
    assert.ok(fit.success, `${seconds} s: ${JSON.stringify(fit)}`);
    assert.ok(fit.value.extension <= STRETCH);
  }, 300_000);
});
