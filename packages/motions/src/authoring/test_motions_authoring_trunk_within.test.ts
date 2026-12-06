import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanTrunk } from "./AutoMovieMotionHumanTrunk";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * The act's lean keeps every hand goal within reach: the least forward hinge
 * about the hip joints that brings each goal within its margin of the arm's
 * reach while it is held, weighed by each goal's own ramps.
 *
 * On a trained m-average performer standing facing +Z, with the right
 * shoulder's place read by the trunk's forward kinematics, and each goal held
 * from 0.6 s to 1.0 s with ramps from 0.2 s and to 1.4 s:
 *
 * 1. A goal 0.25 m below the shoulder and 1.1 arm's lengths from it, straight
 *    ahead, with no margin of its own, is reached by the least hinge: on the
 *    hold the shoulder stands exactly the default margin's reach from the
 *    goal, the arm with its elbow flexed 30 degrees (`reach.margin`).
 * 2. The hip joints' midpoint does not move, so the legs keep their goals.
 * 3. The hinge is 0 at 0.2 s (the posture unchanged) and half its hold value
 *    at 0.4 s, the rise's midpoint.
 * 4. A goal already within reach keeps the standing pitch, root, shoulder
 *    and ankles in place, with both of the base's plant windows whole.
 * 5. A goal with a margin of 0.9 of the arm, one arm's length away, ends 0.9
 *    arm's lengths from the shoulder.
 * 6. Two goals take the larger hinge.
 * 7. The part reports `reach.margin` (30 degrees) when a goal states no
 *    margin, and no default when every goal states one.
 * 8. A goal that needs a hinge recruits the root. A goal that needs no hinge
 *    and an empty goal list add no tracks.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the least hinge, the fixed hips, the ramps, the margin, the combination and the part's shape.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the act's lean through the owner and reads its modifier's postures.
 * @evidence contracts/development/testing.md#independent-expectations The least hinge is where the shoulder-to-goal distance equals the allowed reach, read back by forward kinematics of the hinged trunk; the ramp's midpoint weight is one half by the minimum-jerk profile's symmetry.
 */
export async function test_motions_authoring_trunk_within(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "hold", fixed: true, length: 1.4 }],
  });
  const base: IAutoMovieMotionHumanPreparedPart = preparedMotion.part({
    contacts: context.entry.supports.map((support) => ({
      ...support,
      start: 0,
      end: 1,
    })),
  });
  const upper: number = body.measure.upperArm;
  const fore: number = body.measure.forearm;
  const arm: number = upper + fore;
  // The default margin keeps the elbow flexed 30 degrees (`reach.margin`,
  // Morrey et al. 1981): the shoulder and wrist then lie sqrt(u² + f² +
  // 2uf cos 30°) apart.
  const bent: number = Math.sqrt(
    upper * upper + fore * fore + 2 * upper * fore * Math.cos(Math.PI / 6),
  );

  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const bones = body.poseResolution.prepareBones([
    "rightUpperArm",
    "leftUpperLeg",
    "rightUpperLeg",
    "leftFoot",
    "rightFoot",
  ]);
  function joint(
    posture: IAutoMovieMotionHumanPosture,
    bone: AutoMovieHumanoidBone,
  ): IAutoMovieVector3 {
    return bones.map(
      display(posture),
    )[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
  }
  const shoulder: IAutoMovieVector3 = joint(entry, "rightUpperArm");
  function goal(
    point: IAutoMovieVector3,
    margin?: IAutoMovieMotionHumanEffectorGoal["margin"],
  ): IAutoMovieMotionHumanEffectorGoal {
    return {
      effector: { type: "hand", side: "right" },
      target: {
        type: "world",
        transform: { position: point, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      ...(margin === undefined ? {} : { margin }),
    };
  }
  function ahead(distance: number, drop: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(shoulder, {
      x: 0,
      y: -drop,
      z: Math.sqrt(distance * distance - drop * drop),
    });
  }
  function prepare(
    goals: readonly IAutoMovieMotionHumanEffectorGoal[],
  ): IAutoMovieMotionHumanPrepared {
    const part: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanTrunk.within(context, {
        leans: goals.map(
          (
            g: IAutoMovieMotionHumanEffectorGoal,
          ): IAutoMovieMotionHumanTrunk.IWithinLean => ({
            goal: g,
            start: 0.2,
            time: 0.6,
            holdEnd: 1.0,
            end: 1.4,
          }),
        ),
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [part],
    });
  }
  function sample(
    motion: IAutoMovieMotionHumanPrepared,
  ): (seconds: number) => IAutoMovieMotionHumanPosture {
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    return (seconds: number): IAutoMovieMotionHumanPosture =>
      read(seconds, [], undefined, entry);
  }

  const far: IAutoMovieVector3 = ahead(1.1 * arm, 0.25);
  const farMotion: IAutoMovieMotionHumanPrepared = prepare([goal(far)]);
  const reached = sample(farMotion);
  const held: IAutoMovieMotionHumanPosture = reached(0.8);
  TestValidator.predicate(
    "on the hold the shoulder stands the default margin's bent reach from the goal",
    nclose(
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(far, joint(held, "rightUpperArm")),
      ),
      bent,
      1e-6,
    ),
  );

  const hipMiddle = (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    AutoMovieEngineVector3.prepareLerp(
      joint(posture, "leftUpperLeg"),
      joint(posture, "rightUpperLeg"),
    )(0.5);
  TestValidator.predicate(
    "the hip joints' midpoint stays where it was",
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(hipMiddle(held), hipMiddle(entry)),
    ) <= 1e-9,
  );

  const hinge: number = held.pitch - entry.pitch;
  TestValidator.predicate(
    "the hinge is 0 at the window's opening and half at the rise's midpoint",
    hinge > 0 &&
      nclose(reached(0.2).pitch, entry.pitch, 1e-9) &&
      AutoMovieEngineVector3.distance(reached(0.2).root, entry.root) <= 1e-9 &&
      nclose(reached(0.4).pitch - entry.pitch, hinge / 2, 1e-9),
  );

  const near: IAutoMovieVector3 = ahead(0.7 * arm, 0.25);
  const nearMotion: IAutoMovieMotionHumanPrepared = prepare([goal(near)]);
  TestValidator.predicate(
    "a goal within reach keeps both standing plant windows whole",
    context.entry.supports.every((support) =>
      nearMotion.contacts.some(
        ({ part, kind, start, end }) =>
          part === support.part && kind === "plant" && start === 0 && end === 1,
      ),
    ),
  );
  const quiet: IAutoMovieMotionHumanPosture = sample(nearMotion)(0.8);
  TestValidator.predicate(
    "a goal within reach keeps the standing pitch, root, shoulder and ankles",
    nclose(quiet.pitch, entry.pitch, 1e-9) &&
      vclose(quiet.root, entry.root, 1e-9) &&
      vclose(joint(quiet, "rightUpperArm"), shoulder, 1e-9) &&
      vclose(joint(quiet, "leftFoot"), context.entry.feet.left.ankle, 1e-4) &&
      vclose(joint(quiet, "rightFoot"), context.entry.feet.right.ankle, 1e-4),
  );

  const margined: IAutoMovieVector3 = ahead(arm, 0.25);
  const marginedMotion: IAutoMovieMotionHumanPrepared = prepare([
    goal(margined, { type: "share", share: 0.9 }),
  ]);
  const marginHeld: IAutoMovieMotionHumanPosture = sample(marginedMotion)(0.8);
  TestValidator.predicate(
    "a margin of 0.9 keeps the goal 0.9 arm's lengths from the shoulder",
    nclose(
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          margined,
          joint(marginHeld, "rightUpperArm"),
        ),
      ),
      0.9 * arm,
      1e-6,
    ),
  );

  const both: IAutoMovieMotionHumanPosture = sample(
    prepare([goal(near), goal(far)]),
  )(0.8);
  TestValidator.predicate(
    "two goals take the larger hinge",
    nclose(both.pitch - entry.pitch, hinge, 1e-9),
  );

  TestValidator.predicate(
    "the part reports reach.margin only when a goal states no margin",
    farMotion.defaults.length === 1 &&
      farMotion.defaults[0]!.key === "reach.margin" &&
      farMotion.defaults[0]!.value === 30 &&
      nearMotion.defaults[0]?.key === "reach.margin" &&
      marginedMotion.defaults.length === 0,
  );
  TestValidator.predicate(
    "only the goal that needs a hinge recruits tracks",
    farMotion.tracks.some((track) => track.type === "root") &&
      nearMotion.tracks.length === 0 &&
      prepare([]).tracks.length === 0,
  );
}
