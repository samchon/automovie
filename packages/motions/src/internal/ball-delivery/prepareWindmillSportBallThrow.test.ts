import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../test/requireArchetypeFixture";
import type { IWindmillSportBallThrow } from "./prepare-windmill-sport-ball-throw/IWindmillSportBallThrow";
import { prepareWindmillSportBallThrow } from "./prepareWindmillSportBallThrow";

test("a windmill pitch retains the planted stride but withholds the release when elevation fails", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const model: NonNullable<
    Extract<ReturnType<typeof AutoMovieArchetypeSphericalBall.create>, { success: true }>["value"]
  > = requireArchetypeFixture(AutoMovieArchetypeSphericalBall.create({ id: "ball", kind: "tennis" }));
  const ball: IAutoMovieMotionHumanProp = {
    subject: "ball",
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
    shapes: model.shapes(),
    body: model.body,
  };
  function pitch(height: number): ReturnType<typeof prepareWindmillSportBallThrow> {
    const params: IWindmillSportBallThrow = {
      side: "right", ball: "ball", stride: 0.28, target: { x: 0, y: height, z: 5 },
    };
    return prepareWindmillSportBallThrow(motionActionContext(body, params, {
      seed: "windmill",
      holds: { right: "ball" },
      carried: { right: { position: { x: 0, y: 0, z: 0.04 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      props: [ball],
    }));
  }
  // A two-degree pitch gains less than 0.18 m in five metres before
  // gravity. A target at twice the standing height cannot be reached.
  const refused: ReturnType<typeof pitch> = pitch(2 * body.measure.stature);
  assert.ok(!refused.success && refused.value !== null);
  assert.equal(readMotionFinding(refused).axis, "aim.elevation");
  assert.equal(refused.value.launches.length, 0);
  assert.equal(refused.value.decisive, undefined);
  assert.deepEqual(refused.value.interrupts, {});
  assert.ok(refused.value.contacts.some((contact: IAutoMovieMotionHumanPreparedContact): boolean =>
    contact.kind === "plant" && contact.part === "leftFoot",
  ));

  const accepted: IAutoMovieMotionHumanPrepared = requireMotionValue(pitch(0.15));
  assert.equal(accepted.decisive, "release");
  assert.equal(accepted.interrupts.any?.[0]?.window.start, "release");
  assert.equal(accepted.launches.length, 1);
  assert.equal(accepted.launches[0]!.prop, "ball");
  assert.ok(accepted.launches[0]!.velocity.z > 0);
});
