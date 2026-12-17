import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import { nclose } from "@automovie/config";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanChestTrap,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame, AutoMovieMotionHumanObject } from "../../index";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../test/requireArchetypeFixture";
import { prepareChestTrap } from "./prepareChestTrap";

describe("prepareChestTrap", () => {
  /** A football resting on the sternum's outward normal, with and without an incoming flight. */
  async function trap(): Promise<{
    resting: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanChestTrap>;
    incoming: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanChestTrap>;
  }> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const sternum: IAutoMovieRigidTransform = requireMotionValue(AutoMovieMotionHumanFrame.prepareAt(
      motionActionContext(body, {}),
      { target: { type: "site", site: "sternum" } },
    )(0));
    const normal: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      sternum.rotation,
      { x: 0, y: 1, z: 0 },
    );
    const model = requireArchetypeFixture(AutoMovieArchetypeSphericalBall.create({ kind: "football" }));
    const [shape] = model.shapes();
    if (shape?.kind !== "sphere") throw new Error("Expected a football sphere");
    const centre: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(sternum.position, normal, shape.radius);
    const ball = AutoMovieMotionHumanObject.prop(
      "ball",
      model,
      { at: AutoMovieCoreVector3.subtract(centre, shape.transform.position), yaw: 0 },
    );
    const params: IAutoMovieMotionHumanChestTrap = {
      ball: ball.subject,
      point: sternum.position,
      impact: 0.5,
      recovery: 0.25,
    };
    const resting: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanChestTrap> =
      motionActionContext(body, params, { props: [ball] });
    // At 1 m/s along the inward normal from 0.5 m out, the ball meets the chest at 0.5 s.
    const launch: IAutoMovieMotionPropLaunch = {
      prop: ball.subject,
      time: 0,
      point: AutoMovieCoreVector3.addScaled(ball.frame.position, normal, params.impact),
      velocity: AutoMovieCoreVector3.scale(normal, -1),
    };
    const frame = (time: number): IAutoMovieRigidTransform => ({
      ...ball.frame,
      position: AutoMovieCoreVector3.addScaled(launch.point, launch.velocity, time),
    });
    const incoming: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanChestTrap> = {
      ...resting,
      prop: (subject: string): IAutoMovieMotionHumanPropReader => ({
        ...resting.prop(subject),
        flightApproach: (time: number, before: number): ReturnType<NonNullable<IAutoMovieMotionHumanPropReader["flightApproach"]>> => ({
          success: true,
          value: { launch, frame: frame(time), before: frame(before), sample: frame },
        }),
      }),
    };
    return { resting, incoming };
  }

  test("deflects the incoming ball once over the admitted lean at the trap second", async (): Promise<void> => {
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareChestTrap((await trap()).incoming));
    assert.equal(plan.launches.length, 1);
    assert.equal(plan.launches[0]!.prop, "ball");
    assert.ok(nclose(plan.launches[0]!.time, 0.5), "the deflection falls on the authored impact second");
    const relax = plan.events.find(({ name }) => name === "relax");
    assert.ok(relax !== undefined && nclose(relax.time, 0.75), "the recovery follows the impact");
    assert.equal(plan.decisive, "trap");
  });

  test("keeps the planted lean and reports the deflection when no ball arrives", async (): Promise<void> => {
    const refused: ReturnType<typeof prepareChestTrap> = prepareChestTrap((await trap()).resting);
    const finding: ReturnType<typeof readMotionFinding> = readMotionFinding(refused);
    assert.deepEqual([finding.kind, finding.axis], ["reach", "time"]);
    assert.ok(refused.value !== null, "the entered footing and lean remain");
    assert.deepEqual(refused.value.launches, []);
    for (const foot of ["leftFoot", "rightFoot"] as const)
      assert.ok(
        refused.value.contacts.some(({ part, support }) => part === foot && support.kind === "ground"),
        `${foot} stays planted`,
      );
  });
});
