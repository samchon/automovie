import type {
  IAutoMovieConstructionLoft,
  IAutoMovieConstructionOutline,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { evaluateLoftBoundaryEnd } from "./evaluateLoftBoundaryEnd";
import { prepareLoftAxes } from "./prepareLoftAxes";

const H: number = 0.1;
const FOOT: number = 0.05;
/** Metres by which each side moves out for each metre of height. */
const TAPER: number = 0.3;
const TOP: number = FOOT + TAPER * H;

const outline = (half: number): IAutoMovieConstructionLoft.IKnot[] =>
  ([[half, -0.04], [half, 0.04], [-half, 0.04], [-half, -0.04]] as const)
    .map(([x, y]) => ({ point: [x, y], corner: true }));

/** A tapered bar whose middle lies at x = 0.02 sqrt(y / H), so it leans by 0.1 at the top. */
const bar: IAutoMovieConstructionLoft = {
  type: "loft",
  name: "bar",
  axis: {
    type: "level",
    origin: {
      x: {
        knots: [{ site: "foot", station: 0, value: 0 }, { site: "head", station: H, value: 0.02 }],
        parameter: { type: "root", pole: 0, end: "bottom" },
      },
      z: { knots: [{ site: "foot", station: 0, value: 0 }, { site: "head", station: H, value: 0 }] },
    },
  },
  loops: [{ name: "outer", sections: [
    { station: 0, outline: outline(FOOT) }, { station: H, outline: outline(TOP) },
  ] }],
};

const LEAN: number = 0.02 / (2 * H);

function near(value: IAutoMovieVector3, wanted: IAutoMovieVector3): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(value[axis] - wanted[axis]) <= 1e-9, `${axis}: ${value[axis]} instead of ${wanted[axis]}`);
}

/** Where the middles of both sides stand at the top, how they rise and where they face. */
const sides = ([1, -1] as const).map((side) => {
  const rise: number = LEAN + side * TAPER;
  const size: number = Math.hypot(1, rise);
  return {
    knots: side === 1 ? [0, 1] as const : [2, 3] as const,
    point: { x: 0.02 + side * TOP, y: H, z: 0 },
    derivative: { x: rise, y: 1, z: 0 },
    normal: { x: side / size, y: -side * rise / size, z: 0 },
  };
});

test("the slope of a side is that of its curved axis and of its taper together", (): void => {
  const read = evaluateLoftBoundaryEnd(bar, "outer", "last", {
    translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
  });
  assert.ok(read.ok && read.value.sample);
  const { marks, sample, outwardAxis } = read.value;
  near(outwardAxis, { x: 0, y: 1, z: 0 });
  for (const { knots: [from, to], point, derivative, normal } of sides) {
    const own = sample((marks[from]!.phase + marks[to]!.phase) / 2);
    assert.equal(own.degenerateTangent, false);
    near(own.point, point);
    near(own.stationDerivative, derivative);
    near(own.outwardNormal, normal);
  }
});

test("at the pole of its outlines a wall runs along the way of its axis, whatever its taper", (): void => {
  // Both coordinates follow one root of the station, so the axis is a straight way of slope 3:4.
  // The wall widens by a finite rate for each station, which adds nothing at an infinite speed.
  const ring = (r: number): IAutoMovieConstructionLoft.IKnot[] =>
    ([[r, 0], [0, r], [-r, 0], [0, -r]] as const).map(([x, y]) => ({ point: [x, y] }));
  for (const [end, pole, low, high] of [["first", 0, 0, 1], ["last", H, -1, 0]] as const) {
    const led = (length: number): IAutoMovieConstructionOutline => ({
      knots: [{ site: "foot", station: 0, value: low * length }, { site: "head", station: H, value: high * length }],
      parameter: { type: "root", pole, end: end === "first" ? "bottom" : "top" },
    });
    const flat = { knots: [{ site: "foot", station: 0, value: 0 }, { site: "head", station: H, value: 0 }] };
    const read = evaluateLoftBoundaryEnd({
      type: "loft",
      name: "tilted",
      axis: {
        type: "parallel",
        origin: { x: led(0.03), y: led(0.04), z: flat },
        u: { x: 1, y: 0, z: 0 },
        v: { x: 0, y: 0, z: -1 },
      },
      loops: [{ name: "outer", sections: [
        { station: 0, outline: ring(FOOT) }, { station: H, outline: ring(TOP) },
      ] }],
    }, "outer", end, {
      translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
    });
    assert.ok(read.ok && read.value.sample);
    const { marks, sample, outwardAxis, bendable } = read.value;
    assert.equal(bendable, false);
    near(outwardAxis, { x: 0, y: end === "last" ? 1 : -1, z: 0 });
    // At each knot the ring runs along x or z, and the normal is square to it and to (3, 4, 0).
    for (const [i, normal] of [
      { x: 0.8, y: -0.6, z: 0 }, { x: 0, y: 0, z: -1 }, { x: -0.8, y: 0.6, z: 0 }, { x: 0, y: 0, z: 1 },
    ].entries()) {
      const own = sample(marks[i]!.phase);
      assert.equal(own.degenerateTangent, false);
      near(own.stationDerivative, { x: 0.75, y: 1, z: 0 });
      near(own.outwardNormal, normal);
    }
  }
});

test("both ends of an axis that turns by 113 degrees face away along its own tangent", (): void => {
  // The natural cubic through (0, 0), (0, h) and (h, h) starts along (-1/4, 5/4) and ends
  // along (5/4, -1/4), by the closed solution for three knots at equal steps.
  const h: number = 0.2;
  const ring: IAutoMovieConstructionLoft.IKnot[] =
    ([[0.01, 0], [0, 0.01], [-0.01, 0], [0, -0.01]] as const).map(([x, y]) => ({ point: [x, y] }));
  const elbow: IAutoMovieConstructionLoft = {
    type: "loft",
    name: "elbow",
    axis: {
      type: "curved", u: { x: 0, y: 0, z: 1 }, step: 0.001,
      knots: [
        { station: 0, point: { x: 0, y: 0, z: 0 } },
        { station: h, point: { x: 0, y: h, z: 0 } },
        { station: 2 * h, point: { x: h, y: h, z: 0 } },
      ],
    },
    loops: [{ name: "outer", sections: [{ station: 0, outline: ring }, { station: 2 * h, outline: ring }] }],
  };
  const size: number = Math.hypot(5, 1);
  for (const [end, away, middle] of [
    ["first", { x: 1 / size, y: -5 / size, z: 0 }, { x: 0, y: 0, z: 0 }],
    ["last", { x: 5 / size, y: -1 / size, z: 0 }, { x: h, y: h, z: 0 }],
  ] as const) {
    const read = evaluateLoftBoundaryEnd(elbow, "outer", end, {
      translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
    });
    assert.ok(read.ok);
    near(read.value.outwardAxis, away);
    near(read.value.plane.origin, middle);
  }
});

test("a reflected part of another size keeps its slopes and moves its places", (): void => {
  const axisOf = prepareLoftAxes();
  for (const scale of [2, 0.5]) {
    // A quarter turn about Z takes (x, y, z) to (-y, x, z).
    const read = evaluateLoftBoundaryEnd(bar, "outer", "last", {
      translation: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      scale: { x: 1, y: 1, z: 1 },
    }, axisOf, { mirror: [-1, 1, 1], scale });
    assert.ok(read.ok && read.value.sample);
    const { marks, sample, outwardAxis, station, axialSpan } = read.value;
    // Stations and strips are metres of the drawing as it is stated.
    assert.deepEqual([station, axialSpan], [H, H]);
    const turned = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({ x: -y, y: -x, z });
    near(outwardAxis, { x: -1, y: 0, z: 0 });
    for (const { knots: [from, to], point, derivative, normal } of sides) {
      const own = sample((marks[from]!.phase + marks[to]!.phase) / 2);
      const { x, y, z } = turned(point);
      near(own.point, { x: 1 + scale * x, y: 2 + scale * y, z: 3 + scale * z });
      near(own.stationDerivative, turned(derivative));
      near(own.outwardNormal, turned(normal));
    }
  }
});
