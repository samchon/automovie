import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreBoneIndex, AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareHumanLegReader } from "./prepareHumanLegReader";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const TURN_90: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle({
  x: 0,
  y: 1,
  z: 0,
})(90);

describe("prepareHumanLegReader", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("one rest binding serves fixed and moving ankle headings through live root changes", (): void => {
    let reads: number = 0;
    const counted: IAutoMovieMotionHumanBody = {
      ...body,
      get rest(): IAutoMovieMotionHumanBody["rest"] { ++reads; return body.rest; },
    };
    const rest: IAutoMovieVector3 = body.rest[AutoMovieCoreBoneIndex.leftLowerLeg]!;
    const place: ReturnType<typeof prepareHumanLegReader> = prepareHumanLegReader(counted, "left", IDENTITY, false);
    assert.equal(reads, 1);
    const ankle: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (let i: number = 0; i < 64; ++i) {
      const root: IAutoMovieVector3 = { x: i / 64, y: 1, z: -1 };
      const turned: boolean = i % 2 === 1;
      const rotation: IAutoMovieQuaternion = turned ? TURN_90 : IDENTITY;
      const goal: ReturnType<typeof place> = place({ root, yaw: 90 }, ankle, rotation, false);
      assert.ok(vclose(goal.bend, {
        x: root.x + rest.z + (turned ? 1 : 0),
        y: root.y + rest.y,
        z: root.z - rest.x + (turned ? 0 : 1),
      }, 1e-12));
      goal.bend.x = 99;
    }
    assert.equal(reads, 1);
  });

  test("uses fixed-heading knee bend on exact rotation match, updates bend on turned foot, and gates contact on mayPlant", () => {
    const posture = { root: { x: 0, y: 0.9, z: 0 }, yaw: 0 };
    const ankle: IAutoMovieVector3 = { x: 0.1, y: 0.08, z: 0 };

    const plantable = prepareHumanLegReader(body, "left", IDENTITY, true);
    const matched = plantable(posture, ankle, { ...IDENTITY }, true);
    assert.equal(matched.planted, true);
    assert.ok(matched.contact !== undefined);
    matched.contact.x = 99;
    assert.ok(Math.abs(plantable(posture, ankle, IDENTITY, true).contact!.x) < 1);

    const turned = plantable(posture, ankle, TURN_90, false);
    assert.equal(turned.planted, undefined);
    assert.equal(turned.contact, undefined);
    assert.ok(turned.bend.x > matched.bend.x + 0.5);

    const unplantable = prepareHumanLegReader(body, "left", IDENTITY, false);
    const goal = unplantable(posture, ankle, IDENTITY, true);
    assert.equal(goal.planted, undefined);
    assert.equal(goal.contact, undefined);
    assert.ok(vclose(goal.bend, matched.bend, 1e-12));
  });
});
