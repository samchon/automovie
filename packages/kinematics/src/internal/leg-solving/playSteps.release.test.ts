import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieStagingGoal, IAutoMovieStagingRelation, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { playSupport } from "../test/support/playSupport";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { meetAt } from "../test/trial/meetAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";

const when = playSupport.when;
const OPEN = { type: "open" } as const;

/** Second at which the toe behind is let go. */
const LEAVES: number = 3.2;

/** A part of a foot rests on the floor at a place. A toe lets the foot above it roll. */
const rests = (id: string, to: number, x: number, z: number, rolls: boolean): IAutoMovieStagingRelation =>
  meetAt(id, spanOf(when(2), when(to)), offsetFrom(onBody("floor", "face"), { x, y: 0, z }), onBody("pair", id), rolls ? { hold: { turnX: OPEN } } : {});

/** The mass passes a place along Z with a speed. */
const passes = (id: string, second: number, z: number, speed: number): IAutoMovieStagingGoal => ({
  type: "goal", id, when: { type: "moment", at: when(second) },
  aim: {
    type: "frame", in: TRIAL_WORLD, frame: { type: "mass", bodies: ["pair"] },
    hold: { x: OPEN, y: OPEN, z: { type: "held", value: z }, turnX: OPEN, turnY: OPEN, turnZ: OPEN },
    velocity: { linear: { x: 0, y: 0, z: speed } }, speedTolerance: 0.05,
  },
});

/** The mass of `supportRig`: 40 kg at the pelvis and 30 kg above it. */
const centre = (sample: playSupport.ISample): IAutoMovieVector3 =>
  AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.scale(sample("hipMass").at.position, 4 / 7), AutoMovieGeometryVector3.scale(sample("topMass").at.position, 3 / 7));

/** Counterclockwise outlines in the floor's X,Z plane, in metres. The near inner corner
 * of the sole lies inside the triangle between the toe and the two outer edges. */
const SOLE = [[0.075, 0.375], [0.175, 0.375], [0.175, 0.7], [0.075, 0.7]] as const;
const BOTH = [[-0.125, 0], SOLE[1], SOLE[2], SOLE[3]] as const;

/** Distance to the bearing polygon, including the round neighbourhoods of its vertices. */
function outside(x: number, z: number, toe: boolean): number {
  const polygon = toe ? BOTH : SOLE;
  let inside: boolean = true;
  let distance: number = Infinity;
  for (const [i, [a, b]] of polygon.entries()) {
    const [c, d] = polygon[(i + 1) % polygon.length]!;
    const [dx, dz] = [c - a, d - b];
    if (dx * (z - b) < dz * (x - a)) inside = false;
    const share = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
    const across = x - a - share * dx;
    const along = z - b - share * dz;
    distance = Math.min(distance, Math.sqrt(across * across + along * along));
  }
  return inside ? 0 : distance;
}

test("a body that steps off a toe keeps it until it leaves and is borne by its feet all the way", (): void => {
  const read = playSupport({
    times: [LEAVES], end: 5,
    // Between the toe behind and the sole ahead the floor bears from 0.008 to 0.075 m across here.
    entry: { place: { ...TRIAL_ORIGIN, position: { x: 0.04, y: 0.95, z: 0.25 } } },
    statements: [rests("rightToe", LEAVES, -0.125, 0, true), rests("leftSole", 5, 0.125, 0.5, false), passes("stops", 5, 0.5, 0)],
  });
  const misses: string[] = [];
  const step: number = 0.005;
  const times = new Set<number>();
  for (const divisions of [150, 200])
    for (let i = 0; i <= divisions; ++i) times.add(2 + (3 * i) / divisions);
  for (const second of times) {
    const sample = read.at(second);
    if (second < LEAVES && AutoMovieGeometryVector3.distance(sample("rightToe").at.position, { x: -0.125, y: 0, z: 0 }) > 0.001)
      misses.push(`toe at ${second.toFixed(2)}: ${JSON.stringify(sample("rightToe").at.position)}`);
    if (AutoMovieGeometryVector3.distance(sample("leftSole").at.position, { x: 0.125, y: 0, z: 0.5 }) > 0.001)
      misses.push(`sole at ${second.toFixed(2)}: ${JSON.stringify(sample("leftSole").at.position)}`);
    if (second < 2 + step || second > 5 - step || Math.abs(second - LEAVES) < step) continue;
    // Where the floor bears a mass that speeds up: below it, moved back by its height for each g.
    const [past, now, next] = [centre(read.at(second - step)), centre(sample), centre(read.at(second + step))];
    const gain = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.subtract(past, AutoMovieGeometryVector3.scale(now, 2)), next), 1 / (step * step));
    const up: number = gain.y + 9.80665;
    const [x, z] = [now.x - (now.y * gain.x) / up, now.z - (now.y * gain.z) / up];
    // The sole of the left foot is 0.1 m wide, and reaches from 0.125 m behind its middle to 0.2 m ahead.
    const [least, most] = [0.075, 0.175];
    // Behind the sole only the line from the toe bears.
    const share: number = Math.min(1, Math.max(0, z / 0.375));
    const inside: boolean = second < LEAVES
      ? up > 0 && z > -0.02 && z < 0.72 && x > -0.125 + share * (least + 0.125) - 0.02 - (z > 0.375 ? 0.3 : 0) && x < most + 0.02
      : up > 0 && z > 0.355 && z < 0.72 && x > least - 0.02 && x < most + 0.02;
    if (!inside || outside(x, z, second < LEAVES) > 0.02)
      misses.push(`borne at ${second.toFixed(2)}: ${x.toFixed(3)}, ${z.toFixed(3)} with ${up.toFixed(2)} m/s2`);
  }
  for (const side of ["left", "right"] as const) {
    const sample = read.at(LEAVES, side);
    const direction: number = side === "left" ? -1 : 1;
    const now = centre(sample);
    const at = (i: number) => centre(read.at(LEAVES + direction * step * i));
    // Second-order one-sided differences do not mix acceleration across the release.
    const gain = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.scale(now, 2), AutoMovieGeometryVector3.scale(at(2), 4)),
      AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.scale(at(1), 5), at(3))), 1 / (step * step));
    const up = gain.y + 9.80665;
    const gap = outside(now.x - now.y * gain.x / up, now.z - now.y * gain.z / up, side === "left");
    if (!(up > 0 && gap <= 0.02)) misses.push(`support ${side} of release: ${gap} m with ${up} m/s2`);
    if (AutoMovieGeometryVector3.distance(sample("rightToe").at.position, { x: -0.125, y: 0, z: 0 }) > 0.001)
      misses.push(`toe ${side} of release`);
  }
  const told: readonly string[] = [
    ...read.failed,
    ...read.findings.map(({ reason }) => reason),
    ...read.checked.violations.map(({ of, interval, worst, remains }) => JSON.stringify({ of, interval, worst, remains })),
    ...read.solves.filter(({ solved }) => solved.answers.some(({ outcome }) => outcome.type !== "met")).map(({ unit, solved }) => `${unit} ${solved.stopped} ${solved.rounds}`),
  ];
  assert.deepEqual([...misses, ...told], []);
});
