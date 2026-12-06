import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedProp,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCarrying,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { ZERO } from "../internal/reference-frames/ZERO";
import { IDENTITY } from "../internal/reference-frames/IDENTITY";

/**
 * The box and level tray share the walk's clock and keep both entry grips.
 *
 * Scenarios:
 *
 * 1. Both rows publish one rigid course from departure to the closing heel
 *    strike, two full-span grip windows and two continuing holds. The stand
 *    cut opens at `arrive` and preserves the grips.
 * 2. An arrival that pitches a box through eight degrees leaves the tray
 *    upright when the same arrival is selected for tray service.
 * 3. The same box with an empty right hand refuses on its right grip site.
 */
export async function test_motions_carrying_rigid_load(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const prop: IAutoMovieMotionHumanProp = load(body);
  const posture: IAutoMovieMotionHumanPosture = gripped(body, prop);
  const to: IAutoMovieVector3 = { x: 0, y: 0, z: 0.24 };
  const arrival: IAutoMovieRigidTransform = {
    position: { ...prop.frame.position, z: prop.frame.position.z + to.z },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
      8,
    ),
  };
  const params: AutoMovieMotionHumanCarrying.IParams = {
    type: "box",
    prop: prop.subject,
    leftSite: "left-handle",
    rightSite: "right-handle",
    to,
    arrival,
  };
  const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCarrying.IParams> =
    motionActionContext(body, params, {
      posture,
      props: [prop],
      holds: { left: prop.subject, right: prop.subject },
    });
  for (const type of ["box", "tray"] as const) {
    const prepare: typeof AutoMovieMotionHumanCarrying.carryBox =
      type === "box"
        ? AutoMovieMotionHumanCarrying.carryBox
        : AutoMovieMotionHumanCarrying.carryTray;
    const motion: IAutoMovieMotionHumanPrepared = prepare(context);
    const courses: IAutoMovieMotionHumanPreparedProp[] = motion.tracks.filter(
      (track): track is IAutoMovieMotionHumanPreparedProp => track.type === "prop",
    );
    TestValidator.equals(
      `${type} course writer`,
      courses.map(({ prop }) => prop),
      [prop.subject],
    );
    const course: IAutoMovieMotionHumanPreparedProp = courses[0]!;
    const arrivalEvent: number | undefined = motion.events.find(
      ({ name }) => name === "arrive",
    )?.time;
    const lastHeelStrike: number | undefined = motion.events.filter(
      ({ name }) => /HeelStrike/.test(name),
    ).at(-1)?.time;
    TestValidator.predicate(
      `${type} arrives at the closing heel strike and ends its course there`,
      arrivalEvent !== undefined &&
        lastHeelStrike !== undefined &&
        course.start === 0 &&
        nclose(course.end, motion.end, 1e-10) &&
        nclose(arrivalEvent, motion.end, 1e-10) &&
        nclose(lastHeelStrike, motion.end, 1e-10),
    );
    TestValidator.equals(
      `${type} grip sites and windows`,
      motion.contacts.flatMap(({ part, kind, start, end, support }) =>
        kind === "grip" && support.kind === "prop"
          ? [[part, support.subject, support.point, start, end]]
          : [],
      ),
      [
        ["leftHand", prop.subject, "left-handle", 0, 1],
        ["rightHand", prop.subject, "right-handle", 0, 1],
      ],
    );
    TestValidator.equals(
      `${type} grips continue`,
      motion.holds.map(({ side, prop, start }) => [side, prop, start]),
      [
        ["left", prop.subject, 0],
        ["right", prop.subject, 0],
      ],
    );
    TestValidator.equals(
      `${type} cut keeps the grip at arrival`,
      motion.interrupts.stand,
      [
        {
          window: { start: "arrive", end: 1 },
          kind: "inertialize",
          entry: 0,
          keep: ["grip"],
        },
      ],
    );
    TestValidator.equals(
      `${type} retains the authored pitch only for the box`,
      course.rotation.coefficients.some(
        (value: number): boolean => Math.abs(value) > 1e-10,
      ),
      type === "box",
    );
  }

  const release: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanCarrying.carryBox({
        ...context,
        entry: { ...context.entry, holds: { left: prop.subject } },
      }),
  );
  TestValidator.predicate(
    "the right grip must already hold the prop",
    release?.kind === "affordance" && release.axis === "holders[1].site",
  );
}

/** Seat the fixture's hands on the handles through the custody command. */
function gripped(
  body: IAutoMovieMotionHumanBody,
  prop: IAutoMovieMotionHumanProp,
): IAutoMovieMotionHumanPosture {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [prop] },
  );
  const phases: IAutoMovieMotionHumanPhases<"start" | "grip" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "grip", length: 1, fixed: true }],
    });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const grips: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanCustody.share(context, {
      phases,
      prop: prop.subject,
      frame: { type: "world", transform: prop.frame },
      path: [{ time: "start", pose: { position: ZERO, rotation: IDENTITY } }],
      holders: [
        { side: "left", site: "left-handle", start: "start" },
        { side: "right", site: "right-handle", start: "start" },
      ],
    });
  const motion: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [grips],
    });
  const frame: IAutoMovieMotionFrameSample = {
    transform: prop.frame,
    velocity: ZERO,
    angularVelocity: ZERO,
    acceleration: ZERO,
  };
  return AutoMovieMotionHumanEvaluator.prepareRead(body, motion)(
    0,
    [frame],
    undefined,
    context.entry.posture,
  );
}

/** A rigid load with two opposed handles whose spacing fits the fixture. */
function load(body: IAutoMovieMotionHumanBody): IAutoMovieMotionHumanProp {
  const halfWidth: number = body.measure.shoulderHalfWidth;
  const diameter: number = 0.036;
  const affordances: IAutoMovieAffordance[] = (["left", "right"] as const).map(
    (side): IAutoMovieAffordance => ({
      id: `${side}-handle`,
      kind: "bar",
      aperture: diameter,
      symmetry: "round",
      extent: null,
      frame: {
        translation: {
          x: side === "left" ? halfWidth : -halfWidth,
          y: 0,
          z: 0,
        },
        rotation: side === "left" ? { x: 0, y: 1, z: 0, w: 0 } : IDENTITY,
        scale: { x: 1, y: 1, z: 1 },
      },
    }),
  );
  return {
    subject: "load",
    frame: {
      position: {
        x: 0,
        y: (body.measure.waistHeight + body.measure.shoulderHeight) / 2,
        z: 0.36,
      },
      rotation: IDENTITY,
    },
    affordances,
    points: {},
    shapes: [
      {
        id: "handles",
        kind: "capsule",
        material: "steel",
        radius: diameter / 2,
        halfLength: halfWidth + 0.12,
        transform: {
          position: ZERO,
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

