import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { HUMAN_TOE_FORMS } from "./HUMAN_TOE_FORMS";
import { sketchHumanFoot } from "./sketchHumanFoot";

/**
 * Derived: the points of a sketch lie up to 2.2 mm apart on a toe and 9 mm on the foot. Between two of them the skin sags by
 * the square of half that way over twice its radius, 0.1 mm on a tip of 8 mm and 0.2 on a sole of 50, so the lowest point
 * stands up to that over the lowest skin.
 */
const SEEN: number = 0.2;

/** Way in millimetres that a finger does not feel. */
const FELT: number = 0.5;

/** A missing projection gives no evidence that the endpoint is buried. */
function outsideFoot(
  points: readonly AutoMovieVector3Tuple[], height: number, sole: Pick<IHumanLimbTube, "placeOf" | "over">,
): string[] {
  return points.flatMap((point) => {
    if (point[1] >= height) return [];
    const place = sole.placeOf(point);
    const out = place === null ? null : sole.over(point, place);
    if (out !== null && out <= FELT) return [];
    return [`${out === null ? "unmeasured" : out.toFixed(1)} at ${point.map((one) => one.toFixed(0)).join(" ")}`];
  });
}

test("the lower leg needs a measured projection at every point below half ankle height", (): void => {
  let projected = 0;
  let measured = 0;
  const outside = outsideFoot([[0, 11, 0], [1, 9, 0], [2, 9, 0], [3, 9, 0], [4, 9, 0]], 10, {
    placeOf: ([x]) => { ++projected; return x === 1 ? null : x; },
    over: (_, x) => { ++measured; return x - 2.5; },
  });
  assert.deepEqual(outside, ["unmeasured at 1 9 0", "1.5 at 4 9 0"]);
  assert.deepEqual([projected, measured], [4, 3]);
});

test.each(["averageWoman", "averageMan", "smallWoman", "largeWoman", "largeMan", "heavyMan"] as const)(
  "the leg of %s lies inside the foot from half the height of the ankle down", (name): void => {
    const { joints, sketches, sole } = drawHumanTestBody(HUMAN_TEST_PEOPLE[name].params, undefined, "leg");
    const { rows, end } = sketches.leg!;
    assert.ok(end, "The lower leg must end at a measured point.");
    assert.deepEqual(outsideFoot([...rows.flat(), end], joints.leftFoot![1] / 2, sole), []);
  },
);

test.each(Object.keys(HUMAN_TEST_PEOPLE) as (keyof typeof HUMAN_TEST_PEOPLE)[])(
  "heel, ball and every toe of %s stand on the ground", (name): void => {
    const { params } = HUMAN_TEST_PEOPLE[name];
    const [joints, body] = [humanCanonicalJointsOf(params), humanBodyAnatomyResolve(params)];
    const { parts } = sketchHumanFoot(joints, body, { girdle: body.ankleCircumference / (2 * Math.PI) }, []);
    const lowest = (rows: readonly (readonly AutoMovieVector3Tuple[])[]): number => Math.min(...rows.flat().map(([, y]) => y));
    const { rows, places } = parts.foot!;
    const heights: Record<string, number> = {
      heel: lowest(rows.filter((_, i) => places![i]! < 0.4)),
      ball: lowest(rows.filter((_, i) => places![i]! > 0.6)),
      ...Object.fromEntries(Object.keys(HUMAN_TOE_FORMS).map((toe) => [toe, lowest(parts[toe]!.rows)])),
      // A toe leaves the skin of the foot behind its first joint.
      ...Object.fromEntries(Object.keys(HUMAN_TOE_FORMS).map((toe) =>
        [`${toe}Tip`, lowest(parts[toe]!.rows.filter((_, i) => parts[toe]!.places![i]! > 1.2))])),
    };
    const told: string = Object.entries(heights).map(([part, height]) => `${part} ${height.toFixed(2)}`).join(", ");
    assert.ok(Object.entries(heights).every(([part, height]) => part.endsWith("toe") ? height > -SEEN : Math.abs(height) < SEEN), told);
  },
);
