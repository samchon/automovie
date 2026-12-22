import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieHumanFootBones, IAutoMovieHumanFootFrame } from "@automovie/interface";

import { humanFootBonesOf } from "./humanFootBonesOf";

describe("humanFootBonesOf", () => {
  const dimensions: IAutoMovieHumanFootFrame.IDimensions = { length: 260, breadth: 100, ankle: 70 };
  const left: IAutoMovieHumanFootBones.ICentres = humanFootBonesOf(dimensions, 1, "female");
  const right: IAutoMovieHumanFootBones.ICentres = humanFootBonesOf(dimensions, -1, "female");

  test("puts the transverse tarsal joint on the ankle-to-ball line at the calcaneus' front", () => {
    const { ankle, ball } = left.bones;
    // The unturned foot lies along +X and its ankle stands `ankleSite[0]` of the length ahead of the heel.
    for (const [sex, share] of [["female", 0.289], ["male", 0.302]] as const) {
      const { transverse } = humanFootBonesOf(dimensions, 1, sex).bones;
      const heel: number = -left.frame.ankleSite[0] * dimensions.length;
      assert.ok(Math.abs(transverse[0] - heel - share * dimensions.length) <= 1e-9, `${sex} ${transverse}`);
      const t: number = (transverse[0] - ankle[0]) / (ball[0] - ankle[0]);
      assert.ok(t > 0 && t < 1, `${sex} ${t}`);
      assert.ok(transverse.every((v: number, i: number): boolean =>
        Math.abs(v - ankle[i]! - t * (ball[i]! - ankle[i]!)) <= 1e-9), `${sex} ${transverse}`);
    }
  });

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
    assert.deepEqual(right.bones.transverse, mirror(left.bones.transverse));
    assert.deepEqual(
      right.bones.toes,
      left.bones.toes.map((toe: AutoMovieVector3Tuple[]): AutoMovieVector3Tuple[] => toe.map(mirror)),
    );
    assert.deepEqual(right.lines, left.lines);
    assert.equal(right.frame.L, left.frame.L);
  });
});
