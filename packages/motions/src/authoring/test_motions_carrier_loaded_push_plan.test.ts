import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedProp,
  IAutoMovieMotionHumanProp,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanCarrier,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionCoveringArray } from "../../../../tooling/test-runner/src/support/motions/motionCoveringArray";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Pin the footsteps, carrier course, handle windows and exit of one loaded leg.
 *
 * Scenarios:
 *
 * 1. Push and pull legs enter with one or two hands on the named handles and
 *    stop at the closing footfall. The carrier's world track ends there too.
 * 2. Selected handles stay gripped through a fixed 0.25 s stop. The release opens
 *    cuts to standing or walking. Retention keeps the first hand's grip.
 * 3. With zero resistance and no settle, the moving carrier reaches its
 *    stop and releases at the same instant. The seed replays its cues.
 * 4. A force of -0.01 N refuses beside the admitted zero-resistance leg.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios describe the carrier's travel and exit, including the immediate release and resistance boundary.
 * @evidence contracts/development/testing.md#behavioral-verification The cart row and the general push and pull template prepare a loaded carrier through their public entry points.
 * @evidence contracts/development/testing.md#independent-expectations The fixture checks displayed entry contacts against the authored material sites and supplies its own settle, retention and resistance expectations.
 */
export async function test_motions_carrier_loaded_push_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const prop: IAutoMovieMotionHumanProp = gripBar(body);
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const settle: number = 0.25;
  const tolerance: number = 1e-9;
  const cases: Record<string, string>[] = motionCoveringArray(
    {
      direction: ["push", "pull"],
      handles: ["single", "pair"],
      finish: ["release", "retain"],
    },
    2,
  );
  for (const row of cases) {
    const pull: boolean = row.direction === "pull";
    const retain: boolean = row.finish === "retain";
    const travel: number = pull ? -0.24 : 0.24;
    const params: AutoMovieMotionHumanCarrier.IParams = {
      carrier: prop.subject,
      direction: pull ? "pull" : "push",
      handles:
        row.handles === "single"
          ? [{ side: "right", site: "rightHandle" }]
          : [
              { side: "left", site: "leftHandle" },
              { side: "right", site: "rightHandle" },
            ],
      resistance: { type: "weight", coefficient: 0.02, load: 12 },
      to: { x: 0, y: 0, z: travel },
      arrival: {
        position: { ...prop.frame.position, z: prop.frame.position.z + travel },
        rotation: prop.frame.rotation,
      },
      settle,
      retain,
    };
    const motion: IAutoMovieMotionHumanPrepared = plan(params);
    const roll: number = time(motion, "roll");
    const stop: number = time(motion, "stop");
    const footfall: number = Math.max(
      ...motion.events
        .filter(({ name }) => /^(left|right)HeelStrike\d+$/.test(name))
        .map(({ time }) => time),
    );
    TestValidator.equals("decisive stop", motion.decisive, "stop");
    TestValidator.predicate(
      "roll at entry and stop on the closing footfall",
      nclose(roll, 0, tolerance) &&
        stop > roll &&
        nclose(stop, footfall, tolerance),
    );
    TestValidator.predicate(
      "the authored settle follows the stop",
      nclose(motion.end - stop, settle, tolerance),
    );
    const course: IAutoMovieMotionHumanPreparedProp[] = motion.tracks.filter(
      (track): track is IAutoMovieMotionHumanPreparedProp =>
        track.type === "prop" && track.prop === prop.subject,
    );
    TestValidator.equals("one carrier course", course.length, 1);
    TestValidator.predicate(
      "the carrier uses the roll and stop in world space",
      course[0]!.input === undefined &&
        nclose(course[0]!.start, 0, tolerance) &&
        nclose(course[0]!.end, stop, tolerance),
    );
    const contacts: readonly IAutoMovieMotionHumanPreparedContact[] =
      motion.contacts.filter(({ kind }) => kind === "grip");
    TestValidator.equals(
      "each selected hand grips its named site",
      contacts.map(({ part, support }) => ({
        part,
        site: support.kind === "prop" ? support.point : null,
        subject: support.kind === "prop" ? support.subject : null,
      })),
      params.handles.map(({ side, site }) => ({
        part: `${side}Hand` as const,
        site,
        subject: prop.subject,
      })),
    );
    TestValidator.predicate(
      "the grip covers the walk and the settle",
      contacts.every(
        ({ start, end }) =>
          nclose(start, 0, tolerance) && nclose(end, 1, tolerance),
      ),
    );
    TestValidator.equals(
      "only retention leaves the designated holding hand",
      motion.holds.map(({ prop, side }) => ({ prop, side })),
      retain ? [{ prop: prop.subject, side: params.handles[0]!.side }] : [],
    );
    TestValidator.equals(
      "stand cut opens at the admitted exit",
      motion.interrupts.stand?.map(({ window, keep }) => ({
        start: window.start,
        keep,
      })),
      [
        {
          start: retain ? "stop" : "release",
          keep: retain ? ["grip"] : undefined,
        },
      ],
    );
    if (retain) {
      TestValidator.predicate(
        "retention omits release and the walk cut",
        motion.interrupts.walk === undefined &&
          motion.events.every(({ name }) => name !== "release"),
      );
    } else {
      TestValidator.predicate(
        "release follows the full settle",
        nclose(time(motion, "release"), stop + settle, tolerance),
      );
      TestValidator.equals(
        "walk cut opens after release",
        motion.interrupts.walk?.[0]?.window.start,
        "release",
      );
    }
  }

  const boundary: AutoMovieMotionHumanCarrier.IParams = {
    carrier: prop.subject,
    direction: "push",
    handles: [{ side: "right", site: "rightHandle" }],
    resistance: { type: "force", newtons: 0 },
    to: { x: 0, y: 0, z: 0.24 },
    arrival: {
      position: { ...prop.frame.position, z: prop.frame.position.z + 0.24 },
      rotation: prop.frame.rotation,
    },
  };
  const first: IAutoMovieMotionHumanPrepared = plan(boundary);
  const second: IAutoMovieMotionHumanPrepared = plan(boundary);
  const stop: number = time(first, "stop");
  TestValidator.predicate(
    "with no settle, the advancing carrier stops and releases at the action end",
    stop > 0 &&
      nclose(stop, first.end, tolerance) &&
      nclose(time(first, "release"), stop, tolerance),
  );
  for (const event of ["release", "stop", "roll"])
    TestValidator.predicate(
      `${event} replays with the same seed`,
      nclose(time(first, event), time(second, event), tolerance),
    );
  const invalid: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => plan({ ...boundary, resistance: { type: "force", newtons: -0.01 } }),
  );
  TestValidator.predicate(
    "negative force refuses with a zero lower bound",
    invalid?.kind === "parameter" &&
      invalid.axis === "resistance" &&
      invalid.feasible?.kind === "range" &&
      invalid.feasible.minimum !== null &&
      nclose(invalid.feasible.minimum, 0, tolerance),
  );

  /** Prepare the public template against one fixed carrier and seed. */
  function plan(
    params: AutoMovieMotionHumanCarrier.IParams,
  ): IAutoMovieMotionHumanPrepared {
    const standing = motionActionContext(body, params, {
      props: [prop],
      seed: "carrier-plan",
    });
    const posture: IAutoMovieMotionHumanPosture = {
      ...standing.entry.posture,
      joints: { ...standing.entry.posture.joints },
      limbs: {},
    };
    const grips = params.handles.map(({ side, site }) => ({
      side,
      site,
      grip: AutoMovieMotionHumanGrip.prepareAt(standing, {
        side,
        target: { type: "site", entity: prop.subject, site },
      })(0),
    }));
    for (const { side, grip } of grips) {
      posture.limbs[`${side}Arm`] = { ...grip.goal, planted: true };
      Object.assign(posture.joints, grip.closure.joints);
    }
    const pose: IAutoMoviePose = display(posture);
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);
    const point: ReturnType<typeof AutoMovieEngineRigidTransform.preparePoint> =
      AutoMovieEngineRigidTransform.preparePoint(prop.frame);
    for (const { side, site, grip } of grips) {
      const hand: IAutoMovieResolvedBone =
        bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
      const actual: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        hand.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          hand.worldRotation,
          grip.goal.contact!,
        ),
      );
      const expected: IAutoMovieVector3 = point(
        prop.affordances!.find(({ id }) => id === site)!.frame.translation,
      );
      const gap: number = AutoMovieEngineVector3.distance(actual, expected);
      TestValidator.predicate(
        `${side} entry grip is on ${site} (${gap} m)`,
        gap <= AutoMovieEngineFilmTolerance.SITE,
      );
    }
    const context = {
      ...standing,
      entry: { ...standing.entry, posture, pose },
    };
    return params.direction === "push"
      ? AutoMovieMotionHumanCarrier.pushCart(context)
      : AutoMovieMotionHumanCarrier.push(context);
  }
}

/** Read the named event in action seconds. */
function time(motion: IAutoMovieMotionHumanPrepared, name: string): number {
  return motion.events.find((event) => event.name === name)!.time;
}

/** Place a transverse handle in front of each shoulder on a rigid carrier. */
function gripBar(body: IAutoMovieMotionHumanBody): IAutoMovieMotionHumanProp {
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  // The thumb-facing axes point toward the midpoint from opposite sides.
  const left: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 0,
    y: 1,
    z: 0,
  })(180);
  const radius: number = 0.018;
  const width: number = body.measure.shoulderHalfWidth;
  const affordances: IAutoMovieAffordance[] = (["left", "right"] as const).map(
    (side): IAutoMovieAffordance => ({
      id: `${side}Handle`,
      kind: "bar",
      aperture: 2 * radius,
      symmetry: "round",
      extent: null,
      frame: {
        translation: { x: side === "left" ? width : -width, y: 0, z: 0 },
        rotation: side === "left" ? left : rotation,
        scale: { x: 1, y: 1, z: 1 },
      },
    }),
  );
  return {
    subject: "loadedCarrier",
    frame: {
      position: {
        x: 0,
        y: (body.measure.waistHeight + body.measure.shoulderHeight) / 2,
        z: 0.36,
      },
      rotation,
    },
    body: { mass: 20, centerOfMass: null },
    affordances,
    points: {},
    shapes: [
      {
        id: "bar",
        kind: "capsule",
        material: "steel",
        radius,
        halfLength: width + 0.12,
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
            x: 0,
            y: 0,
            z: 1,
          })(90),
        },
      },
    ],
  };
}
