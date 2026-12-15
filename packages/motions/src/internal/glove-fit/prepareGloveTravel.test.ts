import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanTravel } from "../prepared-motion-travel/IHumanTravel";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareGloveTravel } from "./prepareGloveTravel";

test("two fingertips share the same wrist setup and current travel span", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  let bindings: number = 0;
  const hand: IAutoMovieMotionHumanPreparedJoint = {
    type: "joint", bone: "rightHand", start: 0, end: 1, blend: "replace",
    get angles(): IAutoMovieMotionHumanPreparedCurve {
      ++bindings;
      return { degree: 1, width: 3, times: [0, 1], coefficients: [0, 30, 0, 0, 0, 0] };
    },
  };
  const bind: ReturnType<typeof prepareGloveTravel> = prepareGloveTravel(body, [hand]);
  const travel: ReturnType<typeof bind> = bind([]);
  assert.equal(bindings, 0);
  assert.ok(nclose(travel("leftHand", 0, 1).turn, 0, 0));
  assert.equal(bindings, 0);
  const full: IHumanTravel = travel("rightIndexDistal", 0, 1);
  const wrist: IHumanTravel = travel("rightHand", 0, 1);
  const limit: number = Math.sqrt(3) * Math.PI / 6;
  assert.ok(nclose(full.turn, limit, 1e-14));
  assert.ok(full.place > 0);
  assert.ok(nclose(travel("rightLittleDistal", 0, 1).turn, limit, 1e-14));
  assert.strictEqual(travel("rightHand", 0, 1), wrist);
  assert.strictEqual(travel("rightIndexDistal", 0, 1), full);
  assert.ok(nclose(travel("rightIndexDistal", 0.25, 0.75).place, full.place / 2, 1e-14));
  assert.ok(nclose(travel("rightHand", 0, 1).turn, limit, 1e-14));
  const moved: ReturnType<typeof bind> = bind([{
    type: "joint", bone: "rightLowerArm", start: 0, end: 1, blend: "replace",
    angles: { degree: 1, width: 3, times: [0, 1], coefficients: [0, 15, 0, 0, 0, 0] },
  }]);
  assert.ok(nclose(moved("rightIndexDistal", 0, 1).turn, 1.5 * limit, 1e-14));
  assert.ok(nclose(travel("rightIndexDistal", 0, 1).turn, limit, 1e-14));
  assert.equal(bindings, 1);
});
