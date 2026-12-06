import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanApparatus,
  AutoMovieMotionHumanFlight,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Compose the rope release and landing without changing their authored clock.
 *
 * Scenarios:
 * 1. The two rope grips end at release and the landing retains both plants.
 * 2. A window that ends before the same landing settles refuses.
 */
export async function test_motions_exercise_rope_swing_template_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const neutral: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const hips: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(neutral, {
    target: { type: "link", link: "hips" },
  })(0).position;
  const pivot: IAutoMovieVector3 = {
    x: hips.x + 0.8,
    y: hips.y + 2,
    z: hips.z,
  };
  const radius: number = Math.hypot(0.8, 2);
  const gravity: number = AutoMovieEngineGravity.STANDARD;
  const speed: number = radius * Math.atan(0.8 / 2) * Math.sqrt(gravity / radius);
  const restHip: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const anchor: IAutoMovieMotionFrameTargetWorld = world(pivot);
  const landing: IAutoMovieMotionFrameTargetWorld = world({
    x: pivot.x + speed * Math.sqrt(0.5 / gravity) - restHip.z - body.upright.lean,
    y: pivot.y - radius - 0.25 - (restHip.y - 0.005),
    z: hips.z + restHip.x,
  });
  const timing: IAutoMovieMotionHumanFlight.ISwung = AutoMovieMotionHumanFlight.swung(
    neutral,
    { anchor, landing },
  );
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    neutral.entry.pose,
  );
  function palm(side: "palmLeft" | "palmRight"): IAutoMovieVector3 {
    const frame = body.surfaces.regions[side];
    return AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(frame)(
      bones[AutoMovieEngineBoneIndex[frame.bone]]!,
    );
  }
  const left: IAutoMovieVector3 = palm("palmLeft");
  const right: IAutoMovieVector3 = palm("palmRight");
  const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(right, left);
  const rope: IAutoMovieMotionHumanProp = {
    subject: "rope",
    points: {},
    frame: anchor.transform,
    affordances: [
      {
        kind: "bar",
        id: "grip",
        extent: null,
        length: AutoMovieEngineVector3.length(span),
        frame: {
          translation: AutoMovieEngineVector3.subtract(
            AutoMovieEngineVector3.prepareLerp(left, right)(0.5),
            pivot,
          ),
          rotation: AutoMovieEngineMath.rotationBetween(
            { x: 1, y: 0, z: 0 },
            span,
          ),
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    ],
  };
  const params: AutoMovieMotionHumanApparatus.IRopeSwing = {
    anchor,
    landing,
    rope: { type: "site", entity: rope.subject, site: "grip" },
    release: timing.release,
    seconds: timing.duration,
  };
  const context = motionActionContext(body, params, { props: [rope] });
  const plan: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanApparatus.ropeSwing(
    context,
  );
  assert.equal(plan.decisive, "release");
  assert.equal(
    plan.events.find(({ name }) => name === "release")?.time,
    params.release,
  );
  assert.equal(
    plan.events.find(({ name }) => name === "relax")?.time,
    params.seconds,
  );
  assert.deepEqual(
    plan.contacts.map(({ part, kind }) => [part, kind]),
    [
      ["leftHand", "grip"],
      ["rightHand", "grip"],
      ["leftFoot", "plant"],
      ["rightFoot", "plant"],
    ],
  );
  assert.ok(nclose(plan.contacts[0]!.end * plan.end, params.release));
  assert.equal(plan.contacts[2]!.end, 1);
  assert.deepEqual(plan.interrupts.stand?.[0]?.keep, ["stanceFoot"]);
  assert.equal(
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanApparatus.ropeSwing({
        ...context,
        params: { ...params, seconds: timing.touchdown },
      }),
    )?.axis,
    "end",
  );
}

/** A world target with a level frame. */
function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: { position, rotation: AutoMovieEngineQuaternion.identity() },
  };
}
