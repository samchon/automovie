import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBalance,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A standing performer moves the forearm onto a vertical wall 12 mm beyond
 * its entry point while both soles stay planted.
 *
 * Scenarios:
 * 1. The displayed forearm reaches the wall to 5 mm, both soles stay at
 *    their entry points, and the centre of mass projects inside the soles and
 *    forearm contact hull. Sampling the held brace in reverse is repeatable.
 * 2. The keyed part retains the wall's window and opening/closing events,
 *    and the older stance overload still places both feet on the ground.
 * 3. A gap in all contacts, duplicate posture instants and a reversed
 *    contact window report their exact public refusal axes.
 */
export async function test_motions_authoring_base_keyed_support(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "brace", length: 1, still: true },
      { name: "hold", length: 1, still: true },
    ],
  });
  const { regions, sockets } = body.surfaces;
  const left = surface(body, sockets.soleLeft);
  const right = surface(body, sockets.soleRight);
  const forearm = surface(body, regions.forearmLeft);
  const leftEntry = left(context.entry.pose).point;
  const rightEntry = right(context.entry.pose).point;
  const armEntry = forearm(context.entry.pose);
  const wallNormal = AutoMovieEngineVector3.normalize({
    x: -armEntry.normal.x,
    y: 0,
    z: -armEntry.normal.z,
  });
  const wallPoint = AutoMovieEngineVector3.subtract(
    armEntry.point,
    AutoMovieEngineVector3.scale(wallNormal, 0.012),
  );
  const feet: readonly IAutoMovieMotionHumanBase.ISupportContact<
    "start" | "brace" | "hold" | "end"
  >[] = [
    { effector: { type: "foot", side: "left" }, target: plane(leftEntry, UP) },
    { effector: { type: "foot", side: "right" }, target: plane(rightEntry, UP) },
  ];
  const base = AutoMovieMotionHumanBase.support(context, {
    phases,
    contacts: [
      ...feet,
      {
        effector: { type: "forearm", side: "left" },
        target: plane(wallPoint, wallNormal),
      },
    ],
    balance: "static",
    ends: "leaning",
  });
  TestValidator.equals(
    "forearm contact bears for the full brace",
    base.contacts.find((contact) => contact.part === "leftLowerArm"),
    {
      part: "leftLowerArm",
      region: "forearmLeft",
      kind: "bear",
      start: 0,
      end: 1,
      support: { kind: "ground" },
    },
  );
  TestValidator.equals(
    "named contact instants are local seconds",
    base.events.filter(({ name }) => name.startsWith("support3.")),
    [
      { name: "support3.start", time: 0 },
      { name: "support3.end", time: 2 },
    ],
  );
  TestValidator.equals("authored ending base", base.ends?.kind, "leaning");

  const plan = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const supports = AutoMovieMotionHumanBalance.prepareSupport(context);
  const centre = AutoMovieMotionHumanBalance.prepareCentre(context);
  const hull = AutoMovieEngineMath.prepareConvexHull2D();
  for (const time of [1.5, 0.25]) {
    const posture = read(time, [], undefined, context.entry.posture);
    const pose = display(posture);
    const arm = forearm(pose);
    TestValidator.predicate(
      "forearm meets the vertical wall",
      vclose(arm.point, wallPoint, 0.005),
    );
    TestValidator.predicate("both sole points remain planted",
      vclose(left(pose).point, leftEntry, 0.005) &&
      vclose(right(pose).point, rightEntry, 0.005),
    );
    const polygon = hull([...supports({ posture }).points, wallPoint]);
    TestValidator.predicate(
      "centre of mass lies over the supports",
      AutoMovieEngineMath.preparePointInHull(polygon)(
        centre({ posture }).centre,
      ),
    );
  }

  const legacy = AutoMovieMotionHumanBase.support(context, {
    stances: [
      {
        contacts: [
          { part: "leftFoot", kind: "bear" },
          { part: "rightFoot", kind: "bear" },
        ],
        duration: 0.5,
        event: "stood",
      },
    ],
  });
  TestValidator.predicate("legacy stance emits both ground contacts",
    (["leftFoot", "rightFoot"] as const).every((part) =>
      legacy.contacts.some((contact) =>
        contact.part === part && contact.support.kind === "ground",
      ),
    ),
  );
  TestValidator.equals(
    "legacy stance arrives at its own end",
    legacy.events.find(({ name }) => name === "stood")?.time,
    legacy.end,
  );

  TestValidator.equals(
    "missing support interval",
    refusal(() =>
      AutoMovieMotionHumanBase.support(context, {
        phases,
        contacts: [{ ...feet[0]!, end: "hold" }],
      }),
    ),
    ["parameter", "contacts"],
  );
  const preference = { yaw: 0, pitch: 0, roll: 0, lift: 0, joints: {} };
  TestValidator.equals(
    "duplicate instant",
    refusal(() =>
      AutoMovieMotionHumanBase.support(context, {
        phases,
        contacts: feet,
        keys: [
          { time: "hold", posture: preference },
          { time: "hold", posture: preference },
        ],
      }),
    ),
    ["parameter", "keys[1].time"],
  );
  TestValidator.equals(
    "reversed contact window",
    refusal(() =>
      AutoMovieMotionHumanBase.support(context, {
        phases,
        contacts: [{ ...feet[0]!, start: "hold", end: "start" }],
      }),
    ),
    ["parameter", "contacts[0].end"],
  );
}

function surface(
  body: IAutoMovieMotionHumanBody,
  frame: IAutoMovieHumanoidSurfaces.IFrame,
): (pose: IAutoMoviePose) => IAutoMovieHumanoidSurfaces.IPlaceResult {
  const read = body.poseResolution.prepareBones([frame.bone]);
  const place = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
    frame,
  );
  const index = AutoMovieEngineBoneIndex[frame.bone];
  return (pose: IAutoMoviePose) => place(read.map(pose)[index]!);
}

function plane(
  position: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: {
      position,
      rotation: AutoMovieEngineMath.rotationBetween(UP, normal),
    },
  };
}

function refusal(run: () => unknown): readonly (string | undefined)[] {
  const error = captureRefusal(AutoMovieMotionHumanRefusal, run);
  return [error?.kind, error?.axis];
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
