import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanAcromionForward } from "../../arm/shoulder-datum/humanAcromionForward";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { sketchHumanSkin } from "../sketchHumanSkin";
import { tapeHumanShoulders } from "./tapeHumanShoulders";
import { topHumanSkin } from "./topHumanSkin";

/** An oval column with a level top, whose first points lie on the midline of the back. */
function column(half: number, depth: number, top: number, bottom: number): AutoMovieVector3Tuple[][] {
  const ring = (y: number, share: number): AutoMovieVector3Tuple[] => Array.from({ length: 720 }, (_, i) => {
    const turn: number = Math.PI * (i / 360 - 0.5);
    return [share * half * AutoMovieGeometryMath.cos(turn), y, share * depth * AutoMovieGeometryMath.sin(turn)];
  });
  return [ring(bottom, 1), ring(top, 1), ring(top, 0)];
}

test("two widths of the shoulders over the back are as far apart on the skin as they were stated", (): void => {
  const { params } = HUMAN_TEST_PEOPLE.largeMan;
  // The stated width lays the bones, so none of them is stated beside it.
  const { acrossBackShoulderWidth: _back, biacromialBreadth: _bones, ...anatomy } = params.body.anatomy;
  const read = (acrossBackShoulderWidth: number): number => {
    const person: IAutoMovieHumanParameters = { ...params, body: { ...params.body, anatomy: { ...anatomy, acrossBackShoulderWidth } } };
    const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(person);
    const { trunk, arm } = sketchHumanSkin(humanCanonicalJointsOf(person), body, humanHeadAnatomyResolve(person, body)).sketches;
    return tapeHumanShoulders(trunk!.rows, arm!.rows, [body.biacromialBreadth / 2, humanAcromionForward(body)], body.cervicaleHeight);
  };
  const [narrow, broad]: number[] = [430, 470].map(read);
  // The budget of the final skin for a length.
  assert.ok(Math.abs(broad! - narrow! - 40) <= 2, `${narrow} and ${broad}`);
});

test("the tape runs from the skin over both acromia round the back", (): void => {
  const [half, depth, side]: readonly [number, number, number] = [200, 60, 150];
  const trunk: AutoMovieVector3Tuple[][] = column(half, depth, 1400, 1200);
  assert.ok(Math.abs(topHumanSkin([trunk], [side, 3])! - 1400) < 1e-9);
  assert.equal(topHumanSkin([trunk], [250, 3]), null);
  // At the height of the top the tape goes back from each point to the hinder edge and follows it.
  const edge = (x: number): number => depth * Math.sqrt(1 - ((x / half) * (x / half)));
  let asked: number = 2 * edge(side);
  for (let x: number = -side; x < side; ++x) asked += AutoMovieGeometryMath.hypot(1, edge(x + 1) - edge(x));
  const read: number = tapeHumanShoulders(trunk, column(1, 1, 1000, 900), [side, 0], 1399.999);
  // The tape begins beside the last point of the sketch, at most one step of 1.8 mm from the edge.
  assert.ok(Math.abs(read - asked) < 2, `${read} is not ${asked}`);
});

test("each side of the back follows only its own shoulder under the tape", (): void => {
  const left = column(200, 60, 1400, 1200);
  const right = column(160, 60, 1400, 1200);
  const arm = column(1, 1, 1000, 900);
  const read = (trunk: typeof left, side: 1 | -1): number =>
    tapeHumanShoulders(trunk, arm, [150, 0], 1399.999, side);
  const narrow = read(right, 1);
  const broad = read(left, 1);
  assert.ok(Math.abs(narrow - broad) > 2);
  for (const [a, b] of [[left, right], [right, left]] as const) {
    const joined = a.map((row, i) => row.map((p, k) => k <= row.length / 2 ? p : b[i]![k]!));
    assert.ok(Math.abs(read(joined, 1) - read(a, 1)) < 1e-9);
    assert.ok(Math.abs(read(joined, -1) - read(b, 1)) < 1e-9);
  }
});
