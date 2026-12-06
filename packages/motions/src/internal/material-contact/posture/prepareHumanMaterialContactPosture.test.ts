import { AutoMovieEnginePhysics } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import type { IHumanMaterialContactSite } from "../geometry/IHumanMaterialContactSite";
import { prepareHumanMaterialContactPosture } from "./prepareHumanMaterialContactPosture";

describe("prepareHumanMaterialContactPosture", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const squareOutline = [
    { x: -1, y: 0, z: -1 },
    { x: 1, y: 0, z: -1 },
    { x: 1, y: 0, z: 1 },
    { x: -1, y: 0, z: 1 },
  ];
  const site: IHumanMaterialContactSite = {
    support: { kind: "ground" },
    prepareContact: () =>
      AutoMovieEnginePhysics.preparePhysicalShapeFaceContact(
        { position: { x: 0, y: 0, z: 0 }, rotation: identity },
        squareOutline,
      ),
    at: () => ({
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      outline: squareOutline,
    }),
  };

  test("measures exterior collider clearance against a posed horizontal face", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const readPosture = prepareHumanMaterialContactPosture(body, site, [
      "leftFoot",
      "leftToes",
    ]);

    const atZero = readPosture(ctx.entry.posture, {
      position: { x: 0, y: 0, z: 0 },
      rotation: identity,
    })!;
    const loweredFace = readPosture(ctx.entry.posture, {
      position: { x: 0, y: -0.3, z: 0 },
      rotation: identity,
    })!;

    assert.ok(nclose(loweredFace.clearance - atZero.clearance, 0.3, 1e-6));
  });
});
