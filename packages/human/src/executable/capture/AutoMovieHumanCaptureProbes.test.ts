import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConstruction,
  IAutoMovieMark,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanConicSection } from "../../generation/body/surface/AutoMovieHumanConicSection";
import type { AutoMovieHumanEmptyProbes } from "../../generation/anatomy/AutoMovieHumanEmptyProbes";
import { AutoMovieHumanCaptureProbes } from "./AutoMovieHumanCaptureProbes";

/**
 * Synthetic flat tube on the straight path from (0, 0, 500) to (0, 210, 500)
 * mm, its chart's `u` on +X, so each section spans about +-40 mm in X and only
 * a few millimetres in Z about z = 500. Every station from 0 to 210 lies on
 * the segment, so the hull holds the path line from y = 0 to y = 210 at
 * x = 0, z = 500, and no point with |z| below 400 mm. No specimen constants.
 */
function makeTube(): IAutoMovieHumanConicLoft.IFamily {
  const knots: number[] = [0, 30, 75, 140, 210];
  const rows: number[][] = [];
  for (const [u, v] of [
    [40, 4],
    [3, 1],
    [-38, -3],
    [-2, -1],
  ] as const) {
    rows.push(
      knots.map(
        (_: number, m: number): number =>
          u * (1 + 0.1 * Math.sin(knots[m]! / 53)) + 0.3 * Math.cos(knots[m]! / 37),
      ),
    );
    rows.push(
      knots.map(
        (_: number, m: number): number =>
          v * (1 + 0.08 * Math.cos(knots[m]! / 41)) + 0.2 * Math.sin(knots[m]! / 29),
      ),
    );
  }
  for (let arc = 0; arc < 4; ++arc)
    rows.push(
      knots.map(
        (_: number, m: number): number =>
          0.42 + 0.05 * Math.sin(m + arc * 1.7) + 0.01 * arc,
      ),
    );
  return {
    name: "synthetic.tube",
    centres: [
      [0, 0, 500],
      [0, 210, 500],
    ],
    halves: [],
    up: [1, 0, 0],
    layout: AutoMovieHumanConicSection.limb(0),
    knots,
    values: rows,
  };
}

/** An axis-aligned box in metres, every face wound outward. */
function box(
  name: string,
  min: AutoMovieVector3Tuple,
  max: AutoMovieVector3Tuple,
): IAutoMovieHumanConstruction.IPiece {
  const positions: number[] = [];
  for (let k = 0; k < 2; ++k)
    for (let j = 0; j < 2; ++j)
      for (let i = 0; i < 2; ++i)
        positions.push(
          i === 0 ? min[0] : max[0],
          j === 0 ? min[1] : max[1],
          k === 0 ? min[2] : max[2],
        );
  const quads: number[][] = [
    [0, 4, 6, 2],
    [1, 3, 7, 5],
    [0, 1, 5, 4],
    [2, 6, 7, 3],
    [0, 2, 3, 1],
    [4, 5, 7, 6],
  ];
  const indices: number[] = quads.flatMap(([a, b, c, d]: number[]): number[] => [
    a!, b!, c!, a!, c!, d!,
  ]);
  return { name, positions, indices, diagnostics: [] };
}

function placed(
  name: string,
  point: AutoMovieVector3Tuple,
): AutoMovieHumanEmptyProbes.IPlaced {
  return { type: "placed", name, derivation: "synthetic", point };
}

function states(marks: IAutoMovieMark[]): Record<string, string> {
  return Object.fromEntries(
    marks.map((mark: IAutoMovieMark): [string, string] => [mark.path, mark.kind]),
  );
}

/** Mid-path point, inside the tube's hull. */
const INSIDE: AutoMovieVector3Tuple = [0, 75, 500];
/** Far above the tube, outside its hull. */
const ABOVE: AutoMovieVector3Tuple = [0, 75, 900];
/** The mid-path point's twin across the median plane. */
const TWIN: AutoMovieVector3Tuple = [0, 75, -500];
/** On the median plane between the tube and its twin. */
const MEDIAN: AutoMovieVector3Tuple = [0, 75, 0];

const EVERYTHING: IAutoMovieHumanConstruction.IPiece = box("all", [-2, -2, -2], [2, 2, 2]);

describe("AutoMovieHumanCaptureProbes.mark", () => {
  test("gives no mark without a placed probe", () => {
    assert.deepEqual(
      AutoMovieHumanCaptureProbes.mark({
        person: "p",
        probes: [
          {
            type: "unplaced",
            name: "gap",
            derivation: "synthetic",
            reason: "no wall",
          },
        ],
        members: [],
        pieces: [EVERYTHING],
      }),
      [],
    );
  });

  test("marks each placed probe in listing order, metres, under the person", () => {
    const marks: IAutoMovieMark[] = AutoMovieHumanCaptureProbes.mark({
      person: "figure",
      probes: [
        placed("a", INSIDE),
        { type: "unplaced", name: "b", derivation: "synthetic", reason: "none" },
        placed("c", ABOVE),
      ],
      members: [{ family: makeTube(), mirrored: false }],
      pieces: [],
    });
    assert.deepEqual(
      marks.map((mark: IAutoMovieMark): string => mark.path),
      ["figure/probe/a", "figure/probe/c"],
    );
    for (const [mark, point] of [
      [marks[0]!, INSIDE],
      [marks[1]!, ABOVE],
    ] as const) {
      assert.equal(mark.anchor, "figure");
      assert.equal(mark.shape.type, "points");
      const points: number[] =
        mark.shape.type === "points" ? [...mark.shape.points] : [];
      assert.equal(points.length, 3);
      for (let c = 0; c < 3; ++c)
        assert.ok(Math.abs(points[c]! - point[c]! / 1000) <= 1e-15);
    }
  });

  test("flags a probe outside the families' hull before any skin test", () => {
    const marks: IAutoMovieMark[] = AutoMovieHumanCaptureProbes.mark({
      person: "p",
      probes: [placed("in", INSIDE), placed("out", ABOVE)],
      members: [{ family: makeTube(), mirrored: false }],
      pieces: [EVERYTHING],
    });
    assert.deepEqual(states(marks), {
      "p/probe/in": "probe/filled",
      "p/probe/out": "probe/outside-hull",
    });
    assert.deepEqual(
      marks.map((mark: IAutoMovieMark): boolean | undefined => mark.flagged),
      [true, true],
    );
  });

  test("reads a probe on the skin as filled and one off it as empty", () => {
    const on: IAutoMovieMark[] = AutoMovieHumanCaptureProbes.mark({
      person: "p",
      probes: [placed("in", INSIDE)],
      members: [{ family: makeTube(), mirrored: false }],
      pieces: [box("slab", [-1, -1, 0], [1, 1, 0.5])],
    });
    assert.equal(on[0]!.kind, "probe/filled");

    const off: IAutoMovieMark[] = AutoMovieHumanCaptureProbes.mark({
      person: "p",
      probes: [placed("in", INSIDE)],
      members: [{ family: makeTube(), mirrored: false }],
      pieces: [box("aside", [1, 1, 1], [1.1, 1.1, 1.1])],
    });
    assert.equal(off[0]!.kind, "probe/empty");
    assert.equal(off[0]!.flagged, false);
  });

  test("treats every probe as empty without a generated triangle", () => {
    const marks: IAutoMovieMark[] = AutoMovieHumanCaptureProbes.mark({
      person: "p",
      probes: [placed("in", INSIDE)],
      members: [{ family: makeTube(), mirrored: false }],
      pieces: [{ name: "bare", positions: [0, 0, 0], indices: [], diagnostics: [] }],
    });
    assert.equal(marks[0]!.kind, "probe/empty");
  });

  test("builds the hull over a mirrored family's twin", () => {
    const probes: AutoMovieHumanEmptyProbes.IPlaced[] = [
      placed("twin", TWIN),
      placed("median", MEDIAN),
    ];
    const lone: IAutoMovieMark[] = AutoMovieHumanCaptureProbes.mark({
      person: "p",
      probes,
      members: [{ family: makeTube(), mirrored: false }],
      pieces: [],
    });
    assert.deepEqual(states(lone), {
      "p/probe/twin": "probe/outside-hull",
      "p/probe/median": "probe/outside-hull",
    });
    const paired: IAutoMovieMark[] = AutoMovieHumanCaptureProbes.mark({
      person: "p",
      probes,
      members: [{ family: makeTube(), mirrored: true }],
      pieces: [],
    });
    assert.deepEqual(states(paired), {
      "p/probe/twin": "probe/empty",
      "p/probe/median": "probe/empty",
    });
  });
});
