import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieArchetypeSkirt } from "./AutoMovieArchetypeSkirt";
import { AutoMovieArchetypeTrousers } from "./AutoMovieArchetypeTrousers";

/** The four equal arcs of the standing fixture. */
function even(value: number): AutoMovieArchetypeTrousers.IQuarters {
  return {
    frontLeft: value,
    frontRight: value,
    backLeft: value,
    backRight: value,
  };
}

function trousers(
  scale: number,
  spacing: number,
  darts: readonly AutoMovieArchetypeTrousers.IDart[],
): IAutoMovieGarmentDeclaration {
  const leg: AutoMovieArchetypeTrousers.ILeg = {
    thigh: scale * 0.5,
    ease: 0.04,
    knee: 0.34,
    kneeGirth: scale * 0.38,
    hem: scale * 0.4,
    passage: scale * 0.33,
    inseam: 0.72,
  };
  return AutoMovieArchetypeTrousers.draft(undefined, {
    pockets: { front: true, back: true },
    density: 0.22658,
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
  });
}

function skirt(scale: number, spacing: number): IAutoMovieGarmentDeclaration {
  const quarter = {
    waist: (scale * 0.76) / 4,
    hip: (scale * 0.92) / 4 + 0.01,
    centre: scale * 0.07,
    depth: 0.09,
  };
  return AutoMovieArchetypeSkirt.draft(undefined, {
    frontLeft: quarter,
    frontRight: quarter,
    backLeft: quarter,
    backRight: quarter,
    length: 0.5,
    hipDrop: 0.17,
    inclination: 6,
    flare: 1.1,
    lowAngle: 0,
    density: 0.22658,
    spacing,
    allowances: { seam: 0.01, hem: 0.03, waist: 0.01 },
  });
}

describe("garment declarations for the standing wearer", () => {
  it.each([1, 1.15])("keeps each waist arc before ease at scale %s", (scale) => {
    const panels = skirt(scale, 0.06);
    const legs = trousers(scale, 0.06, []);
    assert.deepEqual(panels.pieces.map((piece) => piece.id), ["front", "back"]);
    assert.deepEqual(legs.pieces.map((piece) => piece.id), [
      "leftFront",
      "leftBack",
      "rightFront",
      "rightBack",
      "frontLeftPocket.bag",
      "backLeftPocket.bag",
      "frontRightPocket.bag",
      "backRightPocket.bag",
    ]);
    for (const face of ["front", "back"])
      for (const side of ["left", "right"]) {
        const arc: number = (scale * 0.76) / 4;
        assert.equal(
          panels.figures?.find(({ id }) => id === `${face}.${side}.waistArc`)?.value,
          arc,
        );
        assert.equal(
          legs.figures?.find(({ id }) => id === `${side}.${face}.skinWaist`)?.value,
          arc,
        );
      }
  });

  it.each([0.06, 0.03])("keeps both back darts at spacing %s", (spacing) => {
    const legs = trousers(
      1,
      spacing,
      (["backLeft", "backRight"] as const).map((quarter) => ({
        quarter,
        intake: 0.02,
        depth: 0.1,
        centre: 0.06,
      })),
    );
    assert.equal(skirt(1.15, spacing).spacing, spacing);
    assert.equal(legs.spacing, spacing);
    for (const piece of legs.pieces.filter(({ id }) => !id.endsWith(".bag")))
      assert.deepEqual(
        piece.darts?.map((dart) => dart.depth),
        piece.id.endsWith("Back") ? [0.1] : [],
      );
  });
});
