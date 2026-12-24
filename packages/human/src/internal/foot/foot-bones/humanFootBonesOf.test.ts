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
  const left: IHumanFootBones.ICentres = humanFootBonesOf(feet.left, 1, sex);

  test("puts the transverse tarsal joint on the line from the ankle to the ball, at one share of every foot", () => {
    const { ankle, ball, transverse } = left.bones;
    const t: number = (transverse[0] - ankle[0]) / (ball[0] - ankle[0]);
    assert.ok(t > 0 && t < 1, `${t}`);
    for (const axis of [0, 1, 2] as const)
      assert.ok(nclose(transverse[axis], ankle[axis] + t * (ball[axis] - ankle[axis]), 1e-9), `${transverse}`);

    // The unturned foot lies along +X with its ankle ahead of the heel by a share of the length.
    const share = ({ bones, frame }: IHumanFootBones.ICentres): number => bones.transverse[0] / frame.L + frame.ankleSite[0];
    const longer: IHumanFootBones.ICentres = humanFootBonesOf({ ...feet.left, length: 1.2 * feet.left.length }, 1, sex);
    assert.ok(nclose(share(longer), share(left), 1e-12));
  });

  test("keeps the malleoli on both sides of the ankle, at its height", () => {
    const { ankle, malleoli: { lateral, medial } } = left.bones;
    assert.equal(ankle[1], feet.left.ankle);
    assert.equal(lateral[1], ankle[1]);
    assert.equal(medial[1], ankle[1]);
    assert.ok(lateral[2] > ankle[2] && medial[2] < ankle[2]);
  });

  test("reflects every centre of an equal right foot across the median plane and keeps its frame and lines", () => {
    const right: IHumanFootBones.ICentres = humanFootBonesOf(feet.left, -1, sex);
    assert.deepEqual(right.bones.malleoli.lateral, mirror(left.bones.malleoli.lateral));
    assert.deepEqual(right.bones.malleoli.medial, mirror(left.bones.malleoli.medial));
    assert.deepEqual(right.bones.heads, left.bones.heads.map(mirror));
    assert.deepEqual(right.bones.ball, mirror(left.bones.ball));
    assert.deepEqual(right.bones.transverse, mirror(left.bones.transverse));
    assert.deepEqual(right.bones.toes, left.bones.toes.map((toe): AutoMovieVector3Tuple[] => toe.map(mirror)));
    assert.deepEqual(right.lines, left.lines);
    assert.equal(right.frame.L, left.frame.L);
  });
});

test("the toes of a short and of a long foot of one form lie at the same shares of its length", () => {
  const toesOf = (length: number): number[] =>
    humanFootBonesOf({ length, breadth: 0.4 * length, ankle: 0.27 * length }, 1, "female")
      .bones.toes.flat(2).map((place) => place / length);
  const [short, long]: number[][] = [120, 300].map(toesOf);
  short!.forEach((place, i): void => assert.ok(nclose(place, long![i]!, 1e-12)));
});

function mirror(p: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [p[0], p[1], -p[2]];
}
