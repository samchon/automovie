import type { AutoMovieVector3Tuple, IAutoMovieHumanFootBones, IAutoMovieHumanFootFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanFootBonesOf } from "./humanFootBonesOf";

describe("humanFootBonesOf", () => {
  const dimensions: IAutoMovieHumanFootFrame.IDimensions = { length: 260, breadth: 100, ankle: 70 };
  const left: IAutoMovieHumanFootBones.ICentres = humanFootBonesOf(dimensions, 1);
  const right: IAutoMovieHumanFootBones.ICentres = humanFootBonesOf(dimensions, -1);

  test("stands the ankle centre on the vertical axis at the lateral malleolus height", () => {
    assert.deepEqual(left.bones.ankle, [0, 70, 0]);
    assert.deepEqual(right.bones.ankle, [0, 70, 0]);
  });

  test("gives five metatarsal heads and five toes, the hallux with one joint fewer", () => {
    assert.equal(left.bones.heads.length, 5);
    assert.deepEqual(
      left.bones.toes.map((toe: AutoMovieVector3Tuple[]): number => toe.length),
      [3, 4, 4, 4, 4],
    );
  });

  test("puts the lateral malleolus lateral of the medial one", () => {
    const lateral: AutoMovieVector3Tuple = left.bones.malleoli.lateral;
    const medial: AutoMovieVector3Tuple = left.bones.malleoli.medial;
    const out: number =
      (lateral[0] - medial[0]) * left.frame.lateral[0] + (lateral[2] - medial[2]) * left.frame.lateral[2];
    assert.ok(out > 0, `${out}`);
  });

  test("reflects every right centre across the median plane and keeps the unsided frame and lines", () => {
    const mirror: (p: AutoMovieVector3Tuple) => AutoMovieVector3Tuple = (
      p: AutoMovieVector3Tuple,
    ): AutoMovieVector3Tuple => [p[0], p[1], -p[2]];
    assert.deepEqual(right.bones.malleoli.lateral, mirror(left.bones.malleoli.lateral));
    assert.deepEqual(right.bones.malleoli.medial, mirror(left.bones.malleoli.medial));
    assert.deepEqual(right.bones.heads, left.bones.heads.map(mirror));
    assert.deepEqual(right.bones.ball, mirror(left.bones.ball));
    assert.deepEqual(
      right.bones.toes,
      left.bones.toes.map((toe: AutoMovieVector3Tuple[]): AutoMovieVector3Tuple[] => toe.map(mirror)),
    );
    assert.deepEqual(right.lines, left.lines);
    assert.equal(right.frame.L, left.frame.L);
  });
});
