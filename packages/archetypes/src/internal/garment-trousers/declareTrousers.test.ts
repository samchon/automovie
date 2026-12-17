import { nclose } from "@automovie/config";
import { AutoMovieCoreGarmentCompiler } from "@automovie/core";
import type { IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { AutoMovieArchetypeTrousers as Trousers } from "../../garment/AutoMovieArchetypeTrousers";
import { declareTrousers } from "./declareTrousers";

/** A body whose quarters differ front to back and left to right. */
const leg: Trousers.ILeg = {
  thigh: 0.5,
  ease: 0.04,
  knee: 0.34,
  kneeGirth: 0.38,
  hem: 0.4,
  passage: 0.33,
  inseam: 0.72,
};
const params: Trousers.IParams = {
  waist: { frontLeft: 0.17, frontRight: 0.18, backLeft: 0.21, backRight: 0.2 },
  waistEase: { frontLeft: 0, frontRight: 0, backLeft: 0, backRight: 0 },
  seat: { frontLeft: 0.21, frontRight: 0.22, backLeft: 0.25, backRight: 0.24 },
  seatEase: {
    frontLeft: 0.012,
    frontRight: 0.01,
    backLeft: 0.008,
    backRight: 0.01,
  },
  levels: [
    {
      drop: 0.09,
      arcs: {
        frontLeft: 0.205,
        frontRight: 0.21,
        backLeft: 0.215,
        backRight: 0.21,
      },
      ease: {
        frontLeft: 0.005,
        frontRight: 0.005,
        backLeft: 0,
        backRight: 0.002,
      },
    },
  ],
  darts: [
    { quarter: "backLeft", intake: 0.02, depth: 0.1, centre: 0.08 },
    { quarter: "backRight", intake: 0.02, depth: 0.1, centre: 0.08 },
  ],
  crotch: { front: 0.335, back: 0.355 },
  crotchEase: { front: 0, back: 0.01 },
  centre: { front: 0.01, back: 0.03 },
  rise: 0.32,
  depth: 0.17,
  band: 0.035,
  left: leg,
  right: leg,
  segments: 12,
  allowance: { seam: 0.01, waist: 0.01, hem: 0.03 },
};

describe("declareTrousers", (): void => {
  it("keeps the measured waist, crotch arcs and hems, and equal runs at every seam", (): void => {
    const cut = AutoMovieCoreGarmentCompiler.cut(declareTrousers(params));
    assert.ok(cut.success);
    const run = (panel: string, ids: readonly string[]): number =>
      cut.value.pattern.panels
        .find(({ id }) => id === panel)!
        .edges.filter(({ id }) => ids.includes(id))
        .reduce((sum, { points }) => sum + measure(points), 0);
    for (const [side, front, back] of [
      ["left", "frontLeft", "backLeft"],
      ["right", "frontRight", "backRight"],
    ] as const) {
      const waist: number =
        run(`${side}Front`, ["waistband"]) + run(`${side}Back`, ["waistband"]);
      // The waist is cut wider by the dart's intake, which the dart takes up.
      assert.ok(nclose(waist - 0.02, params.waist[front] + params.waist[back], 1e-9));
      for (const seam of [
        ["inseam", "inseam.shin"],
        ["outseam.shin", "outseam", "outseam.hip"],
      ])
        assert.ok(
          nclose(run(`${side}Front`, seam), run(`${side}Back`, seam), 1e-9),
          `${side} ${seam[0]}`,
        );
      assert.ok(
        nclose(run(`${side}Front`, ["hem"]) + run(`${side}Back`, ["hem"]), leg.hem, 1e-9),
      );
      assert.ok(nclose(run(`${side}Front`, ["rise", "crotch"]), 0.335, 1e-9));
      assert.ok(nclose(run(`${side}Back`, ["rise", "crotch"]), 0.365, 1e-9));
    }
  });
});

function measure(points: readonly IAutoMovieVector2[]): number {
  return points
    .slice(1)
    .reduce(
      (sum, p, i) => sum + Math.hypot(p.x - points[i]!.x, p.y - points[i]!.y),
      0,
    );
}
