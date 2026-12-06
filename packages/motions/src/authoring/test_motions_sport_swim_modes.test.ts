import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSwim,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

const WATER: number = 0.8;
const SAMPLE: number = 1 / 240;

/**
 * A surface swimmer keeps the waterline and continues from its displayed pose.
 *
 * Scenarios:
 *
 * 1. Crawl, tread, backstroke, breaststroke and float keep their authored
 *    neutral cadence for one and two cycles.
 * 2. Surface mode changes continue from the preceding stroke's displayed
 *    endpoint. Tread stands upright and breathes, crawl reaches its breath
 *    clearance, and crawl and backstroke roll into each other at the surface.
 * 3. Two consecutive crawl cycles agree with one continuous two-cycle swim.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines surface stroke clocks, continuity, upright breathing and split-cycle consistency.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares isolated swim commands on a stored rig and feeds each preceding endpoint into the next command. Reads resolved bones at fixed seconds around cuts and cues.
 * @evidence contracts/development/testing.md#independent-expectations Authored periods fix neutral cadence. The water plane is 0.8 m, with mouth clearance of 50 mm in tread and 20 mm at the crawl cue. Split and continuous cycles must agree to 2 mm at sampled bones.
 */
export async function test_motions_sport_swim_modes(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const display: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: {
        root: { x: 0, y: WATER, z: -3 },
        yaw: 25,
        pitch: 0,
        roll: 0,
        joints: body.relaxed,
        limbs: {},
      },
      base: { kind: "immersed" },
      supports: [],
    },
  );

  for (const [stroke, duration] of [
    ["frontCrawl", 1.4],
    ["treadWater", 1],
    ["backstroke", 1.4],
    ["breaststroke", 1.35],
    ["float", 2],
  ] as const) {
    const once = AutoMovieMotionHumanBase.measureSwim(context, {
      stroke,
      water: WATER,
      cycles: 1,
    });
    const twice = AutoMovieMotionHumanBase.measureSwim(context, {
      stroke,
      water: WATER,
      cycles: 2,
    });
    TestValidator.predicate(
      `${stroke} keeps the authored period for one and two cycles`,
      once.success &&
        twice.success &&
        nclose(once.duration, duration, 1e-12) &&
        nclose(twice.duration, 2 * duration, 1e-12),
    );
  }

  for (const [before, firstDuration, after, secondDuration] of [
    ["frontCrawl", 1.4, "treadWater", 1],
    ["treadWater", 1, "float", 2],
    ["backstroke", 1.4, "treadWater", 1],
    ["breaststroke", 1.35, "treadWater", 1],
    ["treadWater", 1, "frontCrawl", 1.4],
    ["frontCrawl", 1.4, "backstroke", 1.4],
    ["backstroke", 1.4, "frontCrawl", 1.4],
  ] as const) {
    const prior = prepare(context, before, 1, firstDuration);
    const next = continueSwim(before, prior, after, secondDuration);
    continuous(prior, next, `${before} to ${after}`);
    if (after === "treadWater") {
      const middle: IAutoMovieResolvedBones = next.bones(0.78);
      const later: IAutoMovieResolvedBones = next.bones(
        next.motion.end - SAMPLE,
      );
      const hips: IAutoMovieVector3 = point(middle, "hips");
      TestValidator.predicate(
        `${before} to upright breathing tread`,
        point(middle, "chest").y - hips.y > 0.3 &&
          nclose(mouth(middle), WATER + 0.05, 0.002) &&
          AutoMovieEngineVector3.distance(hips, point(later, "hips")) < 0.002,
      );
    }
    if (after === "frontCrawl") breath(next);
    if (
      (before === "frontCrawl" && after === "backstroke") ||
      (before === "backstroke" && after === "frontCrawl")
    )
      for (let frame: number = 0; frame < 39; ++frame) {
        const bones: IAutoMovieResolvedBones = next.bones(frame / 60);
        const head = point(bones, "head").y;
        const chest = point(bones, "chest").y;
        const pelvis = point(bones, "hips").y;
        TestValidator.predicate(
          `${before} to ${after} rolls on the surface at frame ${frame} (head ${head}, chest ${chest}, pelvis ${pelvis}, water ${WATER})`,
          nclose(head, WATER, 0.19) && nclose(chest, pelvis, 0.14),
        );
      }
  }

  const first = prepare(context, "frontCrawl", 1, 1.4);
  const second = continueSwim("frontCrawl", first, "frontCrawl", 1.4);
  const longer = prepare(context, "frontCrawl", 2, 2.8);
  continuous(first, second, "consecutive crawl cycles");
  breath(second);
  for (const time of [2.37, 1.65, 2.73, 1.4]) {
    const split: IAutoMovieResolvedBones = second.bones(
      time - first.motion.end,
    );
    const combined: IAutoMovieResolvedBones = longer.bones(time);
    TestValidator.predicate(
      `two crawls match one two-cycle swim at ${time} s`,
      (["hips", "chest", "leftHand", "rightFoot"] as const).every(
        (bone) =>
          AutoMovieEngineVector3.distance(point(split, bone), point(combined, bone)) < 0.002,
      ),
    );
  }

  function prepare(
    entered: IAutoMovieMotionHumanActionContext,
    stroke: IAutoMovieMotionHumanSwim.Kind,
    cycles: number,
    duration: number,
  ): IPreparedSwim {
    const phases: IAutoMovieMotionHumanPhases<string> =
      AutoMovieMotionHumanPhases.sequence(entered, {
        phases: [{ name: "swimming", length: duration, fixed: true }],
      });
    const motion: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanAuthoring.prepare(entered, {
        phases,
        base: AutoMovieMotionHumanBase.swim(entered, {
          stroke,
          water: WATER,
          cycles,
          phases,
          start: "swimming",
          end: "end",
        }),
        parts: [],
      });
    const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    function posture(time: number): IAutoMovieMotionHumanPosture {
      return read(time, [], undefined, entered.entry.posture);
    }
    return {
      motion,
      posture,
      bones: (time: number): IAutoMovieResolvedBones =>
        body.poseResolution.resolveMap(display(posture(time))),
    };
  }

  function continueSwim(
    before: IAutoMovieMotionHumanSwim.Kind,
    prior: IPreparedSwim,
    after: IAutoMovieMotionHumanSwim.Kind,
    duration: number,
  ): IPreparedSwim {
    // An isolated track owns [start, end). Take its outgoing pose just
    // inside the cut while keeping the incoming occurrence on the exact cut.
    const end: number = prior.motion.end;
    const posture: IAutoMovieMotionHumanPosture = prior.posture(
      end - Number.EPSILON * end,
    );
    return prepare(
      {
        ...context,
        entry: {
          ...context.entry,
          time: prior.motion.end,
          posture,
          pose: display(posture),
          from: {
            name: "swim",
            family: "swim",
            params: { kind: before },
            motion: prior.motion,
            offset: 0,
            share: 1,
          },
        },
        offset: prior.motion.end,
      },
      after,
      1,
      duration,
    );
  }

  function mouth(bones: IAutoMovieResolvedBones): number {
    const local = body.surfaces.regions.mouth;
    const frame: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[local.bone]]!;
    return (
      frame.worldPosition.y +
      AutoMovieEngineQuaternion.rotateVector(frame.worldRotation, local.point).y
    );
  }

  function breath(swim: IPreparedSwim): void {
    const cue = swim.motion.events.find((event) => event.name === "breath1")!;
    const time: number = cue.time;
    TestValidator.predicate(
      "the crawl's breathing cue reaches the plane's clearance",
      nclose(mouth(swim.bones(time)), WATER + 0.02, 0.004),
    );
  }
}

interface IPreparedSwim {
  motion: IAutoMovieMotionHumanPrepared;
  posture(time: number): IAutoMovieMotionHumanPosture;
  bones(time: number): IAutoMovieResolvedBones;
}

function point(
  bones: IAutoMovieResolvedBones,
  bone: AutoMovieHumanoidBone,
): IAutoMovieVector3 {
  return bones[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
}

function continuous(prior: IPreparedSwim, next: IPreparedSwim, label: string): void {
  const at: IAutoMovieResolvedBones = next.bones(0);
  for (const edge of [prior.bones(prior.motion.end - SAMPLE), next.bones(SAMPLE)])
    TestValidator.predicate(
      `${label} has no cut jump`,
      (["hips", "leftHand", "rightHand"] as const).every(
        (bone) =>
          AutoMovieEngineVector3.distance(point(edge, bone), point(at, bone)) <
          (bone === "hips" ? 0.009 : 0.028),
      ),
    );
}
