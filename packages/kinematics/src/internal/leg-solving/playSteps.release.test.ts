import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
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
  V.add(V.scale(sample("hipMass").at.position, 4 / 7), V.scale(sample("topMass").at.position, 3 / 7));

test("a body that steps off a toe keeps it until it leaves and is borne by its feet all the way", (): void => {
  const read = playSupport({
    times: [LEAVES], end: 5,
    // Between the toe behind and the sole ahead the floor bears from 0.008 to 0.075 m across here.
    entry: { place: { ...TRIAL_ORIGIN, position: { x: 0.04, y: 0.95, z: 0.25 } } },
    statements: [rests("rightToe", LEAVES, -0.125, 0, true), rests("leftSole", 5, 0.125, 0.5, false), passes("stops", 5, 0.5, 0)],
  });
  const misses: string[] = [];
  const step: number = 0.005;
  for (let second: number = 2; second <= 5; second += 0.02) {
    const sample = read.at(second);
    if (second < LEAVES && V.distance(sample("rightToe").at.position, { x: -0.125, y: 0, z: 0 }) > 0.001)
      misses.push(`toe at ${second.toFixed(2)}: ${JSON.stringify(sample("rightToe").at.position)}`);
    if (V.distance(sample("leftSole").at.position, { x: 0.125, y: 0, z: 0.5 }) > 0.001)
      misses.push(`sole at ${second.toFixed(2)}: ${JSON.stringify(sample("leftSole").at.position)}`);
    if (second < 2 + step || second > 5 - step || Math.abs(second - LEAVES) < step) continue;
    // Where the floor bears a mass that speeds up: below it, moved back by its height for each g.
    const [past, now, next] = [-step, 0, step].map((aside) => centre(read.at(second + aside))) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
    const gain = V.scale(V.add(V.subtract(past, V.scale(now, 2)), next), 1 / (step * step));
    const up: number = gain.y + 9.80665;
    const [x, z] = [now.x - (now.y * gain.x) / up, now.z - (now.y * gain.z) / up];
    // The sole of the left foot is 0.1 m wide, and reaches from 0.125 m behind its middle to 0.2 m ahead.
    const [least, most] = [0.075, 0.175];
    // Behind the sole only the line from the toe bears.
    const share: number = Math.min(1, Math.max(0, z / 0.375));
    const inside: boolean = second < LEAVES
      ? up > 0 && z > -0.02 && z < 0.72 && x > -0.125 + share * (least + 0.125) - 0.02 - (z > 0.375 ? 0.3 : 0) && x < most + 0.02
      : up > 0 && z > 0.355 && z < 0.72 && x > least - 0.02 && x < most + 0.02;
    if (!inside) misses.push(`borne at ${second.toFixed(2)}: ${x.toFixed(3)}, ${z.toFixed(3)} with ${up.toFixed(2)} m/s2`);
  }
  const told: readonly string[] = [
    ...read.checked.violations.map(({ of, interval, worst, remains }) => JSON.stringify({ of, interval, worst, remains })),
    ...read.solves.filter(({ solved }) => solved.answers.some(({ outcome }) => outcome.type !== "met")).map(({ unit, solved }) => `${unit} ${solved.stopped} ${solved.rounds}`),
  ];
  assert.deepEqual([...misses, ...told], []);
});
