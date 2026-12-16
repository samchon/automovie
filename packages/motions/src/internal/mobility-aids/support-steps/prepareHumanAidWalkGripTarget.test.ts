import { AutoMovieArchetypeCrutch, AutoMovieArchetypeMobilityAid } from "@automovie/archetypes";
import { nclose, vclose } from "@automovie/config";
import { AutoMovieCorePhysics, AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieAffordance, IAutoMoviePhysicalShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../test/requireArchetypeFixture";
import { prepareHumanAidWalkGripTarget } from "./prepareHumanAidWalkGripTarget";

describe("prepareHumanAidWalkGripTarget", () => {
  test("slides and rolls around the handle's local +X axis", () => {
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const handle: IAutoMovieAffordance = {
      id: "grip",
      kind: "handle",
      aperture: 0.036,
      frame: {
        translation: { x: 0, y: 0.85, z: 0.04 },
        rotation: identity,
        scale: { x: 1, y: 1, z: 1 },
      },
      extent: null,
    };

    const target = prepareHumanAidWalkGripTarget(handle, 0.02, -90)({
      position: { x: -0.22, y: 0, z: 0.1 },
      rotation: identity,
    });

    assert.ok(target.radius !== undefined && nclose(target.radius, 0.018, 1e-12));
    assert.ok(vclose(target.point, { x: -0.2, y: 0.85, z: 0.14 }, 1e-12));
    assert.ok(vclose(target.normal, { x: 0, y: 0, z: -1 }, 1e-12));
    assert.ok(target.axis !== undefined && vclose(target.axis, { x: 1, y: 0, z: 0 }, 1e-12));
    assert.equal("reinPalm" in target, false);
  });

  test("keeps the rolled contact on each actual rod after turning the aid", () => {
    const cane = requireArchetypeFixture(AutoMovieArchetypeMobilityAid.create({ kind: "cane" }, 0));
    const walker = requireArchetypeFixture(AutoMovieArchetypeMobilityAid.create({ kind: "walker" }, 0));
    const crutch = requireArchetypeFixture(AutoMovieArchetypeCrutch.create({}, 0));
    const world = {
      position: { x: -0.22, y: 0, z: 0.1 },
      rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(25),
    };
    function check(handle: IAutoMovieAffordance, solid: IAutoMoviePhysicalShape): void {
      const distance = AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(solid)(world);
      for (const offset of [-0.02, 0, 0.02])
        for (const roll of [-90, -30, 0, 60, 90]) {
          const target = prepareHumanAidWalkGripTarget(handle, offset, roll)(world);
          const contact = AutoMovieCoreVector3.addScaled(target.point, target.normal, target.radius!);
          assert.ok(Math.abs(distance(contact, contact)) < 1e-9, `${solid.id} at ${offset} m and ${roll} degrees`);
        }
    }
    check(cane.affordance("grip"), cane.shapes().find((s) => s.id === "handle")!);
    check(crutch.affordance("grip"), crutch.shapes().find((s) => s.id === "handle")!);
    for (const id of ["leftGrip", "rightGrip"] as const)
      check(walker.affordance(id), walker.shapes().find((s) => s.id === id)!);
  });
});
