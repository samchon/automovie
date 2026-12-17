import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanThrowObjectParams,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { testAffordance } from "../../test/motions/testAffordance";
import { THROW_CUTS } from "../../throwing/THROW_CUTS";
import { prepareImplementThrow } from "./prepareImplementThrow";

test("an implement delivery publishes the shared cut table and its release on every occurrence", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const sling: IAutoMovieMotionHumanProp = {
    subject: "sling",
    frame: { position: { x: -0.2, y: 0.9, z: 0.1 }, rotation: identity },
    points: { pouch: { point: { x: 0, y: -0.55, z: 0 }, normal: { x: 0, y: -1, z: 0 } } },
    affordances: [
      testAffordance("grip", "handle", { x: 0, y: 0, z: 0 }, undefined, { grip: "power", aperture: 0.03 }),
    ],
    shapes: [{
      id: "pouch", kind: "box", material: "fabric",
      transform: { position: { x: 0, y: -0.55, z: 0 }, rotation: identity },
      halfExtents: { x: 0.03, y: 0.01, z: 0.05 },
    }],
    body: { mass: 0.08, centerOfMass: null, restitution: 0.1 },
  };
  const stone: IAutoMovieMotionHumanProp = {
    subject: "stone",
    frame: { position: { x: -0.2, y: 0.9, z: 0.1 }, rotation: identity },
    points: {},
    shapes: [{
      id: "stone", kind: "sphere", material: "stone",
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: identity }, radius: 0.025,
    }],
    body: { mass: 0.12, centerOfMass: null, restitution: 0.25 },
  };
  const params: IAutoMovieMotionHumanThrowObjectParams = {
    target: { kind: "point", frame: "world", at: { x: 0, y: 1.2, z: 6 } },
    prop: "stone",
  };
  const plans: IAutoMovieMotionHumanPrepared[] = ["first", "second"].map(
    (seed: string): IAutoMovieMotionHumanPrepared => requireMotionValue(prepareImplementThrow(
      motionActionContext(
        body,
        params,
        {
          seed,
          holds: { right: "sling" },
          carried: { right: { position: { x: 0, y: 0, z: 0.04 }, rotation: identity } },
          props: [sling, stone],
        },
      ),
      "overarm",
      { prop: "sling", point: "pouch" },
    )),
  );
  for (const plan of plans) {
    assert.equal(plan.interrupts, THROW_CUTS);
    assert.equal(plan.decisive, "release");
    assert.deepEqual(plan.launches.map(({ prop }) => prop), ["stone"]);
    assert.equal(plan.launches[0]!.time, plan.events.find(({ name }) => name === "release")!.time);
    assert.ok(plan.variations.length > 0);
  }
});
