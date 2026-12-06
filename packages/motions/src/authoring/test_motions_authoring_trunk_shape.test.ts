import {
  AutoMovieEngineBoneIndex,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "./AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "./AutoMovieMotionHumanTrunk";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * The crouch sinks the hips by its depth into planted legs, the bow pitches the
 * body above the hips by its angle with the hips kept, and counterbalance
 * leaves the balanced standing root and both displayed ankles in place while
 * keeping the two authored ground plants over the full act.
 *
 * On a trained m-average performer standing at the origin facing +Z, over a
 * reach's phases from `start` to `end` with the default ramps, read at
 * `contact` on the plateau:
 *
 * 1. A crouch of 0.1 m with no inclination lowers the hips by 0.1 m and leaves
 *    their floor point; both legs are planted at the feet the entry shows,
 *    within 0.1 mm.
 * 2. Its part is one primitive on the root, the trunk and both legs; with `legs:
 *    ["left"]` it claims only the left leg.
 * 3. A knee crouch of 100 degrees holds the hip joint over the ankle at the leg's
 *    height, shank x cos 28 + thigh x cos 72, within 1 mm; with the heels up at
 *    140 degrees, both heels lift 30 degrees about the toes' joint. Over legs
 *    held by joint angles alone (no leg goals), it plants each foot where those
 *    angles put the ankle, within 0.1 mm.
 * 4. That heels-up crouch, inclined 20 degrees, keeps a bodyweight squat's
 *    measured order (Zawadka et al. 2020): the pitch is the lowest pose's at
 *    0.66 of the rise and short of it at half, the heel's lift is its full 30
 *    at 0.88 and short of it at 0.7, and the hip joint is still above its
 *    lowest at 0.88. With equal shares the led inclination is the rhythm's
 *    inclination at that share (`HumanTrunkPose.incline`), which keeps the
 *    single-share crouch unchanged.
 * 5. A bow of 30 degrees adds 30 to the pitch and keeps the hips' place; with
 *    `back` of 0.04 m their floor point moves 0.04 m back.
 * 6. A bow weighs its angle by the influence: half at the rise's midpoint.
 * 7. Counterbalance on the balanced standing entry preserves the displayed
 *    root in all three coordinates and both displayed ankle positions. Both
 *    feet keep their full entered ground plant windows over the prepared act.
 * 8. A bow that prepares a movement starts earlier at elite than at novice
 *    proficiency. Both reach the authored pitch at the original peak time.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the depth, the plants, the claims, the bow's pitch and travel, the weight and the counterbalance's shape.
 * @evidence contracts/development/testing.md#behavioral-verification Builds crouch, bow and counterbalance parts through the owner and reads their writers' postures.
 * @evidence contracts/development/testing.md#independent-expectations The hips' drop is the stated depth, the pitch the stated angle times the weight, and the plants the entry's ankles, all by hand.
 */
export async function test_motions_authoring_trunk_shape(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.6, hold: 0.5, release: 0.4 },
  );
  const contact: number = phases.time("contact");
  const window = { phases, start: "start", end: "end" } as const;
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const demand = body.poseResolution.prepareBones([
    "hips",
    "leftUpperLeg",
    "leftFoot",
    "rightFoot",
  ]);
  function position(posture: IAutoMovieMotionHumanPosture, bone: AutoMovieHumanoidBone) {
    return demand.map(
      display(posture),
    )[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
  }
  const hips = (posture: IAutoMovieMotionHumanPosture) => position(
    posture,
    "hips",
  );
  function reader(part: IAutoMovieMotionHumanPreparedPart, beneath = entry) {
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: preparedMotion.part(),
      parts: [part],
    });
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    return (time: number) => read(time, [], undefined, beneath);
  }
  function written(part: IAutoMovieMotionHumanPreparedPart, time: number) {
    return reader(part)(time);
  }

  const crouch: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanTrunk.crouch(context, {
      ...window,
      depth: 0.1,
      pitch: 0,
    });
  const low: IAutoMovieMotionHumanPosture = written(crouch, contact);
  TestValidator.predicate(
    "a crouch lowers the hips by its depth over their floor point, the legs planted at the entry's feet",
    nclose(hips(entry).y - hips(low).y, 0.1) &&
      nclose(hips(low).x, hips(entry).x) &&
      nclose(hips(low).z, hips(entry).z) &&
      vclose(position(low, "leftFoot"), context.entry.feet.left.ankle, 1e-4) &&
      vclose(position(low, "rightFoot"), context.entry.feet.right.ankle, 1e-4),
  );
  const leftOnly: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanTrunk.crouch(context, {
      ...window,
      depth: 0.1,
      pitch: 0,
      legs: ["left"],
    });
  TestValidator.predicate(
    "a crouch claims the root, the trunk and the legs it plants",
    crouch.tracks.some((track) => track.type === "root") &&
      crouch.tracks.some((track) => track.type === "limb" && track.limb === "rightLeg") &&
      leftOnly.tracks.some((track) => track.type === "limb" && track.limb === "leftLeg") &&
      !leftOnly.tracks.some((track) => track.type === "limb" && track.limb === "rightLeg"),
  );

  // A knee crouch places the hip joints over the ankles from the leg's two
  // lengths: the shank tilted by the crouching ankle's 28 degrees, the thigh
  // by the rest of the knee's flexion.
  const kneeAngle: number = 100;
  const shankTilt: number = (28 * Math.PI) / 180;
  const thighTilt: number = ((kneeAngle - 28) * Math.PI) / 180;
  const kneeLow: IAutoMovieMotionHumanPosture = written(
    AutoMovieMotionHumanTrunk.crouch(context, {
      ...window,
      depth: { type: "knee", degrees: kneeAngle },
      pitch: 0,
    }),
    contact,
  );
  const hipJoint = (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    position(posture, "leftUpperLeg");
  TestValidator.predicate(
    "a knee crouch holds the hip joint at the leg's height over the ankle",
    nclose(
      hipJoint(kneeLow).y - position(kneeLow, "leftFoot").y,
      body.measure.shank * Math.cos(shankTilt) +
        body.measure.thigh * Math.cos(thighTilt),
      1e-3,
    ),
  );
  // Legs held by joint angles alone: the feet are planted where that posture
  // puts the ankles, read by forward kinematics.
  const loose: IAutoMovieMotionHumanPosture = { ...entry, limbs: {} };
  const looseContext = motionActionContext(body, {}, { posture: loose });
  const looseKnee = AutoMovieMotionHumanTrunk.crouch(looseContext, {
    ...window,
    depth: { type: "knee", degrees: kneeAngle },
    pitch: 0,
  });
  const looseLow = reader(looseKnee, loose)(contact);
  const looseAnkle = position(loose, "leftFoot");
  TestValidator.predicate(
    "a knee crouch over legs held by joint angles plants the feet where those angles put them",
    vclose(position(looseLow, "leftFoot"), looseAnkle, 1e-4),
  );
  const heelsUp: IAutoMovieMotionHumanPosture = written(
    AutoMovieMotionHumanTrunk.crouch(context, {
      ...window,
      depth: { type: "knee", degrees: 140, heels: "up" },
      pitch: 0,
    }),
    contact,
  );
  TestValidator.predicate(
    "heels up lift the heel 30 degrees about the toes' joint at the lowest pose",
    nclose(heelsUp.joints.leftToes?.[0] ?? 0, 30, 1e-9) &&
      nclose(heelsUp.joints.rightToes?.[0] ?? 0, 30, 1e-9),
  );

  // The descent's measured order: the pelvis's tilt done at 0.66 of the rise
  // and the ankle's dorsiflexion (here the heel's lift) at 0.88, while the
  // knee still bends until the rise ends.
  const descent: number = 0.1 * phases.end;
  const ordered: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanTrunk.crouch(context, {
      ...window,
      depth: { type: "knee", degrees: 140, heels: "up" },
      pitch: 20,
    });
  const readOrdered = reader(ordered);
  const at = (share: number): IAutoMovieMotionHumanPosture =>
    readOrdered(share * descent);
  const lowest: IAutoMovieMotionHumanPosture = readOrdered(contact);
  TestValidator.predicate(
    "the pelvis peaks at 0.66 and the ankle at 0.88 of the descent, the knee at its end",
    nclose(at(0.66).pitch, lowest.pitch, 1e-9) &&
      at(0.5).pitch - entry.pitch < lowest.pitch - entry.pitch - 1 &&
      nclose(at(0.88).joints.leftToes?.[0] ?? 0, 30, 1e-9) &&
      (at(0.7).joints.leftToes?.[0] ?? 0) < 30 - 1 &&
      hipJoint(at(0.88)).y > hipJoint(lowest).y + 1e-3,
  );
  const inclination = lowest.pitch - entry.pitch +
    (lowest.joints.spine?.[0] ?? 0) - (entry.joints.spine?.[0] ?? 0) +
    (lowest.joints.chest?.[0] ?? 0) - (entry.joints.chest?.[0] ?? 0);
  TestValidator.predicate(
    "the full descent distributes the requested twenty degrees across pelvis and spine",
    nclose(inclination, 20, 1e-6),
  );

  const bowed: IAutoMovieMotionHumanPosture = written(
    AutoMovieMotionHumanTrunk.bow(context, { ...window, angle: 30 }),
    contact,
  );
  const stepped: IAutoMovieMotionHumanPosture = written(
    AutoMovieMotionHumanTrunk.bow(context, {
      ...window,
      angle: 30,
      back: 0.04,
    }),
    contact,
  );
  TestValidator.predicate(
    "a bow pitches by its angle with the hips kept, and back moves them back",
    nclose(bowed.pitch - entry.pitch, 30) &&
      vclose(hips(bowed), hips(entry), 1e-9) &&
      nclose(hips(entry).z - hips(stepped).z, 0.04) &&
      nclose(hips(stepped).x, hips(entry).x),
  );

  const rise: number = 0.1 * phases.end;
  TestValidator.predicate(
    "a bow is weighed by the influence",
    nclose(
      written(
        AutoMovieMotionHumanTrunk.bow(context, { ...window, angle: 30 }),
        rise / 2,
      ).pitch - entry.pitch,
      15,
    ),
  );

  function preparation(anticipation: number): IAutoMovieMotionHumanPreparedPart {
    return AutoMovieMotionHumanTrunk.bow(
      {
        ...context,
        skill: {
          ...context.skill,
          axes: { ...context.skill.axes, anticipation },
        },
      },
      {
        phases,
        start: "contact",
        end: "end",
        angle: 30,
        rise: 0.2,
        fall: 0.1,
        prepares: "contact",
      },
    );
  }
  const novice: IAutoMovieMotionHumanPreparedPart = preparation(0);
  const elite: IAutoMovieMotionHumanPreparedPart = preparation(1);
  const peak: number = contact + 0.2;
  TestValidator.predicate(
    "a bow uses the reported lead to start earlier without moving its peak",
    elite.tracks[0]!.start < novice.tracks[0]!.start &&
      nclose(elite.tracks[0]!.start, contact - elite.variations![0]!.value) &&
      nclose(novice.tracks[0]!.start, contact - novice.variations![0]!.value) &&
      nclose(written(elite, peak).pitch - entry.pitch, 30) &&
      nclose(written(novice, peak).pitch - entry.pitch, 30),
  );

  const counter: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanTrunk.counterbalance(context, {
      ...window,
      time: "contact",
    });
  const counterMotion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: preparedMotion.part({
      contacts: context.entry.supports.map((support) => ({
        ...support,
        start: 0,
        end: 1,
      })),
    }),
    parts: [counter],
  });
  const readCounter = AutoMovieMotionHumanEvaluator.prepareRead(
    body,
    counterMotion,
  );
  const balanced: IAutoMovieMotionHumanPosture = readCounter(
    contact,
    [],
    undefined,
    entry,
  );
  TestValidator.predicate(
    "counterbalance leaves the balanced standing root and ankle plants in place",
    vclose(balanced.root, entry.root) &&
      vclose(position(balanced, "leftFoot"), context.entry.feet.left.ankle, 1e-4) &&
      vclose(position(balanced, "rightFoot"), context.entry.feet.right.ankle, 1e-4),
  );
  TestValidator.predicate(
    "counterbalance keeps both standing plant windows whole",
    context.entry.supports.every((support) =>
      counterMotion.contacts.some(
        ({ part, kind, start, end }) =>
          part === support.part && kind === "plant" && start === 0 && end === 1,
      ),
    ),
  );
}
