import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieHumanFootBones, IAutoMovieHumanFootFrame } from "@automovie/interface";

import { humanFootBonesOf } from "./humanFootBonesOf";

describe("humanFootBonesOf", () => {
  const dimensions: IAutoMovieHumanFootFrame.IDimensions = { length: 260, breadth: 100, ankle: 70 };
  const left: IAutoMovieHumanFootBones.ICentres = humanFootBonesOf(dimensions, 1);
  const right: IAutoMovieHumanFootBones.ICentres = humanFootBonesOf(dimensions, -1);



  test("puts the lateral malleolus lateral of the medial one", () => {
    const lateral: AutoMovieVector3Tuple = left.bones.malleoli.lateral;
    const medial: AutoMovieVector3Tuple = left.bones.malleoli.medial;
    const out: number =
      (lateral[0] - medial[0]) * left.frame.lateral[0] + (lateral[2] - medial[2]) * left.frame.lateral[2];
    assert.ok(out > 0, `${out}`);
  });

  test("keeps the malleoli on both sides of the ankle, at its height", () => {
    const { ankle, malleoli } = left.bones;
    assert.equal(malleoli.lateral[1], ankle[1]);
    assert.equal(malleoli.medial[1], ankle[1]);
    assert.ok(malleoli.lateral[2] > ankle[2] && malleoli.medial[2] < ankle[2]);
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
