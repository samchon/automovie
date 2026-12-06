import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareStandPosture } from "../../locomotion/prepareStandPosture";
import { prepareSeatedMaterial } from "./prepareSeatedMaterial";

describe("prepareSeatedMaterial", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const backrestRot = AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, Math.PI / 2);
  const upsideDown = AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, Math.PI);

  const chair: IAutoMovieMotionHumanProp = {
    subject: "chair",
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
    points: {},
    affordances: [
      {
        id: "seat",
        kind: "surface",
        width: 0.5,
        depth: 0.5,
        frame: { translation: { x: 0, y: 0.45, z: 0 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } },
        extent: null,
      },
      {
        id: "back",
        kind: "surface",
        width: 0.5,
        depth: 0.45,
        frame: { translation: { x: 0, y: 0.72, z: -0.22 }, rotation: backrestRot, scale: { x: 1, y: 1, z: 1 } },
        extent: null,
      },
      {
        id: "underside",
        kind: "surface",
        width: 0.5,
        depth: 0.5,
        frame: { translation: { x: 0, y: 0.4, z: 0 }, rotation: upsideDown, scale: { x: 1, y: 1, z: 1 } },
        extent: null,
      },
    ],
  };

  test("returns undefined without carrier/point, refuses downward seat normals, and binds seat + backrest bearings", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {}, { props: [chair] });

    assert.equal(
      prepareSeatedMaterial(ctx, { at: { x: 0, y: 0.45, z: 0 }, yaw: 0 }),
      undefined,
    );

    assert.throws(
      () =>
        prepareSeatedMaterial(ctx, {
          at: { x: 0, y: 0.4, z: 0 },
          yaw: 0,
          carrier: "chair",
          point: "underside",
        }),
      (err: unknown) => err instanceof AutoMovieMotionHumanRefusal,
    );

    const bound = prepareSeatedMaterial(ctx, {
      at: { x: 0, y: 0.45, z: 0.25 },
      yaw: 0,
      carrier: "chair",
      point: "seat",
      back: 8,
      backrest: "back",
    })!;
    assert.ok(nclose(bound.vertical, 1, 1e-12));
    assert.ok(bound.back !== undefined);

    const stand = prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0);
    const seatedPosture = {
      ...stand,
      root: { x: 0, y: 0.48, z: 0 },
      joints: {
        ...stand.joints,
        leftUpperLeg: [90, 0, 0] as const,
        rightUpperLeg: [90, 0, 0] as const,
        leftLowerLeg: [90, 0, 0] as const,
        rightLowerLeg: [90, 0, 0] as const,
      },
      limbs: {},
    };
    const bearing = bound.bearing(seatedPosture)!;
    assert.ok(bearing.patch !== undefined && bearing.patch.length >= 1);
  });
});
