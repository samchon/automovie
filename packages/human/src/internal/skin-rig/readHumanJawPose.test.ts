import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieHumanPreparedSkinJaw } from "@automovie/interface";

import { AutoMovieHumanJawPose } from "../../skeleton/pose/AutoMovieHumanJawPose";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import type { IAutoMovieHumanJawArticulation } from "../../typings/IAutoMovieHumanJawArticulation";
import { deriveHumanJawRig } from "./deriveHumanJawRig";

describe("AutoMovieHumanJawPose", (): void => {
  const jaw: IAutoMovieHumanPreparedSkinJaw = deriveHumanJawRig(createHumanSkinTubeFace().mouth, {
    mouthOpening: 50, mandibularLaterotrusion: 12, mandibularProtrusion: 8, mandibularWidth: 98,
  }).metric;

  test("converts an opening and a distance to flexion and back", (): void => {
    // A chord as long as its radius completes an equilateral triangle.
    const circle = { ...jaw, travel: 70, reach: 50, flexionLimit: 90 };
    const opened = AutoMovieHumanJawPose.read({ jaw: circle }, { opening: 50 });
    assert.ok(Math.abs(opened.flexion - 60) < 1e-9);
    assert.ok(Math.abs(AutoMovieHumanJawPose.opening({ jaw: circle }, 60) - 50) < 1e-9);
    for (const share of [0, 0.1, 0.5, 0.9, 1]) {
      const opening: number = share * jaw.travel;
      const { flexion } = AutoMovieHumanJawPose.read({ jaw }, { opening });
      const back: number = AutoMovieHumanJawPose.opening({ jaw }, flexion);
      assert.ok(Math.abs(back - opening) < 1e-9, `${opening} -> ${back}`);
    }
    for (const separation of [20, 35, jaw.maximum]) {
      const { flexion } = AutoMovieHumanJawPose.readSeparation({ jaw }, separation);
      const back: number = AutoMovieHumanJawPose.separation({ jaw }, flexion);
      assert.ok(Math.abs(back - separation) < 1e-9, `${separation} -> ${back}`);
    }
  });

  test("weighs the channels by the incisal shifts at weight 1", (): void => {
    const left: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.read({ jaw }, { protrusion: 4, lateralExcursion: 6 });
    assert.deepEqual([left.jawForward, left.jawLeft, left.jawRight], [0.5, 0.5, 0]);
    assert.equal(left.diagnostics, undefined);
    const right: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.read({ jaw }, { lateralExcursion: -24 });
    assert.deepEqual([right.flexion, right.jawForward, right.jawLeft, right.jawRight], [0, 0, 0, 1]);
    assert.match(right.diagnostics![0]!.detail, /24\.0 mm.*12\.0 mm/u);
  });

  test("takes the nearest place for motions that end short and names each", (): void => {
    const far: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.read(
      { jaw }, { opening: -3, protrusion: 9, lateralExcursion: 13 },
    );
    assert.deepEqual([far.flexion, far.jawForward, far.jawLeft, far.jawRight], [0, 1, 1, 0]);
    assert.equal(far.diagnostics?.length, 3);
    const wide: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.readSeparation({ jaw }, 90);
    assert.equal(wide.flexion, jaw.flexionLimit);
    assert.equal(wide.diagnostics?.length, 1);
  });
});
