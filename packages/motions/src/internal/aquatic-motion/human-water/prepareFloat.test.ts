import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreGravity,
} from "@automovie/core";
import type { IAutoMovieMotionHumanBody, IAutoMovieResolvedBones } from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";

import { prepareFloat } from "./prepareFloat";
import { prepareSum } from "./prepareSum";

describe("prepareFloat", () => {
  test("raises the still body to where buoyancy just carries its weight", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(motionActionContext(body, {}).entry.pose);
    const weight: number = body.profile.mass * AutoMovieCoreGravity.STANDARD;
    for (const water of [{ surface: 0.9 }, { surface: -1.2, density: 1025 }]) {
      const offset: number = requireMotionValue(prepareFloat(body, water)(bones));
      // Raising the body by the offset is lowering the surface by it.
      const lift = (raise: number): number =>
        prepareSum(body, { ...water, surface: water.surface - raise })(bones, { x: 0, y: 0, z: 0 }).buoyancy.y;
      // The solver resolves the position to AutoMovieCoreFilmTolerance.REFINEMENT.
      const resolution: number = AutoMovieCoreFilmTolerance.REFINEMENT;
      assert.ok(lift(offset) >= weight, `${water.surface}`);
      assert.ok(lift(offset + resolution) < weight, `${water.surface}`);
    }
  });

  test("finds no placement in a fluid too thin to carry the body", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(motionActionContext(body, {}).entry.pose);
    // Air's density: even wholly immersed, the displaced mass is a tiny share of the body's.
    const refused: ReturnType<ReturnType<typeof prepareFloat>> =
      prepareFloat(body, { surface: 0, density: 1.2 })(bones);
    assert.equal(refused.value, null);
    assert.equal(readMotionFinding(refused).axis, "water.density");
  });
});
