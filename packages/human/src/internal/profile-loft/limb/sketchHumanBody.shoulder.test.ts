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
/** Millimetres to both sides of the joint over which the skin is read, over the head of the humerus. */
const HEAD: number = 20;

test.each(["averageWoman", "averageMan"] as const)("the shoulder of %s covers its joint behind", (name): void => {
  const { joints, body, sketches } = drawHumanTestBody(HUMAN_TEST_PEOPLE[name].params);
  const [out, up, ahead]: AutoMovieVector3Tuple = joints.leftUpperArm!;
  const rows: readonly (readonly AutoMovieVector3Tuple[])[] = sketches.arm!.rows;
  const told: string[] = [];
  for (const below of [0, 15, 30]) {
    const cut: (readonly [aside: number, behind: number])[] = rows.slice(1).flatMap((row, i) => row.flatMap((b, j) => {
      const a: AutoMovieVector3Tuple = rows[i]![j]!;
      const level: number = up - below;
      if (a[1] < level === b[1] < level) return [];
      const share: number = (level - a[1]) / (b[1] - a[1]);
      return [[a[0] + share * (b[0] - a[0]) - out, ahead - a[2] - share * (b[2] - a[2])] as const];
    }));
    // The farthest skin behind in each of four strips, so one strip in a hollow is told by itself.
    for (let strip: number = -HEAD; strip < HEAD; strip += HEAD / 2) {
      const behind: number = Math.max(...cut.filter(([aside]) => aside >= strip && aside <= strip + HEAD / 2).map(([, back]) => back));
      if (behind < BEHIND[body.sex]) told.push(`${below} below and ${strip} out of the joint: ${behind.toFixed(1)} behind it`);
    }
  }
  assert.deepEqual(told, []);
});
