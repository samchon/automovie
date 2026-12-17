import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanScene,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_SURFACE_AT_END } from "../../ground-contact/surface-motion/HUMAN_SURFACE_AT_END";
import { HUMAN_SURFACE_YIELDS } from "../../ground-contact/surface-motion/HUMAN_SURFACE_YIELDS";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { snowboardRide } from "./snowboardRide";

describe("snowboardRide", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const ride: IAutoMovieMotionHumanScene.ISnowboardRide = {
    on: "deck",
    duration: 2,
    edge: "leftEdge",
    edgeAt: 1,
    snow: 0,
  };

  test("excludes both ends of the ride before requesting the board", (): void => {
    for (const edgeAt of [0, 2]) {
      const result: ReturnType<typeof snowboardRide> = snowboardRide(
        motionActionContext(body, { ...ride, edgeAt }),
      );
      assert.ok(!result.success);
      assert.equal(result.value, null);
      assert.equal(result.errors[0]!.axis, "edgeAt");
      assert.deepEqual(result.errors[0]!.feasible, {
        kind: "range", minimum: 0, maximum: 2, open: "both", unit: "s",
      });
    }
  });

  test("reports both absent bindings at entry and the absent edge at its cue", (): void => {
    const board: IAutoMovieMotionHumanProp = {
      subject: "deck",
      points: {},
      frame: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanScene.ISnowboardRide> =
      motionActionContext(body, ride, { props: [board], offset: 3 });
    const result: ReturnType<typeof snowboardRide> = snowboardRide(context);
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.deepEqual(
      result.errors.map((finding: IAutoMovieMotionError): readonly [unknown, number | undefined] =>
        [finding.value, finding.location?.filmTime]),
      [["frontBinding", 3], ["rearBinding", 3], ["leftEdge", 4]],
    );
  });

  test("refuses feet off the board and an absent handhold, and publishes the admitted ride's edge", (): void => {
    function site(position: IAutoMovieVector3): IAutoMovieRigidTransform {
      return { position, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    }
    const standing: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanScene.ISnowboardRide> =
      motionActionContext(body, ride);
    // Each binding under its entry ankle and the left edge on the snow below
    // the right one, so only the board ride's own admission can refuse.
    const sites: Readonly<Record<string, IAutoMovieRigidTransform>> = {
      frontBinding: site(standing.entry.feet.left.ankle),
      rearBinding: site(standing.entry.feet.right.ankle),
      leftEdge: site({ x: 0, y: ride.snow, z: 0 }),
      rightEdge: site({ x: 0, y: ride.snow + 0.1, z: 0 }),
    };
    const deck: IAutoMovieMotionHumanPropReader = {
      prop: { subject: "deck", points: {}, frame: site({ x: 0, y: 0, z: 0 }) },
      frame: (): IAutoMovieRigidTransform => site({ x: 0, y: 0, z: 0 }),
      prepareSite: (id: string): ReturnType<NonNullable<IAutoMovieMotionHumanPropReader["prepareSite"]>> =>
        (): ReturnType<ReturnType<NonNullable<IAutoMovieMotionHumanPropReader["prepareSite"]>>> =>
          ({ success: true, value: sites[id]! }),
    };
    function riding(
      params: IAutoMovieMotionHumanScene.ISnowboardRide,
      supports?: IAutoMovieMotionHumanEntryState["supports"],
    ): ReturnType<typeof snowboardRide> {
      return snowboardRide({
        ...motionActionContext(body, params, supports === undefined ? {} : { supports }),
        prop: (): IAutoMovieMotionHumanPropReader => deck,
      });
    }

    const refused: ReturnType<typeof snowboardRide> = riding({ ...ride, hands: { left: "grip" } });
    assert.ok(!refused.success);
    assert.equal(refused.value, null);
    assert.deepEqual(
      refused.errors.map((finding: IAutoMovieMotionError): readonly [string, unknown] => [finding.axis, finding.value]),
      [["on", "deck"], ["on", "deck"], ["hands.left", "grip"]],
    );

    const admitted: ReturnType<typeof snowboardRide> = riding(ride, [
      { part: "leftFoot", kind: "plant", support: { kind: "prop", subject: "deck" } },
      { part: "rightFoot", kind: "plant", support: { kind: "prop", subject: "deck" } },
    ]);
    assert.ok(admitted.success);
    assert.deepEqual(
      admitted.value.events
        .filter((event: IAutoMovieMotionEvent): boolean => event.name === "edge")
        .map((event: IAutoMovieMotionEvent): number => event.time),
      [ride.edgeAt],
    );
    assert.deepEqual(admitted.value.interrupts, HUMAN_SURFACE_AT_END);
    assert.deepEqual(admitted.value.yields, HUMAN_SURFACE_YIELDS);
  });
});
