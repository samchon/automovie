import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";

/**
 * How far behind the joint of a shoulder its skin lies. ESTIMATE: half the head of the humerus, 21 mm on a woman and 24 on a man, 9 of tendon,
 * 12 to 17 of the deltoid and 6 to 8 of fat. The least of each stands here.
 */
const BEHIND = { female: 48, male: 51 } as const;
/** Millimetres out from the joint at which the skin is read, over the head of the humerus. */
const HEAD: readonly number[] = [-20, -10, 0, 10, 20];

type Cut = readonly [aside: number, behind: number];

test.each(["averageWoman", "averageMan"] as const)("the shoulder of %s covers its joint behind", (name): void => {
  const { joints, body, sketches } = drawHumanTestBody(HUMAN_TEST_PEOPLE[name].params, undefined, "arm");
  const [out, up, ahead]: AutoMovieVector3Tuple = joints.leftUpperArm!;
  const rows: readonly (readonly AutoMovieVector3Tuple[])[] = sketches.arm!.rows;
  const told: string[] = [];
  for (const below of [0, 15, 30]) {
    const level: number = up - below;
    const cuts: readonly (readonly Cut[])[] = rows.slice(1).flatMap((row, i) => row.flatMap((point, j) => {
      const next: number = (j + 1) % row.length;
      const [a, b, c]: AutoMovieVector3Tuple[] = [rows[i]![j]!, rows[i]![next]!, row[next]!];
      return [[a!, b!, c!], [a!, c!, point]].map((corners) => cutAt(corners, level).map(([x, z]): Cut => [x - out, ahead - z]));
    }));
    for (const aside of HEAD) {
      const depths: number[] = cuts.flatMap(([from, to]) => {
        if (from === undefined || to === undefined || from[0] < aside === to[0] < aside) return [];
        return [from[1] + (to[1] - from[1]) * (aside - from[0]) / (to[0] - from[0])];
      });
      const behind: number = Math.max(...depths);
      if (behind < BEHIND[body.sex]) told.push(`${below} below and ${aside} out of the joint: ${behind.toFixed(1)} behind it`);
    }
  }
  assert.deepEqual(told, []);
});

/** Both points of the outline of a triangle at a level, left and forward, or none. */
function cutAt(corners: readonly AutoMovieVector3Tuple[], level: number): (readonly [left: number, forward: number])[] {
  return corners.flatMap((a, i) => {
    const b: AutoMovieVector3Tuple = corners[(i + 1) % corners.length]!;
    if (a[1] < level === b[1] < level) return [];
    const share: number = (level - a[1]) / (b[1] - a[1]);
    return [[a[0] + share * (b[0] - a[0]), a[2] + share * (b[2] - a[2])] as const];
  });
}
