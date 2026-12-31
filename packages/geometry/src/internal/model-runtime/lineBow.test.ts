import type { IAutoMovieModelPlaceJoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILineStanding } from "./ILineStanding";
import { lineBow } from "./lineBow";
import { mechanismMoves } from "./mechanismMoves";

type Point = readonly [x: number, y: number];

const RADIUS: number = 0.1;

const hinge = (id: string, [x, y]: Point): IAutoMovieModelPlaceJoint => ({
  id, kind: "hinge", extent: null, axis: { x: 0, y: 0, z: 1 },
  frame: { translation: { x, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
});

/** A line that passes over bodies on their +Y side, from a point on a crank to a fixed one. */
interface ILine {
  readonly name: string;
  readonly pivot: Point;
  readonly crank: Point;
  readonly bodies: readonly Point[];
  readonly ball?: true;
  readonly end: Point;
  readonly degrees: number;
}

const stopsOf = ({ pivot, crank, bodies, ball, end }: ILine): readonly ILineStanding[] => {
  const moves = mechanismMoves(hinge("lead", pivot), hinge("follow", [9, 9]), new Map([["crank", "lead"]]), () => null);
  const stop = (part: "crank" | null, [x, y]: Point, round: ILineStanding["round"]): ILineStanding =>
    ({ move: moves(part), at: { x, y, z: 0 }, round });
  return [
    stop("crank", crank, undefined),
    ...bodies.map((body) => stop(null, body, {
      radius: RADIUS, axis: ball ? null : { x: 0, y: 0, z: 1 }, side: { x: 0, y: 1, z: 0 },
    })),
    stop(null, end, undefined),
  ];
};

/**
 * Length of the tight line, where all bodies stand on one level.
 *
 * Between two bodies the line runs level along their tops. At each end it leaves a body by a
 * tangent, whose foot lies `acos(r / d)` from the direction of the held point.
 */
const tight = ({ pivot, crank, bodies, end }: ILine, degrees: number): number => {
  const angle: number = degrees * Math.PI / 180;
  const [x, y]: Point = [crank[0] - pivot[0], crank[1] - pivot[1]];
  const start: Point = [
    pivot[0] + x * Math.cos(angle) - y * Math.sin(angle),
    pivot[1] + x * Math.sin(angle) + y * Math.cos(angle),
  ];
  const [first, last]: readonly [Point, Point] = [bodies[0]!, bodies.at(-1)!];
  let [turned, straight]: [number, number] = [0, last[0] - first[0]];
  for (const [point, body] of [[start, first], [end, last]] as const) {
    const away: number = Math.hypot(point[0] - body[0], point[1] - body[1]);
    turned += Math.acos((point[1] - body[1]) / away) - Math.acos(RADIUS / away);
    straight += Math.sqrt(away ** 2 - RADIUS ** 2);
  }
  assert.ok(turned > 0, "The line has to lie on its bodies for this formula.");
  return straight + RADIUS * turned;
};

test("a tight line over round bodies leaves no quarter of a way by more than its bound", (): void => {
  const lines: readonly ILine[] = [
    { name: "a cylinder", pivot: [-0.4, -0.3], crank: [-0.4, -0.1], bodies: [[0, 0]], end: [0.4, -0.2], degrees: 20 },
    { name: "two cylinders", pivot: [-0.5, -0.3], crank: [-0.5, -0.1], bodies: [[-0.2, 0], [0.2, 0]], end: [0.5, -0.2], degrees: -20 },
    { name: "a ball", pivot: [-0.4, -0.15], crank: [-0.4, 0.05], bodies: [[0, 0]], ball: true, end: [0.4, 0.05], degrees: 5 },
  ];
  for (const line of lines)
    for (const degrees of [line.degrees, line.degrees / 4, line.degrees / 64]) {
      const bow: number | null = lineBow(stopsOf(line), [0, 0], [degrees, 0]);
      assert.ok(bow !== null, `${line.name} keeps its side over ${degrees} degrees`);
      let most: number = 0;
      for (let quarter: number = 0; quarter < 4; ++quarter) {
        const at = (share: number): number => tight(line, degrees * (quarter + share) / 4);
        const [low, high]: readonly [number, number] = [at(0), at(1)];
        for (let i: number = 1; i < 256; ++i)
          most = Math.max(most, Math.abs(at(i / 256) - low - (high - low) * i / 256));
      }
      assert.ok(most <= bow + 1e-15, `${line.name}: ${most} exceeds ${bow} over ${degrees} degrees`);
    }
});

test("a line that comes round to the other side of its body has no bound", (): void => {
  // The point starts 14 degrees below level on the left and passes below the body after 76 degrees.
  const line: ILine = {
    name: "round the body", pivot: [0, 0], crank: [-0.4, -0.1], bodies: [[0, 0]], end: [0.4, -0.2], degrees: 100,
  };
  assert.equal(lineBow(stopsOf(line), [0, 0], [100, 0]), null);
  assert.notEqual(lineBow(stopsOf(line), [0, 0], [50, 0]), null);
});

test("a line whose stops all stand still has no bow", (): void => {
  const line: ILine = { name: "at rest", pivot: [0, 0], crank: [-0.4, -0.1], bodies: [[0, 0]], end: [0.4, -0.2], degrees: 0 };
  const [, body, end] = stopsOf(line);
  assert.equal(lineBow([{ ...end!, at: { x: -0.4, y: -0.1, z: 0 } }, body!, end!], [0, 0], [90, 0]), 0);
});
