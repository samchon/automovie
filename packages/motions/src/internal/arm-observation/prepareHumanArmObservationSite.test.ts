import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { ISite } from "../arm-trajectory/human-arm-trajectory-model/ISite";
import { prepareHumanArmObservationSite } from "./prepareHumanArmObservationSite";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanArmObservationSite", () => {
  test("translates wrist point by rotated contact offset and zeroes disc on exact touches", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const pose: IAutoMoviePose = motionActionContext(body, {}).entry.pose;
    const toSite = prepareHumanArmObservationSite(body, {
      side: "right",
      disc: 0.02,
      skinDistance: 0.005,
    });

    const rot90Y = AutoMovieEngineQuaternion.prepareAxisAngle({
      x: 0,
      y: 1,
      z: 0,
    })(90);
    const contactGoal: IAutoMovieHumanLimbGoal = {
      point: { x: 0.2, y: 1.0, z: 0.3 },
      bend: { x: 0.2, y: 0.9, z: 0.1 },
      rotation: rot90Y,
      contact: { x: 0.1, y: 0, z: 0 },
    };
    const site: ISite = toSite(pose, contactGoal);
    // Rotating (0.1, 0, 0) by +90 deg around +Y yields (0, 0, -0.1).
    assert.ok(Math.abs(site.point.x - 0.2) < 1e-6);
    assert.ok(Math.abs(site.point.y - 1.0) < 1e-6);
    assert.ok(Math.abs(site.point.z - 0.2) < 1e-6);
    assert.deepEqual(site.contact, { x: 0.1, y: 0, z: 0 });
    assert.equal(site.disc, 0.02);
    assert.equal(site.skinDistance, 0.005);

    const touchSite: ISite = toSite(pose, {
      point: { x: 0.2, y: 1.0, z: 0.3 },
      bend: { x: 0.2, y: 0.9, z: 0.1 },
      touch: true,
    });
    assert.equal(touchSite.disc, 0);
    assert.equal(touchSite.touch, true);
    assert.deepEqual(touchSite.contact, { x: 0, y: 0, z: 0 });

    const defaultDiscSite: ISite = prepareHumanArmObservationSite(body, {
      side: "left",
    })(pose, {
      point: { x: -0.2, y: 1.0, z: 0.3 },
      bend: { x: -0.2, y: 0.9, z: 0.1 },
    });
    assert.equal(defaultDiscSite.disc, AutoMovieEngineFilmTolerance.SELF);
  });
});
