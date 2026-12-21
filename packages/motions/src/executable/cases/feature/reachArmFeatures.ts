import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";

import type {
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

interface IReachArmStage {
  cup?: Omit<Extract<AutoMovieArchetypeDrinkware.IParams, { kind: "cup" }>, "location" | "kind"> & { seed?: number };
}

/**
 * The public reach primitive, composed into a template of the test's own: the
 * right palm is laid on a world point at `hold` and the arm hangs again by the
 * end; a point past the arm is leaned to when the lean is allowed and refused
 * when it is not.
 */
export function reachArmFeatures(stage: IReachArmStage = {}): readonly IMotionFeatureCase[] {
  return [
    {
      name: "reach-arm-palm-on-point",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 30, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: reached(NEAR, []),
      promises: [...landed(NEAR), ...hangsAgain()],
    },
    {
      name: "reach-arm-leans-to-a-far-point",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 37, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: reached(FAR, ["lean"]),
      promises: [
        ...landed(FAR),
        // The shoulder comes toward the point while the palm is on it.
        {
          type: "travel",
          point: { type: "joint", subject: "a", bone: "rightUpperArm" },
          from: { type: "film", bound: "start" },
          to: HOLD,
          measure: "distance",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        ...hangsAgain(),
      ],
    },
    {
      // A point offset from the shoulder and frozen in the world: the shoulder
      // leans toward it and the palm does not move from it while it is held.
      name: "reach-arm-frozen-shoulder-offset",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 58, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: reached(FAR, ["lean"], "frozen"),
      promises: [
        {
          type: "travel",
          point: { type: "region", subject: "a", region: "palmRight" },
          from: HOLD,
          to: { type: "event", subject: "a", event: "lower", action: "reach" },
          measure: "distance",
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        {
          type: "travel",
          point: { type: "joint", subject: "a", bone: "rightUpperArm" },
          from: { type: "film", bound: "start" },
          to: HOLD,
          measure: "distance",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        ...hangsAgain(),
      ],
    },
    {
      // The same offset followed live moves away as the shoulder leans, so no
      // lean can close it.
      name: "reach-arm-live-shoulder-offset",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 85, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: reached(FAR, ["lean"], "live"),
      promises: [{ type: "refuse", axis: "groups[1][0].props.stages[0].goal.target" }],
    },
    {
      // The hang place is where the arm hangs already: the body stays upright
      // and the hand stays where it hung.
      name: "reach-arm-hang-place",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 94, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: staged(hangStage(undefined), ["lower"]),
      promises: [
        {
          type: "travel",
          point: { type: "joint", subject: "a", bone: "hips" },
          from: { type: "film", bound: "start" },
          to: HOLD,
          measure: "distance",
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
      ],
    },
    {
      // A point low ahead of the right side: the body crouches and leans to it
      // with both soles staying where they stood.
      name: "reach-arm-low-point-keeps-the-soles",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 112, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: reached(LOW, ["lower", "lean"]),
      promises: [
        ...landed(LOW),
        ...(["soleLeft", "soleRight"] as const).map(
          (region): IMotionFeaturePromise => ({
            type: "travel",
            point: { type: "region", subject: "a", region },
            from: { type: "film", bound: "start" },
            to: HOLD,
            measure: "distance",
            maximum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
          }),
        ),
        {
          type: "travel",
          point: { type: "joint", subject: "a", bone: "hips" },
          from: { type: "film", bound: "start" },
          to: HOLD,
          measure: "distance",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
      ],
    },
    {
      name: "reach-arm-low-point-without-recourse",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 139, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: reached(LOW, []),
      promises: [{ type: "refuse", axis: "groups[1][0].props.stages[0].goal.target" }],
    },
    {
      // A crouch alone cannot take the hand to the floor over planted feet.
      name: "reach-arm-floor-point-past-the-ankles",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 147, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: reached(FLOOR, ["lower"]),
      promises: [{ type: "refuse", axis: "groups[1][0].props.stages[0].goal.target" }],
    },
    {
      // Two identical low contacts are met from the same crouch.
      name: "reach-arm-two-equal-contacts",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 155, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: sequenced([LOW, LOW], ["lower", "lean"]),
      promises: [
        ...landed(LOW),
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "palmRight" },
          b: { type: "world", point: LOW },
          during: { type: "at", instants: [LOWER] },
          within: PALM,
        },
        {
          type: "travel",
          point: { type: "joint", subject: "a", bone: "hips" },
          from: HOLD,
          to: LOWER,
          measure: "distance",
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
      ],
    },
    {
      // A shallower contact and then a lower one: the crouch is shared and
      // both goals are met.
      name: "reach-arm-two-depths",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 181, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: sequenced([NEAR, LOW], ["lower", "lean"]),
      promises: [
        ...landed(NEAR),
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "palmRight" },
          b: { type: "world", point: LOW },
          during: { type: "at", instants: [LOWER] },
          within: PALM,
        },
      ],
    },
    {
      // A touching goal is met exactly, though its tolerance would allow the
      // ball around the point.
      name: "reach-arm-touch-is-exact",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 199, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: staged(
        {
          type: "goal",
          goal: {
            ...palmOn("right", NEAR),
            tolerance: { position: { type: "ball", radius: PALM } },
          },
          start: "hold",
          touch: true,
        },
        [],
      ),
      promises: [
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "palmRight" },
          b: { type: "world", point: NEAR },
          during: { type: "at", instants: [HOLD] },
          within: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
      ],
    },
    {
      // A contact with a fixed wrist is met without recruiting the body.
      name: "reach-arm-fixed-contact",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 226, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: staged(fixedStage(NEAR, "hold"), []),
      promises: [
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "palmRight" },
          b: { type: "world", point: NEAR },
          during: { type: "at", instants: [HOLD] },
          within: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
      ],
    },
    {
      // A low contact crouches the body; a fixed contact stated at the lower
      // is met while the trunk has moved from that crouch.
      name: "reach-arm-fixed-contact-from-a-translating-trunk",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 243, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: withStages(
        [
          { type: "goal", goal: palmOn("right", LOW), start: "hold" },
          fixedStage(NEAR, "lower"),
        ],
        ["lower", "lean"],
      ),
      promises: [
        ...landed(LOW),
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "palmRight" },
          b: { type: "world", point: NEAR },
          during: { type: "at", instants: [LOWER] },
          within: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        {
          type: "travel",
          point: { type: "joint", subject: "a", bone: "hips" },
          from: HOLD,
          to: LOWER,
          measure: "distance",
          minimum: PALM,
        },
      ],
    },
    {
      // A fixed contact cannot replace the entry pose at the act's own start.
      name: "reach-arm-fixed-contact-at-its-own-start",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 274, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: staged(fixedStage(NEAR, "start"), []),
      promises: [{ type: "refuse", axis: "groups[1][0].props.stages" }],
    },
    {
      // A goal, strokes from and back to it, and the goal again join without a
      // jump at the two instants they share.
      name: "reach-arm-stroke-joins-the-goals-at-its-ends",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 283, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: withStages(
        [
          { type: "goal", goal: palmOn("right", NEAR), start: "hold" },
          strokeFrom(NEAR, "hold", "lower"),
          { type: "goal", goal: palmOn("right", NEAR), start: "lower" },
        ],
        [],
      ),
      promises: [
        ...landed(NEAR),
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "palmRight" },
          b: { type: "world", point: NEAR },
          during: { type: "at", instants: [LOWER] },
          within: PALM,
        },
      ],
    },
    {
      name: "reach-arm-stage-opening-away-from-the-end",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 306, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: withStages(
        [
          strokeFrom(NEAR, "hold", "lower"),
          { type: "goal", goal: palmOn("right", LEFT_OF_NEAR), start: "lower" },
        ],
        [],
      ),
      promises: [{ type: "refuse", axis: "groups[1][0].props.stages" }],
    },
    {
      // The stroke opens away from where the goal before it holds the hand.
      name: "reach-arm-stroke-opening-away-from-the-goal",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 320, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: withStages(
        [
          {
            type: "goal",
            goal: palmOn("right", LEFT_OF_NEAR),
            start: "hold",
          },
          strokeFrom(NEAR, "hold", "lower"),
        ],
        [],
      ),
      promises: [{ type: "refuse", axis: "groups[1][0].props.stages" }],
    },
    {
      // The goal meets the stroke's last point in a hand turned 50 degrees.
      name: "reach-arm-stage-turned-otherwise-at-the-same-point",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 338, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: withStages(
        [
          strokeFrom(NEAR, "hold", "lower"),
          { type: "goal", goal: turnedOn(NEAR, 50), start: "lower" },
        ],
        [],
      ),
      promises: [{ type: "refuse", axis: "groups[1][0].props.stages" }],
    },
    {
      name: "reach-arm-two-goals-sharing-an-instant",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 351, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: withStages(
        [
          {
            type: "goal",
            goal: palmOn("right", NEAR),
            start: "hold",
            end: "lower",
          },
          { type: "goal", goal: palmOn("right", NEAR), start: "lower" },
        ],
        [],
      ),
      promises: [{ type: "refuse", axis: "groups[1][0].props.stages" }],
    },
    {
      name: "reach-arm-stages-overlapping",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 369, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: withStages(
        [
          {
            type: "goal",
            goal: palmOn("right", NEAR),
            start: "hold",
            end: "relax",
          },
          strokeFrom(NEAR, "lower", "relax"),
        ],
        [],
      ),
      promises: [{ type: "refuse", axis: "groups[1][0].props.stages" }],
    },
    {
      name: "reach-arm-no-stages",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 387, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: withStages([], []),
      promises: [{ type: "refuse", axis: "groups[1][0].props.stages" }],
    },
    {
      name: "reach-arm-stages-out-of-clock-order",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 394, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: withStages(
        [
          { type: "goal", goal: palmOn("right", NEAR), start: "lower" },
          { type: "goal", goal: palmOn("right", NEAR), start: "hold" },
        ],
        [],
      ),
      promises: [{ type: "refuse", axis: "groups[1][0].props.stages" }],
    },
    {
      // The left hand holds the cup, so the right arm cannot carry it.
      name: "reach-arm-held-prop-of-the-other-hand",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 408, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [heldCup(stage.cup)]; },
      composition: staged(
        {
          type: "goal",
          goal: {
            effector: { type: "held", prop: "cup" },
            target: {
              type: "world",
              transform: {
                position: NEAR,
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
            align: "frame",
          },
          start: "hold",
          end: "lower",
        },
        ["lower"],
      ),
      promises: [{ type: "refuse", axis: "groups[1][0].props.goal.effector.prop" }],
    },
    {
      // A margin the goal authors is the goal's to keep, though the arm holds
      // the place already.
      name: "reach-arm-hang-place-with-authored-margin",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 436, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: staged(hangStage({ type: "bend", least: 30 }), ["lower"]),
      promises: [{ type: "refuse", axis: "groups[1][0].props.stages[0].goal.target" }],
    },
    {
      // A stroke whose turning end lies past the arm recruits the body.
      name: "reach-arm-between-stroke-beyond-the-arm",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 444, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: staged(betweenStage(), ["rise", "lean"]),
      promises: [
        {
          type: "travel",
          point: { type: "joint", subject: "a", bone: "rightUpperArm" },
          from: { type: "film", bound: "start" },
          to: HOLD,
          measure: "distance",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        ...hangsAgain(),
      ],
    },
    {
      name: "reach-arm-between-stroke-without-recourse",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 461, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: staged(betweenStage(), []),
      promises: [{ type: "refuse", axis: "groups[1][0].props.stages[0].stroke.to.target" }],
    },
    {
      // Both palms are brought to one site before the chest and lie flat on
      // each other there.
      name: "reach-meet-palms",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 470, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: parted(
        AutoMovieMotionHumanReach.meet({
          times: { contact: "hold", release: "lower", back: "end" },
          site: {
            type: "world",
            transform: {
              position: PRAYER,
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
          contact: "palms",
        }),
      ),
      promises: [
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "palmLeft" },
          b: { type: "region", subject: "a", region: "palmRight" },
          during: { type: "at", instants: [HOLD] },
          flat: true,
        },
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "palmRight" },
          b: { type: "world", point: PRAYER },
          during: { type: "at", instants: [HOLD] },
          within: PALM,
        },
      ],
    },
    {
      // The right palm covers the forehead from the hold to the lowering.
      name: "reach-face-cover-forehead",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 505, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: parted(
        AutoMovieMotionHumanReach.face({
          start: "hold",
          side: "right",
          region: "forehead",
          contact: "cover",
          end: "lower",
        }),
      ),
      promises: [
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "palmRight" },
          b: { type: "region", subject: "a", region: "forehead" },
          during: { type: "at", instants: [HOLD] },
          within: PALM,
        },
        ...hangsAgain(),
      ],
    },
    {
      // The right sole is laid on a step ahead of the foot and the leg is back
      // by the end.
      name: "reach-leg-sole-on-step",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 531, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: parted(
        AutoMovieMotionHumanReach.leg({
          side: "right",
          stages: [
            {
              type: "goal",
              goal: {
                effector: { type: "foot", side: "right", point: "sole" },
                target: {
                  type: "world",
                  transform: {
                    position: STEP,
                    rotation: { x: 0, y: 0, z: 0, w: 1 },
                  },
                },
              },
              start: "hold",
              end: "lower",
            },
          ],
          start: "start",
          back: "end",
        }),
      ),
      promises: [
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "soleRight" },
          b: { type: "world", point: STEP },
          during: { type: "at", instants: [HOLD] },
          within: PALM,
        },
        {
          type: "travel",
          point: { type: "joint", subject: "a", bone: "rightFoot" },
          from: { type: "film", bound: "start" },
          to: { type: "film", bound: "end" },
          measure: "distance",
          maximum: PALM,
        },
      ],
    },
    {
      // An open palm reaches out, stays still on its target for the hold and
      // returns by the way it came.
      name: "reach-open-palm-and-return",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 579, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: parted(
        AutoMovieMotionHumanReach.openPalmReturn({
          side: "right",
          time: "hold",
          holdEnd: "lower",
          target: {
            type: "world",
            transform: {
              position: { x: -0.2, y: 1.25, z: 0.45 },
              // The palm faces ahead with the fingers up.
              rotation: { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2, w: 0 },
            },
          },
        }),
      ),
      promises: [
        {
          type: "travel",
          point: { type: "region", subject: "a", region: "palmRight" },
          from: { type: "film", bound: "start" },
          to: HOLD,
          measure: "distance",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        {
          type: "travel",
          point: { type: "region", subject: "a", region: "palmRight" },
          from: HOLD,
          to: LOWER,
          measure: "distance",
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        ...hangsAgain(),
      ],
    },
    {
      // The hand that strains less takes a point on the performer's left: the
      // left palm lands on it and the right arm stays by the side.
      name: "reach-side-nearer-hand",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 620, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: parted(
        AutoMovieMotionHumanReach.side(
          {
            type: "strain",
            goal: { goal: palmOn("right", LEFT_POINT) },
          },
          armBy("left", LEFT_POINT),
          armBy("right", LEFT_POINT),
        ),
      ),
      promises: [
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "palmLeft" },
          b: { type: "world", point: LEFT_POINT },
          during: { type: "at", instants: [HOLD] },
          within: PALM,
        },
        {
          type: "travel",
          point: { type: "joint", subject: "a", bone: "rightHand" },
          from: { type: "film", bound: "start" },
          to: HOLD,
          measure: "distance",
          maximum: PALM,
        },
      ],
    },
    {
      // From behind the partner, the right arm goes round the flank and the
      // palm lies on the partner's right chest.
      name: "reach-wrap-from-behind",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 654, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.45 }, yaw: 0 },
      ],
      composition: parted(
        AutoMovieMotionHumanReach.wrap({
          side: "right",
          partner: "b",
          time: "hold",
          end: "lower",
          back: "end",
        }),
        AutoMovieMotionHumanChain.subject("b").play({
          id: "stand",
          location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 669, column: 11 },
          ...AutoMovieMotionHumanEveryday.stand({ hold: 4 }),
        }),
      ),
      promises: [
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "palmRight" },
          b: { type: "region", subject: "b", region: "chestRight" },
          during: { type: "at", instants: [HOLD] },
        },
        ...hangsAgain(),
      ],
    },
    {
      name: "reach-arm-far-point-without-recourse",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 685, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: reached(FAR, []),
      promises: [{ type: "refuse", axis: "groups[1][0].props.stages[0].goal.target" }],
    },
  ];
}

/** Stand, then lay the right palm on a point with the recourse allowed. */
function reached(
  point: IAutoMovieVector3,
  recourse: readonly IAutoMovieMotionHumanDefault.Recourse[],
  track?: "frozen" | "live",
): IMotionFeatureCase["composition"] {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "stand",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 702, column: 7 },
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
    })
    .play(armTo({ point, recourse, ...(track === undefined ? {} : { track }) }));
}

/** Stand, then perform the stage the test names, with the recourse allowed. */
function staged(
  stage: IAutoMovieMotionHumanReach.IStage<string>,
  recourse: readonly IAutoMovieMotionHumanDefault.Recourse[],
): IMotionFeatureCase["composition"] {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "stand",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 716, column: 7 },
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
    })
    .play(armTo({ point: NEAR, recourse, stage }));
}

/** Stand, then perform the whole stage list the test names. */
function withStages(
  stages: readonly IAutoMovieMotionHumanReach.IStage<string>[],
  recourse: readonly IAutoMovieMotionHumanDefault.Recourse[],
): IMotionFeatureCase["composition"] {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "stand",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 730, column: 7 },
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
    })
    .play(armTo({ point: NEAR, recourse, stages }));
}

/** The right palm laid on one point at the hold and on the next at the lower. */
function sequenced(
  points: readonly [IAutoMovieVector3, IAutoMovieVector3],
  recourse: readonly IAutoMovieMotionHumanDefault.Recourse[],
): IMotionFeatureCase["composition"] {
  return withStages(
    [
      { type: "goal", goal: palmOn("right", points[0]), start: "hold" },
      { type: "goal", goal: palmOn("right", points[1]), start: "lower" },
    ],
    recourse,
  );
}

/** A touching contact whose wrist is kept, at an instant. */
function fixedStage(point: IAutoMovieVector3, start: string): IAutoMovieMotionHumanReach.IStage<string> {
  return {
    type: "goal",
    goal: {
      ...palmOn("right", point),
      freedom: { type: "fixed" },
      margin: { type: "share", share: 1 },
    },
    start,
    touch: true,
    fixedWrist: true,
  };
}

/** A cup the left hand holds as the film opens. */
function heldCup(spec?: IReachArmStage["cup"]): NonNullable<IMotionFeatureCase["props"]>[number] {
  const { seed, ...cup } = spec ?? DEFAULT_CUP;
  return {
    ...AutoMovieMotionHumanObject.prop({
      id: "cup",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 770, column: 7 },
      subject: AutoMovieArchetypeDrinkware.create({ ...cup, location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 771, column: 53 }, kind: "cup" }, seed),
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    }),
    held: { subject: "a", side: "left", site: "body" },
  };
}

/** Synthetic authored ceramic cup dimensions for the held-cup reach case. */
const DEFAULT_CUP: NonNullable<IReachArmStage["cup"]> = {
  wall: 0.004,
  handleDiameter: 0.008,
  handleLoop: 0.025,
  handleOpening: 0.018,
  mass: 0.18,
  seed: 1,
};

/** The grip met at the arm's own hang place, with the margin authored or not. */
function hangStage(margin: IAutoMovieMotionHumanEffectorGoal["margin"]): IAutoMovieMotionHumanReach.IStage<string> {
  return {
    type: "goal",
    goal: {
      effector: { type: "hand", side: "right", surface: "grip" },
      target: { type: "place", name: "restSite", site: "gripRight", carrier: "rightShoulder" },
      ...(margin === undefined ? {} : { margin }),
    },
    start: "hold",
  };
}

/** A right palm on a point with the hand turned about world +Y. */
function turnedOn(point: IAutoMovieVector3, degrees: number): IAutoMovieMotionHumanEffectorGoal {
  return {
    ...palmOn("right", point),
    target: {
      type: "world",
      transform: {
        position: point,
        rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({
          x: 0,
          y: 1,
          z: 0,
        })(degrees),
      },
    },
  };
}

/** Two right-palm strokes from a point 4 cm to the left and back. */
function strokeFrom(
  point: IAutoMovieVector3,
  start: string,
  end: string,
): IAutoMovieMotionHumanReach.IStage<string> {
  return {
    type: "stroke",
    stroke: {
      type: "between",
      from: palmOn("right", point),
      to: palmOn("right", { ...point, x: point.x + 0.04 }),
    },
    effector: { type: "hand", side: "right" },
    count: 2,
    start,
    end,
  };
}

/** A stroke between a point within the arm and one past it. */
function betweenStage(): IAutoMovieMotionHumanReach.IStage<string> {
  const palm = { type: "hand", side: "right" } as const;
  const at = (position: IAutoMovieVector3): IAutoMovieMotionHumanEffectorGoal => ({
    effector: palm,
    target: {
      type: "world",
      transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
    align: "contact",
  });
  return {
    type: "stroke",
    stroke: { type: "between", from: at(NEAR), to: at(FAR) },
    effector: palm,
    count: 2,
    start: "hold",
    end: "lower",
  };
}

/** Stand, then perform the reach part the test names. */
function parted(
  part: IAutoMovieMotionHumanOperand<string>,
  partner?: AutoMovieMotionHumanChainCore,
): IMotionFeatureCase["composition"] {
  const chain = AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "stand",
      location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 858, column: 7 },
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
    })
    .play(armTo({ point: NEAR, recourse: [], part }));
  return (partner === undefined ? chain : [chain, partner]);
}

/** A palm of a side laid on a world point. */
function palmOn(side: "left" | "right", point: IAutoMovieVector3): IAutoMovieMotionHumanEffectorGoal {
  return {
    effector: { type: "hand", side },
    target: {
      type: "world",
      transform: { position: point, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
    align: "contact",
  };
}

/** The arm of a side that lays its palm on a world point at the hold. */
function armBy(side: "left" | "right", point: IAutoMovieVector3) {
  return AutoMovieMotionHumanReach.arm({
    side,
    stages: [{ type: "goal", goal: palmOn(side, point), start: "hold", end: "lower" }],
    start: "start",
    back: "end",
    recourse: [],
  });
}

/** The palm meets the point at the hold. */
function landed(point: IAutoMovieVector3): readonly IMotionFeaturePromise[] {
  return [
    {
      type: "meet",
      a: { type: "region", subject: "a", region: "palmRight" },
      b: { type: "world", point },
      during: { type: "at", instants: [HOLD] },
      within: PALM,
    },
  ];
}

/** The hand is back where it was by the end of the film. */
function hangsAgain(): readonly IMotionFeaturePromise[] {
  return [
    {
      type: "travel",
      point: { type: "joint", subject: "a", bone: "rightHand" },
      from: { type: "film", bound: "start" },
      to: { type: "film", bound: "end" },
      measure: "distance",
      maximum: PALM,
    },
  ];
}

/** What the test template reads. */
interface IReachParams {
  /** World metres the palm is laid on. */
  point: IAutoMovieVector3;

  /** The recourse the body may use. */
  recourse: readonly IAutoMovieMotionHumanDefault.Recourse[];

  /**
   * Lay the palm on an offset from the right shoulder, followed `live` or kept
   * `frozen` in the world, instead of on the world point.
   */
  track?: "frozen" | "live";

  /** A stage of the test's own, in place of the palm-on-point stage. */
  stage?: IAutoMovieMotionHumanReach.IStage<string>;

  /** A whole stage list of the test's own, in place of the one stage. */
  stages?: readonly IAutoMovieMotionHumanReach.IStage<string>[];

  /** A whole reach part of the test's own, in place of the arm. */
  part?: IAutoMovieMotionHumanOperand<string>;
}

/** Lay the right palm on a point, hold it, and let the arm hang again. */
function armTo({ point, recourse, track, stage, stages, part }: IReachParams): AutoMovieMotionHumanChainCore.IProps {
  return {
    id: "reach",
    name: "reach",
    location: { file: "packages/motions/src/executable/cases/feature/reachArmFeatures.ts", line: 944, column: 5 },
    law: {
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "inputs", name: "limbs", over: ["base"] }],
      policy: { family: "reach", decisive: "relax" },
    },
    binding: {
      timing: {
        phases: [
          { name: "approach", length: 0.6, fixed: true, event: false },
          { name: "hold", length: 0.5, fixed: true },
          { name: "lower", length: 0.5, fixed: true },
        ],
        names: { end: "relax" },
      },
      groups: { limbs: [
        part ??
        AutoMovieMotionHumanReach.arm<string>({
          side: "right",
          ...(stage === undefined || stages !== undefined || "stroke" in stage
            ? {}
            : { upright: "hold" }),
          stages: stages ?? (stage !== undefined ? [stage] : [
            {
              type: "goal",
              goal: {
                effector: { type: "hand", side: "right" },
                target:
                  track === undefined
                    ? {
                        type: "world",
                        transform: {
                          position: point,
                          rotation: { x: 0, y: 0, z: 0, w: 1 },
                        },
                      }
                    : {
                        type: "offset",
                        of: { type: "link", link: "rightUpperArm" },
                        axes: "world",
                        transform: {
                          position: SHOULDER_OFFSET,
                          rotation: { x: 0, y: 0, z: 0, w: 1 },
                        },
                      },
                ...(track === undefined ? {} : { track }),
                align: "contact",
              },
              start: "hold",
              end: "lower",
            },
          ]),
          start: "start",
          back: "end",
          recourse,
        }),
      ] },
    },
  };
}

/** The second the palm lies on its point. */
const HOLD: IMotionFeatureCase.IEvent = {
  type: "event",
  subject: "a",
  event: "hold",
  action: "reach",
};

/** The second the arm reaches its second stage. */
const LOWER: IMotionFeatureCase.IEvent = {
  type: "event",
  subject: "a",
  event: "lower",
  action: "reach",
};

/** A point low ahead of the right side, at knee height. */
const LOW: IAutoMovieVector3 = { x: -0.2, y: 0.45, z: 0.45 };

/** A point on the floor ahead of the right side. */
const FLOOR: IAutoMovieVector3 = { x: -0.2, y: 0, z: 0.45 };

/** A point ahead of the right shoulder and below it, within the arm. */
const NEAR: IAutoMovieVector3 = { x: -0.2, y: 1.1, z: 0.45 };

/** A point 20 cm to the performer's left of {@link NEAR}. */
const LEFT_OF_NEAR: IAutoMovieVector3 = { x: 0, y: 1.1, z: 0.45 };

/** A point ahead of the left shoulder and below it, within the arm. */
const LEFT_POINT: IAutoMovieVector3 = { x: 0.2, y: 1.1, z: 0.45 };

/** A step ahead of and above the right foot, within the leg. */
const STEP: IAutoMovieVector3 = { x: -0.1, y: 0.15, z: 0.35 };

/** A point before the chest on the body's midline, where two palms meet. */
const PRAYER: IAutoMovieVector3 = { x: 0, y: 1.2, z: 0.3 };

/** A point ahead of the right shoulder, past the arm's reach. */
const FAR: IAutoMovieVector3 = { x: -0.2, y: 1.2, z: 0.95 };

/** Below and ahead of the right shoulder, past what the standing arm reaches. */
const SHOULDER_OFFSET: IAutoMovieVector3 = { x: 0, y: -0.3, z: 0.6 };

/** The palm's landing and the hand's return, in metres: a centimetre. */
const PALM: number = 0.01;
