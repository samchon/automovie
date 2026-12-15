import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { HumanBendSolveFixture } from "../test/motions/HumanBendSolveFixture";
import { prepareHumanBendSolve } from "./prepareHumanBendSolve";
import { prepareHumanBendSolveAt } from "./prepareHumanBendSolveAt";

const { accepted, assertOnWristCircle, bendFixture, mirror, preparePreset } = HumanBendSolveFixture;

test("places a live elbow on its wrist circle under translation and reflection", async (): Promise<void> => {
  const fixture = await bendFixture();
  const { body, posture, point } = fixture;
  const solve = prepareHumanBendSolve({ body, side: "left" }, preparePreset);
  const elbow: IAutoMovieVector3 = accepted(solve({ posture, point }));
  assertOnWristCircle(fixture, point, elbow);

  const shift: IAutoMovieVector3 = { x: 0.4, y: -0.2, z: 0.56 };
  const translated: IAutoMovieVector3 = accepted(solve({
    posture: { ...posture, root: shift },
    point: AutoMovieCoreVector3.add(point, shift),
  }));
  assert.ok(vclose(translated, AutoMovieCoreVector3.add(elbow, shift), 1e-6));

  const right = prepareHumanBendSolveAt({ body, side: "right" }, preparePreset)(
    { posture },
  );
  assert.ok(vclose(accepted(right({ point: mirror(point) })), mirror(elbow), 1e-4));
});
