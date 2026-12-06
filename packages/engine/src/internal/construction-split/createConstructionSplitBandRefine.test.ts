import type { AutoMovieVector3Tuple, IAutoMovieConstructionSplitBand, IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createConstructionSplitBandRefine } from "./createConstructionSplitBandRefine";

const circle = (r: number): IAutoMovieSolidSurface =>
  ({
    name: "host",
    orientation: -1,
    jet: (u: number, v: number) => ({ p: [r * Math.cos(v), r * Math.sin(v), u] }),
  }) as unknown as IAutoMovieSolidSurface;
// The straight seam from the arc's finish back to its start.
const chord = (from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple): IAutoMovieConstructionSplitBand.IInputSeam =>
  ({
    curve: {
      ends: [from, to],
      at: (t: number) => ({ point: [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t] }),
    },
    corner: 0.1,
  }) as unknown as IAutoMovieConstructionSplitBand.IInputSeam;
const input = (arc: [number, number], count: number, seam?: IAutoMovieConstructionSplitBand.IInputSeam): IAutoMovieConstructionSplitBand.IInput =>
  ({ host: { surface: circle(2), station: 0, into: -1 }, arc, count, ...(seam === undefined ? {} : { seam }) }) as unknown as IAutoMovieConstructionSplitBand.IInput;
const end = (phi: number): AutoMovieVector3Tuple => [2 * Math.cos(phi), 2 * Math.sin(phi), 0];

describe("createConstructionSplitBandRefine", () => {
  test("keeps one strip column per mesh column on a straight chord", () => {
    assert.equal(createConstructionSplitBandRefine(input([0, Math.PI], 16)), 1);
  });

  test("refines a curved seam by its largest chord turn in degrees, rounded up", () => {
    // Arc columns 0.025 rad apart turn 1.43 degrees; the straight seam turns none.
    assert.equal(createConstructionSplitBandRefine(input([0, 0.1], 8, chord(end(0.1), end(0)))), 2);
    // A seam read from its far end gives the same turn.
    assert.equal(createConstructionSplitBandRefine(input([0, 0.1], 8, chord(end(0), end(0.1)))), 2);
  });

  test("caps the refinement at 16", () => {
    // Columns 22.5 degrees apart.
    assert.equal(createConstructionSplitBandRefine(input([0, Math.PI], 16, chord(end(Math.PI), end(0)))), 16);
  });
});
