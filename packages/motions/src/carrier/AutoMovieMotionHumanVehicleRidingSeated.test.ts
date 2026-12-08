import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { vclose } from "@automovie/config";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidSocket,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanRide,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanVehicleRiding,
} from "../index";
import { vehicleRiderFixture } from "../internal/test/motions/fixtures/vehicleRiderFixture";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";

describe("AutoMovieMotionHumanVehicleRiding.rideSeated", () => {
  /**
   * Carry a seated rider with the support and put a hand on its grip.
   *
   * Scenarios:
   *
   * 1. On the fixture carrier, which travels 0.08 m/s straight ahead, the
   *    seat point at 1.5 s is where it was at entry moved by the carrier's
   *    0.12 m: the pelvis does not slide on the seat.
   * 2. A left grip declared 5 cm ahead of the resting left palm, on top of a
   *    handlebar capsule across it, is held once the 0.6 s reach has passed:
   *    the palm centre lies within a hand's length of the grip, and from
   *    0.8 s to 1.5 s keeps its place on the grip within a site's tolerance
   *    as the grip travels with the carrier.
   * 3. The head, hands, arms and trunk turn are yielded to actions over the
   *    ride, and the ride has no decisive instant.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the carried seat, the moving grip and the yielded channels.
   * @evidence contracts/development/testing.md#behavioral-verification The public template prepares a seated rider on an in-memory moving carrier and samples the displayed body by time.
   * @evidence contracts/development/testing.md#independent-expectations The carrier's own speed fixes the seat's and grip's travel; the grip's place is set from the entry hand, independent of the ride.
   */
  test("carries the seat with the support and holds the moving grip", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const fixture = vehicleRiderFixture.create(body, true);
    const sockets = body.surfaces.sockets;
    const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
    const point =
      (posture: IAutoMovieMotionHumanPosture) =>
      (socket: AutoMovieHumanoidSocket): IAutoMovieVector3 =>
        AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
          sockets[socket],
        )(
          body.poseResolution.resolveMap(display(posture))[
            AutoMovieEngineBoneIndex[sockets[socket].bone]
          ]!,
        );
    const entry = point(fixture.posture);
    const grip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      entry("palmLeft"),
      { x: 0, y: 0, z: 0.05 },
    );
    const props: readonly IAutoMovieMotionHumanProp[] = fixture.props.map(
      (prop: IAutoMovieMotionHumanProp): IAutoMovieMotionHumanProp =>
        prop.subject !== "carrier"
          ? prop
          : {
              ...prop,
              points: {
                ...prop.points,
                leftGrip: { point: grip, normal: { x: 0, y: 1, z: 0 } },
              },
              // A handlebar across, its top at the grip, for the fingers to close on.
              shapes: [
                ...(prop.shapes ?? []),
                {
                  id: "leftGrip",
                  kind: "capsule",
                  material: "steel",
                  radius: 0.016,
                  halfLength: 0.08,
                  transform: {
                    position: { ...grip, y: grip.y - 0.016 },
                    rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
                  },
                },
              ],
            },
    );
    const params: IAutoMovieMotionHumanRide.IParams = {
      on: "carrier",
      duration: 2,
      hands: { left: "leftGrip" },
    };
    const context = motionActionContext(body, params, {
      posture: fixture.posture,
      props,
      base: { kind: "seated" },
      supports: [],
      offset: vehicleRiderFixture.OFFSET,
      seed: "seated-ride",
    });
    const ride: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanVehicleRiding.rideSeated(context);
    const read = vehicleRiderFixture.prepareRead(context, ride);
    const travel = (t: number): IAutoMovieVector3 => ({
      x: 0,
      y: 0,
      z: vehicleRiderFixture.SPEED * t,
    });

    const seat0: IAutoMovieVector3 = point(read(0))("seat");
    const seat1: IAutoMovieVector3 = point(read(1.5))("seat");
    assert.ok(
      vclose(seat1, AutoMovieEngineVector3.add(seat0, travel(1.5)), 1e-3),
      `seat ${JSON.stringify(seat1)} against ${JSON.stringify(seat0)} carried 0.12 m`,
    );
    // The palm centre's place on the moving grip.
    const held = (t: number): IAutoMovieVector3 =>
      AutoMovieEngineVector3.subtract(
        point(read(t))("palmLeft"),
        AutoMovieEngineVector3.add(grip, travel(t)),
      );
    assert.ok(
      AutoMovieEngineVector3.length(held(0.8)) < body.measure.hand,
      `the left palm lies ${AutoMovieEngineVector3.length(held(0.8))} m from its grip`,
    );
    assert.ok(
      vclose(held(1.5), held(0.8), AutoMovieEngineFilmTolerance.SITE),
      `the left palm slides on its grip from ${JSON.stringify(held(0.8))} to ${JSON.stringify(held(1.5))}`,
    );
    assert.deepEqual(
      [...(ride.yields ?? [])].sort(),
      ["head", "leftArm", "leftHand", "rightArm", "rightHand", "trunkTurn"],
    );
    assert.equal(ride.decisive, undefined);
  });
});
