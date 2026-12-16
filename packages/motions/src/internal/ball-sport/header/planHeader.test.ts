import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeSphericalBall, type AutoMovieArchetype } from "@automovie/archetypes";
import { nclose } from "@automovie/config";
import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHeader,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPropLaunch,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../../test/requireArchetypeFixture";
import { planHeader } from "./planHeader";

describe("planHeader", () => {
  /** Head a football hanging 0.25 m before the head, with the given launch. */
  async function head(
    params: Partial<IAutoMovieMotionHumanHeader.IParams>,
  ): Promise<IAutoMovieMotionHumanPrepared> {
    const performer: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const model: AutoMovieArchetype<
      AutoMovieArchetypeSphericalBall.Affordance,
      AutoMovieArchetypeSphericalBall.Dimension
    > = requireArchetypeFixture(AutoMovieArchetypeSphericalBall.create({
      id: "ball",
      kind: "football",
    }));
    const [shape] = model.shapes();
    if (shape?.kind !== "sphere") throw new Error("Expected a football sphere");
    const crown: IAutoMovieVector3 = performer.rest[AutoMovieCoreBoneIndex.head]!;
    const centre: IAutoMovieVector3 = { x: crown.x, y: crown.y, z: crown.z + 0.25 };
    const ball: IAutoMovieMotionHumanProp = {
      subject: "ball",
      frame: {
        position: AutoMovieCoreVector3.subtract(centre, shape.transform.position),
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      points: {},
      affordances: model.affordances,
      shapes: model.shapes(),
      body: model.body,
    };
    return requireMotionValue(planHeader(
      motionActionContext<IAutoMovieMotionHumanHeader.IParams>(
        performer,
        { ball: "ball", impact: 0.4, recovery: 0.5, ...params },
        { props: [ball] },
      ),
    ));
  }

  test("heads the ball without sending it when no launch speed is given", async (): Promise<void> => {
    const prepared: IAutoMovieMotionHumanPrepared = await head({});
    assert.deepEqual(prepared.launches, []);
    const stroke: IAutoMovieMotionEvent | undefined = prepared.events.find(
      ({ name }: IAutoMovieMotionEvent): boolean => name === "stroke",
    );
    assert.ok(stroke !== undefined && nclose(stroke.time, 0.4), "the contact falls on the authored impact second");
    assert.equal(prepared.decisive, "stroke");
  });

  test("sends the ball at the contact second with the authored level speed and lift", async (): Promise<void> => {
    const prepared: IAutoMovieMotionHumanPrepared = await head({ speed: 8, lift: 0.5 });
    assert.equal(prepared.launches.length, 1);
    const launch: IAutoMovieMotionPropLaunch = prepared.launches[0]!;
    assert.equal(launch.prop, "ball");
    assert.ok(nclose(launch.time, 0.4), "the ball leaves at the contact second");
    // The level line is a unit horizontal direction, so the horizontal speed
    // is the authored speed and the vertical component is the authored lift.
    assert.ok(nclose(Math.hypot(launch.velocity.x, launch.velocity.z), 8), "the horizontal speed is the authored speed");
    assert.ok(nclose(launch.velocity.y, 0.5), "the vertical speed is the authored lift");
  });
});
