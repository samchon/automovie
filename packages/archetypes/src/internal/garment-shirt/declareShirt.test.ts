import { nclose } from "@automovie/config";
import { AutoMovieCoreGarmentCompiler } from "@automovie/core";
import type { IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { AutoMovieArchetypeShirt as Shirt } from "../../garment/AutoMovieArchetypeShirt";
import { declareShirt } from "./declareShirt";

const even = (value: number): Shirt.IQuarters => ({
  frontLeft: value,
  frontRight: value,
  backLeft: value,
  backRight: value,
});

/** Fuller front chest, fuller back hip and unequal sides. */
const params: Shirt.IParams = {
  left: {
    shoulder: 0.2,
    arm: 0.28,
    ease: 0.06,
    length: 0.61,
    cuff: 0.24,
    passage: 0.22,
  },
  torso: 0.65,
  depth: 0.21,
  chest: {
    frontLeft: 0.25,
    frontRight: 0.245,
    backLeft: 0.23,
    backRight: 0.235,
  },
  chestEase: even(0.02),
  hip: { frontLeft: 0.23, frontRight: 0.235, backLeft: 0.255, backRight: 0.25 },
  hipEase: even(0.02),
  levels: [
    {
      drop: 0.2,
      arcs: {
        frontLeft: 0.225,
        frontRight: 0.23,
        backLeft: 0.215,
        backRight: 0.22,
      },
      ease: even(0.02),
    },
  ],
  frontDrop: 0.08,
  backDrop: 0.03,
  halfNeck: 0.09,
  placket: 0.025,
  band: 0.035,
  segments: 8,
  stations: [0.06, 0.25, 0.5],
  density: 0.16,
  allowance: { seam: 0.01, neck: 0.006, hem: 0.02, cuff: 0.01 },
};

describe("declareShirt", (): void => {
  it("keeps the measured hem, sleeves and cuffs, and equal runs at every seam", (): void => {
    const cut = AutoMovieCoreGarmentCompiler.cut(declareShirt(params));
    assert.ok(cut.success);
    const points = (panel: string, id: string): readonly IAutoMovieVector2[] =>
      cut.value.pattern.panels
        .find((one) => one.id === panel)!
        .edges.find((edge) => edge.id === id)!.points;
    const run = (panel: string, ...ids: string[]): number =>
      ids.reduce((sum, id) => sum + measure(points(panel, id)), 0);
    for (const [side, front, back] of [
      ["left", "frontLeft", "backLeft"],
      ["right", "frontRight", "backRight"],
    ] as const) {
      assert.ok(
        nclose(
          params.placket + run(`${side}.front`, "hem") + run(`${side}.back`, "hem"),
          params.hip[front] + params.hip[back] + 0.04,
          1e-9,
        ),
      );
      for (const [part, ...ids] of [
        ["", "side", "side.chest"],
        ["", "shoulder"],
        [".sleeve", "inner"],
        [".sleeve", "outer"],
        [".cuff", "inner"],
      ] as const)
        assert.ok(
          nclose(
            run(`${side}.front${part}`, ...ids),
            run(`${side}.back${part}`, ...ids),
            1e-9,
          ),
          `${side}${part} ${ids[0]}`,
        );
      const round = (part: string, ...ids: string[]): number =>
        run(`${side}.front${part}`, ...ids) + run(`${side}.back${part}`, ...ids);
      assert.ok(
        nclose(
          round("", "armhole", "armhole.pitch", "armhole.shoulder"),
          round(".sleeve", "cap", "cap.pitch", "cap.crown"),
          1e-9,
        ),
      );
      // Shoulder tip to cuff along the arm, with the cuff's own depth.
      assert.ok(
        nclose(run(`${side}.front.sleeve`, "outer") + params.band, 0.61, 1e-9),
      );
      assert.ok(
        nclose(run(`${side}.front.cuff`, "rim") + run(`${side}.back.cuff`, "rim"), 0.24, 1e-9),
      );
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
