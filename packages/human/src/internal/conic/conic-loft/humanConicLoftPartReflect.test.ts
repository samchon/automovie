import { nclose } from "@automovie/config";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieLoftRelief,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanConicSection } from "../../../generation/body/surface/AutoMovieHumanConicSection";
import { assertViewPartsEqual } from "../../test/geometry/assertViewPartsEqual";
import { humanConicLoftMirror } from "./humanConicLoftMirror";
import { humanConicLoftPart } from "./humanConicLoftPart";
import { humanConicLoftPartReflect } from "./humanConicLoftPartReflect";

/**
 * Synthetic tube on a tilted straight axis with asymmetric, station-varying
 * extreme coordinates, median shares and arc shoulders, one relief and both
 * caps optional. `limb(depth)` halves each quarter `depth` times, so depth 1
 * carries one split piece per quarter. With `mirrorV` the two `v` extremes
 * carry bitwise-opposite magnitudes, which the caps' taper sum needs to stay
 * reflection-covariant. No specimen constants.
 */
function makeTube(
  depth: 0 | 1,
  mirrorV: boolean,
  caps: boolean,
): IAutoMovieHumanConicLoft.IFamily {
  const knots: number[] = [0, 30, 75, 140, 210];
  const rows: number[][] = [];
  const anchors: number = 4 << depth;
  const vBase = (m: number, q: number): number =>
    25 * (1 + 0.08 * Math.cos(knots[m]! / 41 + q)) +
    0.2 * Math.sin(knots[m]! / 29);
  for (let anchor = 0; anchor < anchors; ++anchor) {
    if (depth === 0 || anchor % 2 === 0) {
      const q: number = depth === 0 ? anchor : anchor / 2;
      const uCoord: number = [40, 3, -38, -2][q]!;
      const vCoord: number = [4, 1, -3, -1][q]!;
      rows.push(
        knots.map(
          (_: number, m: number): number =>
            uCoord * (1 + 0.1 * Math.sin(knots[m]! / 53 + q)) +
            0.3 * Math.cos(knots[m]! / 37),
        ),
      );
      rows.push(
        knots.map((_: number, m: number): number =>
          q === 1
            ? vBase(m, q)
            : q === 3
              ? mirrorV
                ? -vBase(m, 1)
                : -27 * (1 + 0.08 * Math.cos(knots[m]! / 41 + q)) -
                  0.2 * Math.sin(knots[m]! / 29)
              : vCoord * (1 + 0.08 * Math.cos(knots[m]! / 41 + q)) +
                0.2 * Math.sin(knots[m]! / 29),
        ),
      );
    } else
      rows.push(
        knots.map(
          (_: number, m: number): number =>
            0.5 + 0.07 * Math.sin(knots[m]! / 47 + anchor),
        ),
      );
  }
  for (let arc = 0; arc < anchors; ++arc)
    rows.push(
      knots.map(
        (_: number, m: number): number =>
          0.42 + 0.05 * Math.sin(m + arc * 1.7) + 0.01 * arc,
      ),
    );
  return {
    name: "synthetic.split.tube",
    centres: [
      [12, -5, 3],
      [14, 20, 2],
    ],
    halves: [],
    up: [0.2, 1, 0.1],
    layout: AutoMovieHumanConicSection.limb(depth),
    knots,
    values: rows,
    reliefs: [
      {
        name: "bump",
        stations: { start: 40, end: 130 },
        phases: { start: 0.4, end: 2.1 },
        axis: [0.3, 0.8, -0.5],
        rows: 5,
        columns: 7,
        heights: Array.from(
          { length: 35 },
          (_: unknown, i: number): number => (i % 7) * 0.11,
        ),
        shift: Array.from(
          { length: 35 },
          (_: unknown, i: number): number => (i % 5) * 0.02,
        ),
        turn: [0.1, -0.2, 0.4],
      },
    ],
    ...(caps
      ? {
          tips: [
            { from: 0, tip: -12 },
            { from: 210, tip: 224 },
          ] as [IAutoMovieHumanConicLoft.ITip, IAutoMovieHumanConicLoft.ITip],
        }
      : {}),
  };
}

/** One constant-valued outline over two stations, for the pure-data rules. */
function flat(value: number): IAutoMovieViewPart.IOutline {
  return {
    knots: [
      { site: "s0", station: 0, value },
      { site: "s1", station: 10, value },
    ],
  };
}

function reflectedTwin(family: IAutoMovieHumanConicLoft.IFamily): {
  reflected: IAutoMovieViewPart;
  twin: IAutoMovieViewPart;
} {
  const positive: IAutoMovieViewPart = humanConicLoftPart(family, [
    ...family.knots,
  ]);
  return {
    reflected: humanConicLoftPartReflect(positive, family.name + ".mirror"),
    twin: humanConicLoftPart(
      humanConicLoftMirror(family, family.name + ".mirror"),
      [...family.knots],
    ),
  };
}

/** Tight tolerance for the transcendental rounding walls: a few ULP at mm scale. */
function close(x: number, y: number, at: string): void {
  assert.ok(nclose(x, y, 1e-12), at + ": " + x + " vs " + y);
}

describe("humanConicLoftPartReflect", () => {
  test("reproduces the twin's build bit for bit on an asymmetric tube without pieces or caps", () => {
    const { reflected, twin } = reflectedTwin(makeTube(0, false, false));
    assertViewPartsEqual(reflected, twin);
  });

  test("reproduces the twin's split pieces with the reversed quarter order and shifted shoulders", () => {
    const { reflected, twin } = reflectedTwin(makeTube(1, false, false));
    // Piece tangent angles resolve through atan2 on the twin and pi - theta
    // here; atan2's last bit does not commute, so knot values agree within a
    // few ULP rather than bit for bit. Structure — stations, sites, counts,
    // the reversed piece order — agrees exactly.
    assertViewPartsEqual(reflected, twin, close);
  });

  test("reproduces cap knots when the v extremes mirror in magnitude", () => {
    const { reflected, twin } = reflectedTwin(makeTube(1, true, true));
    assert.strictEqual(reflected.pole, "both");
    assertViewPartsEqual(reflected, twin, close);
  });

  test("mirrors phases re-sorted and reliefs column-reversed as pure data", () => {
    const frame = (station: number): IAutoMovieLoftSectionFrame => ({
      origin: [station, 1, 2],
      u: [1, 0, 0.5],
      v: [0.25, 1, -0.5],
    });
    const piece: IAutoMovieViewPart.ISplit = {
      u: flat(3),
      v: flat(5),
      angle: flat(0.7),
      shoulder: flat(0.4),
    };
    const part: IAutoMovieViewPart = {
      name: "x",
      axis: { at: frame },
      stations: [0, 10],
      front: { positive: flat(8), negative: flat(-7) },
      side: { positive: flat(6), negative: flat(-5) },
      fullness: {
        kind: "top",
        shoulders: [flat(0.41), flat(0.42), flat(0.43), flat(0.44)],
        touch: [flat(0.1), flat(0.2), flat(-0.1), flat(-0.2)],
        pieces: [[piece], [piece], [piece], [piece]],
      },
      order: 32,
      samples: 48,
      phases: [0.3, 1.2, 2.9, 4.0],
      reliefs: [
        {
          name: "r",
          stations: { start: 2, end: 9 },
          phases: { start: 0.5, end: 2.5 },
          axis: [0.2, -0.4, 0.9],
          rows: 2,
          columns: 3,
          heights: [1, 2, 3, 4, 5, 6],
          shift: [0.01, 0.02, 0.03, 0.04, 0.05, 0.06],
          turn: [0.1, 0.2, 0.3],
        },
      ],
    };
    const reflected: IAutoMovieViewPart = humanConicLoftPartReflect(
      part,
      "x.mirror",
    );
    const turn: number = 2 * Math.PI;
    const bits = (a: number, b: number, site: string): void =>
      assert.ok(Object.is(a, b), site + ": " + a + " vs " + b);
    const numbers = (
      a: readonly number[],
      b: readonly number[],
      site: string,
    ): void => {
      assert.strictEqual(a.length, b.length, site + ".length");
      a.forEach((x: number, i: number): void =>
        bits(x, b[i]!, site + "[" + i + "]"),
      );
    };
    numbers(
      reflected.phases!,
      [4.0, 2.9, 1.2, 0.3].map((phi: number): number => (turn - phi) % turn),
      "phases",
    );
    const relief: IAutoMovieLoftRelief = reflected.reliefs![0]!;
    assert.strictEqual(relief.name, "r.mirror");
    bits(relief.phases.start, turn - 2.5, "relief.phases.start");
    bits(relief.phases.end, turn - 0.5, "relief.phases.end");
    numbers(relief.axis, [0.2, -0.4, -0.9], "relief.axis");
    numbers(relief.heights, [3, 2, 1, 6, 5, 4], "relief.heights");
    numbers(
      relief.shift!,
      [0.03, 0.02, 0.01, 0.06, 0.05, 0.04],
      "relief.shift",
    );
    numbers(relief.turn!, [-0.1, -0.2, 0.3], "relief.turn");
    const mirrored: IAutoMovieLoftSectionFrame = reflected.axis.at(7);
    numbers(mirrored.origin, [7, 1, -2], "axis.origin");
    numbers(mirrored.u, [1, 0, -0.5], "axis.u");
    numbers(mirrored.v, [-0.25, -1, -0.5], "axis.v");
  });

  test("refuses a part without the quarter touch and pieces", () => {
    const bare: IAutoMovieViewPart = {
      name: "x",
      axis: {
        at: (station: number): IAutoMovieLoftSectionFrame => ({
          origin: [station, 0, 0],
          u: [1, 0, 0],
          v: [0, 1, 0],
        }),
      },
      stations: [0, 10],
      front: { positive: flat(8), negative: flat(-7) },
      side: { positive: flat(6), negative: flat(-5) },
      fullness: {
        kind: "top",
        shoulders: [flat(0.41), flat(0.42), flat(0.43), flat(0.44)],
      },
      order: 32,
      samples: 48,
    };
    assert.throws(() => humanConicLoftPartReflect(bare, "x.mirror"));
  });
});
