import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFasten,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanDressing,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../../../tooling/test-runner/src/support/motions/assertTakeClean";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { testAffordance } from "../../../../tooling/test-runner/src/support/motions/testAffordance";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { ZERO } from "../internal/reference-frames/ZERO";

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
/**
 * Buttoning and zipping place the pinch, drive and release on one clock.
 *
 * Scenarios:
 *
 * 1. The default closes a button and `open` takes it back through the hole.
 * 2. A zip opens to its upper stop and closes to its lower stop. An explicit
 *    travel ends partway along the same slider.
 * 3. Each take keeps the declared pinch for the 0.45 s stroke, releases at
 *    the decisive event, and passes the take verdicts.
 */
export async function test_motions_dressing_fasten_take(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const performer: IAutoMovieMotionHumanPerformer = {
    subject: "actor",
    body,
    at: ZERO,
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const ready: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject(
    performer.subject,
  ).play({ name: "readyFastener", template: readyHand, params: {} });
  const setup: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "fasten-take",
      performers: [performer],
      composition: ready.node,
    });
  const approach: IAutoMoviePose = setup.pose(performer.subject)(setup.end);
  const rows: readonly ICase[] = [
    { name: "button", from: 0, to: STROKE },
    { name: "button", direction: "open", from: STROKE, to: 0 },
    { name: "zip", direction: "open", from: 0, to: STROKE },
    { name: "zip", direction: "close", from: STROKE, to: 0 },
    { name: "zip", direction: "open", from: 0, to: 0.018, travel: 0.018 },
  ];
  for (const row of rows) {
    const fastener: IAutoMovieMotionHumanFasten["fastener"] =
      row.name === "button"
        ? { type: "button", button: site("thumb"), opening: site("opening") }
        : {
            type: "zip",
            pull: [site("thumb"), site("index")],
            articulation: "slider",
            ...(row.travel === undefined ? {} : { travel: row.travel }),
          };
    const params: IAutoMovieMotionHumanFasten = {
      fastener,
      duration: DURATION,
      ...(row.direction === undefined ? {} : { direction: row.direction }),
    };
    const take: AutoMovieMotionHumanPerformance =
      new AutoMovieMotionHumanPerformance({
        seed: "fasten-take",
        performers: [performer],
        props: [fixture(body, approach, row)],
        composition: ready.play({
          name: row.name,
          template: AutoMovieMotionHumanDressing.fasten,
          params,
        }).node,
      });
    const label: string = `${row.name} ${row.direction ?? "close"} to ${row.to}`;
    const segment: IAutoMovieMotionHumanSegment = take
      .segments(performer.subject)
      .find((candidate: IAutoMovieMotionHumanSegment) => candidate.name === row.name)!;
    const { motion, offset }: IAutoMovieMotionHumanSegment = segment;
    const stroke: number = eventTime(motion, "stroke");
    const release: number = eventTime(motion, "relax");
    TestValidator.equals(
      `${label} decisive event`,
      motion.decisive,
      "fastened",
    );
    TestValidator.predicate(
      `${label} phases and events on the stroke clock`,
      stroke > 0 &&
        release < motion.end &&
        nclose(eventTime(motion, "pinched"), stroke) &&
        nclose(release - stroke, DURATION) &&
        nclose(eventTime(motion, "fastened"), release) &&
        nclose(take.end, offset + motion.end),
    );
    const grip: readonly IAutoMovieMotionHumanPreparedContact[] =
      motion.contacts.filter((contact) => contact.kind === "grip");
    TestValidator.equals(
      `${label} working pads`,
      grip.map((c) => c.region),
      ["thumbPadRight", "indexPadRight"],
    );
    TestValidator.predicate(
      `${label} grip window on the fixture`,
      grip.every((contact) =>
        contact.part === "rightHand" &&
        contact.support.kind === "prop" &&
        contact.support.subject === FIXTURE &&
        contact.support.carries === false &&
        nclose(contact.start * motion.end, stroke) &&
        nclose(contact.end * motion.end, release),
      ),
    );
    const state: ReturnType<AutoMovieMotionHumanPerformance["state"]> =
      take.state(FIXTURE);
    TestValidator.predicate(
      `${label} slider endpoints and retained travel`,
      nclose(state(offset + stroke).slider!, row.from) &&
        nclose(state(offset + release).slider!, row.to) &&
        nclose(state(take.end).slider!, row.to),
    );
    assertTakeClean(label, take);
  }
}
const FIXTURE: string = "fastener";
const STROKE: number = 0.026;
const RADIUS: number = 0.004;

const DURATION: number = 0.45;

interface ICase {
  name: "button" | "zip";
  direction?: "open" | "close";
  from: number;
  to: number;
  travel?: number;
}

/** A bent arm gives the fixture room for the straight stroke. */
function readyHand(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPrepared {
  const phases: IAutoMovieMotionHumanPhases<"start" | "ready" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "ready", length: 1, fixed: true, event: false }],
    });
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanPose.keys(context, {
        phases,
        channels: ["rightArm", "rightHand"],
        keys: [
          { time: "start", posture },
          {
            time: "end",
            posture: {
              ...posture,
              joints: {
                ...posture.joints,
                rightUpperArm: [35, 22, 0],
                rightLowerArm: [75, 0, 0],
                rightIndexProximal: [60, 0, 0],
                rightIndexIntermediate: [70, 0, 0],
                rightIndexDistal: [30, 0, 0],
                rightThumbProximal: [30, 0, 0],
                rightThumbDistal: [25, 0, 0],
              },
            },
          },
        ],
      }),
    ],
  });
}

/** Stage the button or pull beside the ready hand. */
function fixture(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  row: ICase,
): IAutoMovieMotionHumanProp {
  const thumb: IAutoMovieMotionHumanHand.IFrame =
    AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "thumbPad")(
      pose,
    );
  const index: IAutoMovieMotionHumanHand.IFrame =
    AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "indexPad")(
      pose,
    );
  const middle: IAutoMovieVector3 = {
    x: AutoMovieEngineMath.midpoint(thumb.point.x, index.point.x),
    y: AutoMovieEngineMath.midpoint(thumb.point.y, index.point.y),
    z: AutoMovieEngineMath.midpoint(thumb.point.z, index.point.z),
  };
  const centre: IAutoMovieVector3 = { ...middle, z: middle.z + 0.025 };
  const wrist: IAutoMovieVector3 = body.poseResolution.prepareBones(["rightHand"])
    .map(pose)[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    row.name === "button"
      ? AutoMovieEngineVector3.subtract(wrist, centre)
      : index.normal,
  );
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const hardware: IAutoMoviePhysicalShape =
    row.name === "button"
      ? {
          id: "hardware",
          kind: "sphere",
          material: "steel",
          radius: RADIUS,
          transform: { position: centre, rotation },
        }
      : {
          id: "hardware",
          kind: "box",
          material: "steel",
          halfExtents: { x: 0.003, y: RADIUS, z: 0.003 },
          transform: {
            position: centre,
            rotation: AutoMovieEngineMath.rotationBetween(UP, normal),
          },
        };
  const affordances: readonly IAutoMovieAffordance[] = [
    testAffordance("slider", "slider", ZERO, rotation, {
      travel: STROKE,
      parts: [hardware.id],
    }),
    testAffordance(
      "thumb",
      "surface",
      AutoMovieEngineVector3.addScaled(centre, normal, RADIUS),
      AutoMovieEngineMath.rotationBetween(UP, normal),
      { rides: "slider" },
    ),
    row.name === "button"
      ? testAffordance(
          "opening",
          "circular-aperture",
          shift(centre, STROKE / 2),
          AutoMovieEngineMath.rotationBetween(UP, X),
          { radius: 0.006 },
        )
      : testAffordance(
          "index",
          "surface",
          AutoMovieEngineVector3.addScaled(centre, normal, -RADIUS),
          AutoMovieEngineMath.rotationBetween(
            UP,
            AutoMovieEngineVector3.scale(normal, -1),
          ),
          { rides: "slider" },
        ),
  ];
  return {
    subject: FIXTURE,
    frame: { position: ZERO, rotation },
    points: {},
    fixed: true,
    affordances,
    shapes: [hardware],
    tracks: [
      { articulation: "slider", start: 0, duration: 0, travel: () => row.from },
    ],
    articulate: ({ slider = 0 }): IAutoMovieMotionHumanProp.IPosed => ({
      affordances: affordances.map((affordance): IAutoMovieAffordance => {
        if (affordance.rides !== "slider") return affordance;
        return {
          ...affordance,
          frame: {
            ...affordance.frame,
            translation: shift(affordance.frame.translation, slider),
          },
        };
      }),
      shapes: [
        {
          ...hardware,
          transform: { ...hardware.transform, position: shift(centre, slider) },
        },
      ],
    }),
  };
}

function shift(point: IAutoMovieVector3, travel: number): IAutoMovieVector3 {
  return AutoMovieEngineVector3.addScaled(point, X, travel);
}

function site(id: string): IAutoMovieMotionFrameTargetSite {
  return { type: "site", entity: FIXTURE, site: id };
}

function eventTime(motion: IAutoMovieMotionHumanPrepared, name: string): number {
  return motion.events.find(
    (event: IAutoMovieMotionEvent) => event.name === name,
  )!.time;
}
