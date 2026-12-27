import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanFootBones } from "../IHumanFootBones";
import { humanFootBonesOf } from "./humanFootBonesOf";

describe.each(Object.entries(HUMAN_TEST_PEOPLE))("humanFootBonesOf of the %s", (_name, { params }) => {
  const { limbs: { feet }, measures: { sex } } = humanBodyLawPrepareSources(params);
  const left: IHumanFootBones.IBones = humanFootBonesOf(feet.left, 1, sex);

  test("puts the transverse tarsal joint on the line from the ankle to the ball, at one share of every foot", () => {
    const { ankle, ball, transverse } = left;
    const t: number = (transverse[0] - ankle[0]) / (ball[0] - ankle[0]);
    assert.ok(t > 0 && t < 1, `${t}`);
    for (const axis of [0, 1, 2] as const)
      assert.ok(nclose(transverse[axis], ankle[axis] + t * (ball[axis] - ankle[axis]), 1e-9), `${transverse}`);

    const longer: IHumanFootBones.IBones = humanFootBonesOf({ ...feet.left, length: 1.2 * feet.left.length }, 1, sex);
    assert.ok(nclose(longer.transverse[0], 1.2 * transverse[0], 1e-9));
  });

  test("stands the ankle at its height over the origin", () => {
    assert.deepEqual(left.ankle, [0, feet.left.ankle, 0]);
  });

  test("reflects every centre of an equal right foot across the median plane", () => {
    const right: IHumanFootBones.IBones = humanFootBonesOf(feet.left, -1, sex);
    assert.deepEqual(right.ball, mirror(left.ball));
    assert.deepEqual(right.transverse, mirror(left.transverse));
    assert.deepEqual(right.toes, left.toes.map((toe): AutoMovieVector3Tuple[] => toe.map(mirror)));
  });
});

test("the toes of a short and of a long foot of one form lie at the same shares of its length", () => {
  const toesOf = (length: number): number[] =>
    humanFootBonesOf({ length, breadth: 0.4 * length, ankle: 0.27 * length, ball: 0.74 * length }, 1, "female")
      .toes.flat(2).map((place) => place / length);
  const [short, long]: number[][] = [120, 300].map(toesOf);
  short!.forEach((place, i): void => assert.ok(nclose(place, long![i]!, 1e-12)));
});

function mirror(p: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [p[0], p[1], -p[2]];
}
