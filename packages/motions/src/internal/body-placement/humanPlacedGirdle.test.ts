import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import { humanPlacedGirdle } from "./humanPlacedGirdle";

describe("humanPlacedGirdle", async () => {
  const body = await humanFixtureBody("m-average");

  test("centres the girdle midway between the resting shoulder joints", () => {
    const left = body.rest[AutoMovieEngineBoneIndex.leftUpperArm]!;
    const right = body.rest[AutoMovieEngineBoneIndex.rightUpperArm]!;
    assert.ok(vclose(humanPlacedGirdle(body), { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2, z: (left.z + right.z) / 2 }, 1e-15));
  });
});
