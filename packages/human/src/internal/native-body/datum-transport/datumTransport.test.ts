import { throwsError } from "@automovie/config";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieHumanSkinDatum } from "../../../generation/AutoMovieHumanSkinDatum";
import { mapHumanSkinOrBoneDatum } from "./mapHumanSkinOrBoneDatum";
import { readHumanBoneOrigin } from "./readHumanBoneOrigin";

function vclose(
  a: readonly number[],
  b: readonly number[],
  eps: number = 1e-6,
): boolean {
  return (
    a.length === b.length &&
    a.every((x: number, i: number): boolean => Math.abs(x - b[i]!) <= eps)
  );
}

const WALL: AutoMovieHumanSkinDatum.IWall = {
  station: (point: AutoMovieVector3Tuple): number => point[1],
  at: (s: number): AutoMovieHumanSkinDatum.IFrame => ({
    origin: [0, s, 0],
    u: [1, 0, 0],
    v: [0, 0, 1],
  }),
  ratio: (): readonly [number, number] => [1.2, 1.5],
};

describe("datum-transport", () => {
  test("reads bone origin verbatim and refuses missing segment frame", () => {
    const frames: Map<string, IAutoMovieHumanSegmentFrame> = new Map([
      [
        "femur",
        {
          origin: [10, 880, 95],
          axes: [
            [1, 0, 0],
            [0, 1, 0],
            [0, 0, 1],
          ],
        },
      ],
    ]);
    assert.ok(vclose(readHumanBoneOrigin(frames, "femur"), [10, 880, 95], 1e-12));
    assert.ok(
      throwsError(
        () => readHumanBoneOrigin(frames, "missing"),
        "requires segment frame",
      ),
    );
  });

  test("scales declared skin datums by wall ratios while holding bone datums invariant", () => {
    const registry: Readonly<Record<string, string>> = {
      skinLandmark: "thoracic surface landmark",
    };
    const placed: AutoMovieVector3Tuple = [50, 300, 100];
    assert.ok(
      vclose(
        mapHumanSkinOrBoneDatum("boneJoint", placed, WALL, registry),
        placed,
        1e-12,
      ),
    );
    // u scaled by 1.2 -> 60, v scaled by 1.5 -> 150, station y = 300 preserved.
    assert.ok(
      vclose(
        mapHumanSkinOrBoneDatum("skinLandmark", placed, WALL, registry),
        [60, 300, 150],
        1e-12,
      ),
    );
  });
});
