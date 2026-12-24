import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieHumanPreparedSkinJaw } from "@automovie/interface";

import { AutoMovieHumanJawPose } from "../../skeleton/pose/AutoMovieHumanJawPose";
import type { IAutoMovieHumanJawArticulation } from "../../typings/IAutoMovieHumanJawArticulation";

describe("AutoMovieHumanJawPose", (): void => {
  const jaw: IAutoMovieHumanPreparedSkinJaw = {
    type: "chord",
    reach: 80,
    protrusion: 8,
    lateral: 12,
  };

  test("converts an opening to flexion and back", (): void => {
    for (const opening of [0, 5, 20, 37.5, 52.9]) {
      const flexion: number = AutoMovieHumanJawPose.read(
        { jaw },
        { opening },
      ).flexion;
      const back: number = AutoMovieHumanJawPose.opening({ jaw }, flexion);
      assert.ok(Math.abs(back - opening) < 1e-9, `${opening} -> ${back}`);
    }
    // A chord of a quarter turn spans reach times the square root of two.
    const quarter: number = AutoMovieHumanJawPose.read(
      { jaw },
      { opening: jaw.reach * Math.SQRT2 },
    ).flexion;
    assert.ok(Math.abs(quarter - 90) < 1e-9, `${quarter}`);
  });

  test("weighs the channels by the incisal shifts at weight 1", (): void => {
    const left: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.read(
      { jaw },
      { protrusion: 4, lateralExcursion: 6 },
    );
    // Each weight needs at most one division and a clamp on the unit interval.
    assert.ok(Math.abs(left.jawForward - 0.5) <= Number.EPSILON);
    assert.ok(Math.abs(left.jawLeft - 0.5) <= Number.EPSILON);
    assert.ok(Math.abs(left.jawRight) <= Number.EPSILON);
    const right: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.read(
      { jaw },
      { lateralExcursion: -24 },
    );
    assert.ok(Math.abs(right.flexion) <= Number.EPSILON);
    assert.ok(Math.abs(right.jawForward) <= Number.EPSILON);
    assert.ok(Math.abs(right.jawLeft) <= Number.EPSILON);
    assert.ok(Math.abs(right.jawRight - 1) <= Number.EPSILON);
    assert.equal(left.diagnostics, undefined);
    assert.equal(right.diagnostics?.length, 1);
    assert.match(right.diagnostics![0]!.detail, /24\.0 mm.*12\.0 mm/u);
  });

  test("takes the nearest place for motions that end short and names each", (): void => {
    const far: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.read(
      { jaw }, { opening: -3, protrusion: 9, lateralExcursion: NaN },
    );
    assert.deepEqual([far.flexion, far.jawForward, far.jawLeft, far.jawRight], [0, 1, 0, 0]);
    assert.equal(far.diagnostics?.length, 3);
    // Without a measured upper edge the distance counts from the place at rest.
    const { diagnostics, ...ruled }: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.readSeparation({ jaw }, 20);
    assert.deepEqual(ruled, AutoMovieHumanJawPose.read({ jaw }, { opening: 20 }));
    assert.equal(diagnostics?.length, 1);
  });
});
