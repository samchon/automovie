import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A staged sphere's first contact with a stationary ordinary prop.
 *
 * Scenarios:
 *
 * 1. A shallow pass touches between 0 and 1/30 s while both grid ends are clear.
 * 2. A head-on pass enters at the usual first contact of two half-metre spheres.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the short contact blind spot and the ordinary first entry.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the first contact through the public performance's flight record.
 * @evidence contracts/development/testing.md#independent-expectations Sphere centres first meet at unit separation. Initial vertical velocity compensates gravity exactly at the expected second.
 */
export async function test_motions_perform_external_sphere_contact(): Promise<void> {
  const actor: IAutoMovieMotionHumanPerformer = {
    subject: "actor",
    body: await humanFixtureBody("m-average"),
    at: { x: 0, y: 0, z: -5 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const local: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const ball: IAutoMovieMotionHumanProp = {
    subject: "ball",
    frame: local,
    points: {},
  };
  const target: IAutoMovieMotionHumanProp = {
    subject: "target",
    frame: { ...local, position: { x: 0, y: 2, z: 0 } },
    points: {},
    fixed: true,
    shapes: [
      {
        kind: "sphere",
        id: "target-surface",
        material: "solid",
        radius: 0.5,
        transform: local,
      },
    ],
  };
  function flight(
    point: IAutoMovieVector3,
    speed: number,
    expected: number,
  ): IAutoMovieMotionHumanPropFlight.IFlight {
    const launch: IAutoMovieMotionPropLaunch = {
      prop: ball.subject,
      time: 0,
      point,
      velocity: { x: speed, y: (9.80665 * expected) / 2, z: 0 },
      sphere: { centre: local.position, radius: 0.5 },
    };
    const composition = AutoMovieMotionHumanChain.subject(actor.subject)
      .play<ILaunch>({
        name: "externalSphereContact",
        template: launchSphere,
        params: { launch },
      }).node;
    return new AutoMovieMotionHumanPerformance({
      seed: "external-sphere-contact",
      performers: [actor],
      props: [ball, target],
      composition,
    }).flights(ball.subject)[0]!;
  }

  const short: number = (1 - Math.sqrt(1 - 0.99 ** 2)) / 100;
  for (const [title, point, speed, expected, tolerance] of [
    ["between grid steps", { x: -1, y: 2.99, z: 0 }, 100, short, 1e-6],
    ["head-on", { x: -7, y: 2, z: 0 }, 10, 0.6, 1e-9],
  ] as const) {
    const shown: IAutoMovieMotionHumanPropFlight.IFlight = flight(
      point,
      speed,
      expected,
    );
    TestValidator.predicate(
      title,
      shown.contact?.struck.kind === "prop" &&
        shown.contact.struck.subject === target.subject &&
        nclose(shown.end - shown.launch, expected, tolerance),
    );
  }
}

interface ILaunch {
  readonly launch: IAutoMovieMotionPropLaunch;
}

function launchSphere(
  context: IAutoMovieMotionHumanActionContext<ILaunch>,
): IAutoMovieMotionHumanPrepared {
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "flight", length: 1, fixed: true, event: false }],
  });
  const base = AutoMovieMotionHumanBase.entered(context, { phases });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: { ...base, launches: [context.params.launch] },
    parts: [],
  });
}
