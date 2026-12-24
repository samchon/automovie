import type { AutoMovieSkinJoint, AutoMovieVector3Tuple } from "@automovie/interface";
import { describe, expect, it } from "vitest";

import { mirrorHumanSkinWeights } from "./mirrorHumanSkinWeights";
import { pairHumanSkinSides } from "./pairHumanSkinSides";

const palette: AutoMovieSkinJoint[] = ["hips", "leftUpperLeg", "rightUpperLeg"];
const paletteIndex: Map<AutoMovieSkinJoint, number> = new Map(palette.map((name, slot) => [name, slot]));
const joints = (right: number): Map<AutoMovieSkinJoint, AutoMovieVector3Tuple> =>
  new Map<AutoMovieSkinJoint, AutoMovieVector3Tuple>([
    ["hips", [0, 1, 0]], ["leftUpperLeg", [0, 0.9, -0.1]], ["rightUpperLeg", [0, 0.9, right]],
  ]);
/** A right vertex, its left reflection, one on the plane and one without a reflection. */
const positions: number[] = [0.1, 0.5, 0.2, 0.1, 0.5, -0.2, 0.1, 0.8, 0, 0.3, 0.5, 0.2];
/** Every vertex on its own, without seam copies. */
const alone = (positions: readonly number[]): number[] => Array.from({ length: positions.length / 3 }, (_, v) => v);
const pairs: Int32Array = pairHumanSkinSides(positions, alone(positions));

describe("pairHumanSkinSides", () => {
  it("pairs reflections, the plane with itself and nothing else", () => {
    expect(Array.from(pairs)).toEqual([1, 0, 2, -1]);
  });

  it("leaves a place alone that two vertices share", () => {
    const left: number[] = positions.slice(3, 6);
    for (const [places, expected] of [
      [[...positions, ...left], [-1, -1, 2, -1, -1]],
      [[...positions, ...left, ...left], [-1, -1, 2, -1, -1, -1]],
    ])
      expect(Array.from(pairHumanSkinSides(places!, alone(places!)))).toEqual(expected);
  });

  it("gives seam copies the reflection of their first vertex", () => {
    const seam: number[] = [...positions, ...positions.slice(3, 9)];
    expect(Array.from(pairHumanSkinSides(seam, [0, 1, 2, 3, 1, 2]))).toEqual([1, 0, 2, -1, 0, 2]);
  });
});

describe("mirrorHumanSkinWeights", () => {
  it("copies the left row with the joints of the other side", () => {
    const slots: number[] = [0, 2, 1, 0, 0, 1, 0, 2];
    const weights: number[] = [0.5, 0.5, 0.7, 0.3, 0.6, 0.4, 0.2, 0.8];
    mirrorHumanSkinWeights({ positions, palette, paletteIndex, jointPositions: joints(0.1) }, pairs, slots, weights);
    expect(slots).toEqual([2, 0, 1, 0, 0, 1, 0, 2]);
    expect(weights).toEqual([0.7, 0.3, 0.7, 0.3, 0.6, 0.4, 0.2, 0.8]);
  });

  it("keeps every row where the sides of the skeleton differ", () => {
    const slots: number[] = [0, 2, 1, 0, 0, 1, 0, 2];
    const weights: number[] = [0.5, 0.5, 0.7, 0.3, 0.6, 0.4, 0.2, 0.8];
    mirrorHumanSkinWeights({ positions, palette, paletteIndex, jointPositions: joints(0.12) }, pairs, slots, weights);
    expect(slots).toEqual([0, 2, 1, 0, 0, 1, 0, 2]);
    expect(weights).toEqual([0.5, 0.5, 0.7, 0.3, 0.6, 0.4, 0.2, 0.8]);
  });
});
