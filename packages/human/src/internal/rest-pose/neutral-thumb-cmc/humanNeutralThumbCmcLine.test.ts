import type { AutoMovieQuaternionTuple, AutoMovieVector3Tuple, IAutoMovieHumanChainRings, IAutoMovieHumanJointCentres, IAutoMovieHumanNeutralBody } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanNeutralTurnBody } from "../neutral-turn/humanNeutralTurnBody";
import { humanNeutralThumbCmcLine } from "./humanNeutralThumbCmcLine";

const TOLERANCE: number = 1e-12;
const IDENTITY: AutoMovieQuaternionTuple = [0, 0, 0, 1];

describe("humanNeutralThumbCmcLine", () => {
  // The hand at the origin, its index metacarpal down -y, the thumb's joint 30 mm to +z pointing +z.
  const body: IAutoMovieHumanNeutralBody = humanNeutralTurnBody([
    joint("leftHand", [0, 0, 0], [0, -100, 0]),
    joint("leftIndexProximal", [0, -100, 0], [0, -140, 0]),
    joint("leftThumbMetacarpal", [0, 0, 30], [0, 0, 60]),
  ]);

  test("lays the thumb along the index line, carried by the hand's turn, without the thumb's or palm's skin", () => {
    const s: number = Math.SQRT1_2;
    // A quarter turn about +z carries -y to +x.
    near(humanNeutralThumbCmcLine(body, [], "left", [0, 0, s, s]), [1, 0, 0]);
    near(humanNeutralThumbCmcLine(body, [palm()], "left", IDENTITY), [0, -1, 0]);
  });

  test("takes the nearest share to the index line at which the thumb's skin stays out of the palm", () => {
    // The palm is the 80 mm square column from y = 0 to -100; the thumb's skin past its root lies
    // 30 to 60 mm along it. Turned onto unit(s index + (1 - s) bind), its nearest point stands
    // 30 + 30 (1 - s) / |(s, 1 - s)| from the palm's axis, clear of the 40 mm half width for
    // s <= sqrt(8) / (sqrt(8) + 1) = 0.7388: the scan's 0.02 steps first clear at 0.72.
    const along: AutoMovieVector3Tuple = humanNeutralThumbCmcLine(body, [thumb(), palm()], "left", IDENTITY);
    const n: number = Math.hypot(0.72, 0.28);
    near(along, [0, -0.72 / n, 0.28 / n]);
  });

  test("keeps the index line when the turned thumb already clears the palm", () => {
    near(humanNeutralThumbCmcLine(body, [thumb(), palm(20)], "left", IDENTITY), [0, -1, 0]);
  });
});

function joint(bone: string, position: AutoMovieVector3Tuple, toward: AutoMovieVector3Tuple): IAutoMovieHumanJointCentres.IJoint {
  return { bone, parent: null, position, toward, tip: null, radius: 8 };
}

/** The thumb's skin as one point per ring on its bind axis, its root at the joint. */
function thumb(): IAutoMovieHumanChainRings {
  return { chain: "thumb.left", phases: 1, stations: [0, 1, 2, 3], points: [0, 0, 30, 0, 0, 60, 0, 0, 75, 0, 0, 90] };
}

/** The palm as a square column of half width w down -y. */
function palm(w: number = 40): IAutoMovieHumanChainRings {
  const points: number[] = [];
  for (const y of [0, -25, -50, -75, -100]) points.push(w, y, w, -w, y, w, -w, y, -w, w, y, -w);
  return { chain: "hand.left.1", phases: 4, stations: [0, 1, 2, 3, 4], points };
}

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - (expected[k] ?? NaN)) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
