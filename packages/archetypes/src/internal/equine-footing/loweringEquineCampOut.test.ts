import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { pointEquineBodyPose } from "../equine-body-placement/pointEquineBodyPose";
import { turnEquineBodyPose } from "../equine-body-placement/turnEquineBodyPose";
import { ZERO } from "../world-axes/ZERO";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { loweringEquineCampOut } from "./loweringEquineCampOut";

/** Each limb's rest chain, hip to hoof, straight down at its corner. */
function column(x: number, z: number): readonly IAutoMovieVector3[] {
  return [1.25, 0.875, 0.5, 0.25, 0].map(
    (y: number): IAutoMovieVector3 => ({ x, y, z }),
  );
}

const BODY: IEquineBodyPosePrepared<string, string> = {
  chains: {
    leftFore: column(0.25, 0.625),
    rightFore: column(-0.25, 0.625),
    leftHind: column(0.25, -0.625),
    rightHind: column(-0.25, -0.625),
  },
  centre: { x: 0, y: 1, z: 0 },
  trunk: {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  },
  chain: (): readonly IAutoMovieVector3[] => [],
  sole: (): number => 0,
  solve: () => {
    throw new Error("unused");
  },
};

const START: IEquineStanceRowsState = {
  trunk: {
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    translation: { x: 0, y: 0, z: 0 },
  },
  anchors: {
    leftFore: { x: 0.25, y: 0, z: 0.625 },
    rightFore: { x: -0.25, y: 0, z: 0.625 },
    leftHind: { x: 0.25, y: 0, z: -0.625 },
    rightHind: { x: -0.25, y: 0, z: -0.625 },
  },
};

const SHOULDERS: IAutoMovieVector3 = { x: 0, y: 1.25, z: 0.625 };
const LEVEL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** The left hip's distance from its ankle, 0.25 m above the hoof, once pitched. */
function reach(pitch: number, offset: IAutoMovieVector3): number {
  const trunk: AutoMovieArchetypeFrame.IMotion = AutoMovieArchetypeFrame.chain(
    turnEquineBodyPose(pitch, 0, SHOULDERS, ZERO, LEVEL),
    START.trunk,
  );
  return AutoMovieEngineVector3.distance(
    pointEquineBodyPose(trunk, { x: 0.25, y: 1.25, z: -0.625 }),
    AutoMovieEngineVector3.add({ x: 0.25, y: 0.25, z: -0.625 }, offset),
  );
}

describe("loweringEquineCampOut", (): void => {
  test("pitches the hip down to its halt distance, less the room, from the stepped-back ankle", (): void => {
    // The halt distance is 1 m; the room leaves 0.97 m.
    for (const offset of [
      { x: 0, y: 0, z: -0.2 },
      { x: 0.1, y: 0, z: -0.2 },
    ]) {
      const pitch: number = loweringEquineCampOut(
        BODY,
        START,
        "leftHind",
        offset,
        SHOULDERS,
        LEVEL,
      );
      assert.ok(pitch > 0);
      assert.ok(Math.abs(reach(pitch, offset) - 0.97) < 1e-12);
    }
  });

  test("needs no pitch while the hip already lies within reach", (): void => {
    assert.equal(
      loweringEquineCampOut(
        BODY,
        START,
        "leftHind",
        { x: 0, y: 0.1, z: 0 },
        SHOULDERS,
        LEVEL,
      ),
      0,
    );
  });
});
