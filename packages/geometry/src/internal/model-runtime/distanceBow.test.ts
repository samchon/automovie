import type { IAutoMovieModelPlaceJoint, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMechanismMove } from "./IMechanismMove";
import type { IStanding } from "./IStanding";
import { distanceBow } from "./distanceBow";
import { mechanismMoves } from "./mechanismMoves";

type Point = readonly [x: number, y: number];
type Travels = IMechanismMove.Travels;

const joint = (id: string, kind: "hinge" | "slider", [x, y]: Point): IAutoMovieModelPlaceJoint => ({
  id, kind, extent: null, axis: kind === "hinge" ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 },
  frame: { translation: { x, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
});
const at = ([x, y]: Point): IAutoMovieVector3 => ({ x, y, z: 0 });

/** Turn a point of the plane about another by an angle in degrees. */
const turned = ([x, y]: Point, [cx, cy]: Point, degrees: number): Point => {
  const angle: number = degrees * Math.PI / 180;
  const [cos, sin]: Point = [Math.cos(angle), Math.sin(angle)];
  return [cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos];
};

interface IMechanism {
  readonly name: string;
  readonly a: IStanding;
  readonly b: IStanding;
  readonly to: Travels;
  /** The distance by the formula of the mechanism. */
  readonly apart: (travels: Travels) => number;
}

const mechanism = (
  name: string, follower: IAutoMovieModelPlaceJoint, rides: boolean, to: Travels,
  [first, firstAt]: readonly ["crank" | "tip", Point], [second, secondAt]: readonly ["tip" | null, Point],
): IMechanism => {
  const leader: IAutoMovieModelPlaceJoint = joint("lead", "hinge", [0, 0]);
  const moves = mechanismMoves(
    leader, follower, new Map([["crank", "lead"], ["tip", "follow"]]), (id) => rides && id === "follow" ? "lead" : null,
  );
  const { x, y } = follower.frame.translation;
  const place = (part: "crank" | "tip" | null, point: Point, [lead, follow]: Travels): Point => {
    if (part === null) return point;
    if (part === "crank") return turned(point, [0, 0], lead);
    const own: Point = follower.kind === "hinge" ? turned(point, [x, y], follow) : [point[0] + follow, point[1]];
    return rides ? turned(own, [0, 0], lead) : own;
  };
  return {
    name, to,
    a: { move: moves(first), at: at(firstAt) },
    b: { move: moves(second), at: at(secondAt) },
    apart: (travels) => {
      const [p, q]: readonly [Point, Point] = [place(first, firstAt, travels), place(second, secondAt, travels)];
      return Math.hypot(p[0] - q[0], p[1] - q[1]);
    },
  };
};

const mechanisms: readonly IMechanism[] = [
  mechanism("two hinges", joint("follow", "hinge", [0.3, 0]), false, [40, -25], ["crank", [0.1, 0]], ["tip", [0.3, 0.25]]),
  mechanism("a hinge that rides another", joint("follow", "hinge", [0.3, 0]), true, [40, -25], ["tip", [0.3, 0.25]], [null, [0.2, 0.6]]),
  mechanism("a slide on a hinge", joint("follow", "slider", [0, 0]), true, [30, 0.1], ["tip", [0.2, 0.05]], [null, [0, 0.5]]),
  // The crank passes a fixed point at a distance of 1 mm after 30 degrees.
  mechanism("points that pass close to each other", joint("follow", "slider", [0, 0]), false, [60, 0],
    ["crank", [0.1, 0]], [null, [0.101 * Math.cos(Math.PI / 6), 0.101 * Math.sin(Math.PI / 6)]]),
];

const along = ([lead, follow]: Travels, share: number): Travels => [lead * share, follow * share];

test("the distance of two places leaves no quarter of a way by more than its bound", (): void => {
  for (const { name, a, b, to, apart } of mechanisms)
    for (const size of [1, 0.25, 1 / 64]) {
      const end: Travels = along(to, size);
      const bow: number = distanceBow(a, b, [0, 0], end);
      let most: number = 0;
      for (let quarter: number = 0; quarter < 4; ++quarter) {
        const [low, high]: readonly [number, number] = [apart(along(end, quarter / 4)), apart(along(end, (quarter + 1) / 4))];
        for (let i: number = 1; i < 256; ++i) {
          const share: number = i / 256;
          const middle: number = apart(along(end, (quarter + share) / 4));
          most = Math.max(most, Math.abs(middle - low - (high - low) * share));
        }
      }
      assert.ok(most <= bow + 1e-15, `${name}: ${most} exceeds ${bow} at a share of ${size}`);
    }
});

test("half of a short way has about a quarter of the bound", (): void => {
  for (const { name, a, b, to } of mechanisms.slice(0, 3)) {
    const [whole, half] = [1 / 64, 1 / 128].map((size) => distanceBow(a, b, [0, 0], along(to, size)));
    assert.ok(whole! > 0);
    assert.ok(half! / whole! > 0.24 && half! / whole! < 0.26, `${name}: ${half! / whole!}`);
  }
});

test("two places that the same joints move keep their distance", (): void => {
  const { a, to } = mechanisms[1]!;
  assert.equal(distanceBow(a, { move: a.move, at: at([0.7, -0.2]) }, [0, 0], to), 0);
});
