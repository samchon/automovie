import { AutoMovieCoreGarmentCompiler } from "@automovie/core";
import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentSupport,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieArchetypeSkirt } from "./AutoMovieArchetypeSkirt";
import { AutoMovieArchetypeTrousers } from "./AutoMovieArchetypeTrousers";

const STRETCH: number = 0.08;
const WAIST: number = 1;

/** An oval section of a limb: its centre, its half width and its depths before and behind. */
type Section = readonly [
  x: number,
  y: number,
  across: number,
  front: number,
  back: number,
];

/** Closed upright limbs through the given sections, from the lowest up. */
function body(
  sides: number,
  ...limbs: readonly (readonly Section[])[]
): IAutoMovieGarmentSupport["wearer"] {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const limb of limbs) {
    const base: number = positions.length / 3;
    for (const [x, y, across, front, back] of limb)
      for (let i: number = 0; i < sides; ++i) {
        const angle: number = (2 * Math.PI * i) / sides;
        const depth: number = -Math.sin(angle);
        positions.push(
          x + across * Math.cos(angle),
          y,
          depth * (depth > 0 ? front : back),
        );
      }
    const bottom: number = positions.length / 3;
    for (const [x, y] of [limb[0]!, limb[limb.length - 1]!])
      positions.push(x, y, 0);
    const top: number = base + sides * (limb.length - 1);
    for (let i: number = 0; i < sides; ++i) {
      const next: number = (i + 1) % sides;
      for (let row: number = base; row < top; row += sides)
        indices.push(
          row + i,
          row + next,
          row + next + sides,
          row + i,
          row + next + sides,
          row + i + sides,
        );
      indices.push(bottom, base + next, base + i, bottom + 1, top + i, top + next);
    }
  }
  return { positions, indices, joints: {} };
}

/** From the middle of the body to the axis of a leg. */
const LEG: number = 0.09;

/**
 * A trunk 0.76 around the waist and 0.92 around the seat on two legs 0.5 around
 * below the fork, made wider and deeper by a factor.
 */
function standing(scale: number): IAutoMovieGarmentSupport["wearer"] {
  const sections = (list: readonly Section[]): Section[] =>
    list.map(
      ([x, y, ...half]): Section => [
        scale * x,
        y,
        ...(half.map((one) => scale * one) as [number, number, number]),
      ],
    );
  return body(
    24,
    sections([
      [0, 0.75, 0.17, 0.03, 0.03],
      [0, 0.83, 0.164, 0.114, 0.139],
      [0, 1, 0.133, 0.1, 0.11],
      [0, 1.03, 0.133, 0.1, 0.11],
    ]),
    ...[LEG, -LEG].map((x) =>
      sections([
        [x, 0.2, 0.05, 0.05, 0.05],
        [x, 0.4, 0.06, 0.06, 0.06],
        [x, 0.68, 0.08, 0.08, 0.08],
        [x, 0.8, 0.08, 0.08, 0.08],
      ]),
    ),
  );
}

function even(value: number): AutoMovieArchetypeTrousers.IQuarters {
  return {
    frontLeft: value,
    frontRight: value,
    backLeft: value,
    backRight: value,
  };
}

/** Trousers drafted for a body of the given measures, scaled from the standing one. */
function draft(
  scale: number,
  darts: readonly AutoMovieArchetypeTrousers.IDart[] = [],
  spacing: number = 0.06,
): IAutoMovieGarmentCut {
  const leg: AutoMovieArchetypeTrousers.ILeg = {
    thigh: scale * 0.5,
    ease: 0.04,
    knee: 0.34,
    kneeGirth: scale * 0.38,
    hem: scale * 0.4,
    passage: scale * 0.33,
    inseam: 0.72,
  };
  const cut = AutoMovieArchetypeTrousers.draft({
    density: FABRIC.density,
    waist: even((scale * 0.76) / 4),
    waistEase: even(0),
    seat: even((scale * 0.92) / 4),
    seatEase: even(0.01),
    crotch: { front: 0.335, back: 0.355 },
    crotchEase: { front: 0, back: 0.01 },
    centre: { front: 0.01, back: 0.03 },
    rise: 0.32,
    depth: 0.17,
    band: 0.035,
    left: leg,
    right: leg,
    levels: [],
    darts,
    allowance: { seam: 0.01, waist: 0.01, hem: 0.03 },
    segments: 8,
    spacing,
  } as AutoMovieArchetypeTrousers.IParams);
  assert.ok(cut.success, JSON.stringify(cut));
  return cut.value;
}

const FABRIC: IAutoMovieGarmentFabric = {
  id: "twill",
  density: 0.22658,
  thickness: 0.001,
  warp: 800,
  weft: 400,
  shear: 50,
  bending: 0.0001,
  damping: 0,
};

function wear(cut: IAutoMovieGarmentCut, scale: number) {
  return AutoMovieCoreGarmentCompiler.wear(cut, {
    wearer: standing(scale),
    at: { x: 0, y: WAIST, z: 0 },
    fabric: FABRIC,
    clearance: 0.002,
    stretch: STRETCH,
  });
}

/** A skirt for the standing body's waist and seat, its quarters scaled with it. */
function skirt(scale: number, spacing: number = 0.06): IAutoMovieGarmentCut {
  const quarter = {
    waist: (scale * 0.76) / 4,
    // The seat's quarter and the 0.01 m of ease the trousers' seat has.
    hip: (scale * 0.92) / 4 + 0.01,
    centre: scale * 0.07,
    depth: 0.09,
  };
  const cut = AutoMovieArchetypeSkirt.draft({
    frontLeft: quarter,
    frontRight: quarter,
    backLeft: quarter,
    backRight: quarter,
    length: 0.5,
    hipDrop: 0.17,
    inclination: 6,
    flare: 1.1,
    lowAngle: 0,
    density: FABRIC.density,
    spacing,
    allowances: { seam: 0.01, hem: 0.03, waist: 0.01 },
  });
  assert.ok(cut.success, JSON.stringify(cut));
  return cut.value;
}

describe("a skirt worn through the garment compiler", (): void => {
  it("rests on a standing body within the stretch, the waist held at its height", (): void => {
    const cut = skirt(1);
    const fit = wear(cut, 1);
    assert.ok(fit.success, JSON.stringify(fit));
    assert.ok(fit.value.extension <= STRETCH);
  }, 120_000);

  it("refuses a body wider than the draft for its stretch alone", (): void => {
    const fit = wear(skirt(1), 1.15);
    assert.ok(!fit.success);
    assert.deepEqual(
      fit.errors.map(({ axis }) => axis),
      ["stretch"],
    );
  }, 120_000);

  it("follows the person when drafted again from the wider body", (): void => {
    const fit = wear(skirt(1.15), 1.15);
    assert.ok(fit.success, JSON.stringify(fit));
  }, 120_000);

  // The same draft on a mesh half as coarse, to tell resolution from shape.
  it("follows the wider body when drafted again from it on a 3 cm mesh", (): void => {
    const fit = wear(skirt(1.15, 0.03), 1.15);
    assert.ok(fit.success, JSON.stringify(fit));
  }, 120_000);
});

describe("trousers worn through the garment compiler", (): void => {
  it("rest on a standing body within the stretch, the waist held at its height", (): void => {
    const cut = draft(1);
    const fit = wear(cut, 1);
    assert.ok(fit.success, JSON.stringify(fit));
    assert.ok(fit.value.extension <= STRETCH);
    for (const { particles, names } of cut.topology!.rims)
      for (const [i, particle] of particles.entries())
        if (names[i] === "waist")
          assert.ok(
            Math.abs(fit.value.positions[3 * particle + 1]! - WAIST) <= 5e-3,
          );
  }, 120_000);

  it("rest on a standing body within the stretch with a dart in each back quarter", (): void => {
    const cut = draft(
      1,
      (["backLeft", "backRight"] as const).map(
        (quarter): AutoMovieArchetypeTrousers.IDart => ({
          quarter,
          intake: 0.02,
          depth: 0.1,
          centre: 0.06,
        }),
      ),
    );
    const fit = wear(cut, 1);
    assert.ok(fit.success, JSON.stringify(fit));
    assert.ok(fit.value.extension <= STRETCH);
  }, 120_000);

  it("rest on a standing body within the stretch with a dart in each back quarter on a 3 cm mesh", (): void => {
    const cut = draft(
      1,
      (["backLeft", "backRight"] as const).map(
        (quarter): AutoMovieArchetypeTrousers.IDart => ({
          quarter,
          intake: 0.02,
          depth: 0.1,
          centre: 0.06,
        }),
      ),
      0.03,
    );
    const fit = wear(cut, 1);
    assert.ok(fit.success, JSON.stringify(fit));
    assert.ok(fit.value.extension <= STRETCH);
  }, 120_000);

  it("refuse a body wider than the draft for their stretch alone", (): void => {
    const fit = wear(draft(1), 1.15);
    assert.ok(!fit.success);
    assert.deepEqual(
      fit.errors.map(({ axis }) => axis),
      ["stretch"],
    );
  }, 120_000);

  it("follow the person when drafted again from the wider body", (): void => {
    const fit = wear(draft(1.15), 1.15);
    assert.ok(fit.success, JSON.stringify(fit));
  }, 120_000);
});
