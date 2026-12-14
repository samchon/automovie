import { qclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineMotionChain, AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareLeggedTwoBoneDynamic } from "./prepareLeggedTwoBoneDynamic";

const IDENTITY: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: IDENTITY,
};
const AXES = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 0, z: 1 },
  twist: { x: 0, y: 1, z: 0 },
} as const;

describe("prepareLeggedTwoBoneDynamic", () => {
  test("matches AutoMovieEngineMotionChain twoBone across varying distal offsets and hinge limits", () => {
    const unlockedPair: readonly [IAutoMovieMotionChain.ILink, IAutoMovieMotionChain.ILink] = [
      { link: "upper", rest: { position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY }, axes: AXES, limit: { type: "free" } },
      { link: "lower", rest: { position: { x: 0, y: -0.45, z: 0.05 }, rotation: IDENTITY }, axes: AXES, limit: { type: "free" } },
    ];
    const hingedPair: readonly [IAutoMovieMotionChain.ILink, IAutoMovieMotionChain.ILink] = [
      {
        link: "upper",
        rest: { position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY },
        axes: AXES,
        limit: {
          type: "clinical",
          constraint: {
            flexion: { min: -70, max: 70 },
            abduction: { min: -25, max: 25 },
            twist: { min: -25, max: 25 },
          },
        },
      },
      {
        link: "lower",
        rest: { position: { x: 0, y: -0.45, z: 0.05 }, rotation: IDENTITY },
        axes: AXES,
        limit: {
          type: "clinical",
          constraint: {
            flexion: { min: -120, max: 10 },
            abduction: null,
            twist: null,
          },
        },
      },
    ];
    const points: readonly IAutoMovieVector3[] = [
      { x: 0, y: -0.4, z: 0 },
      { x: 0.02, y: -0.35, z: -0.15 },
      { x: -0.01, y: -0.28, z: 0.22 },
    ];
    const targets: readonly IAutoMovieVector3[] = [
      { x: 0, y: 0.3, z: 0.1 },
      { x: 0.05, y: 0.45, z: -0.15 },
      { x: 0, y: 0.15, z: 0.02 },
    ];
    const pole: IAutoMovieVector3 = { x: 0, y: 0.6, z: -0.4 };
    for (const pair of [unlockedPair, hingedPair]) {
      const dynamic = prepareLeggedTwoBoneDynamic(pair[0], pair[1]);
      for (const point of points) {
        const reference = AutoMovieEngineMotionChain.prepareReach({
          chain: [...pair],
          point,
          solver: { type: "twoBone" },
        });
        for (const target of targets) {
          const actual = dynamic({
            base: [IDENTITY, IDENTITY],
            parent: ORIGIN,
            target,
            point,
            pole,
          });
          const expected = reference({
            base: [IDENTITY, IDENTITY],
            parent: ORIGIN,
            target,
            pole,
          });
          assert.ok(Math.abs(actual.residual - expected.residual) <= 1e-12);
          assert.ok(qclose(actual.rotations[0]!, expected.rotations[0]!, 1e-12));
          assert.ok(qclose(actual.rotations[1]!, expected.rotations[1]!, 1e-12));
        }
      }
    }
  });
});
