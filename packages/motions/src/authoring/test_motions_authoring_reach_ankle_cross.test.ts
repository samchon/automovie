import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSeated,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { ankleCrossFixture } from "../../../../tooling/test-runner/src/support/motions/fixtures/ankleCrossFixture";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A seated leg reaches the named point of the other thigh and returns.
 *
 * Scenarios:
 * 1. The calibrated hip brings the ankle to the other thigh while the seat
 *    and carrying foot stay fixed, holds it and returns it to its entry plant.
 * 2. A standing entry refuses for its base, and the ordinary hip on an
 *    ordinary chair refuses the same figure-four goal for reach.
 */
export async function test_motions_authoring_reach_ankle_cross(): Promise<void> {
  const { body, seat } = ankleCrossFixture();
  const context = afterSeating(body, seat, "slump");
  const phases = AutoMovieMotionHumanPhases.of(context, {
    approach: 0.85,
    hold: 0.3,
    release: 0.85,
  });
  const target: IAutoMovieMotionFrameTargetSegment = {
    type: "segment",
    link: "leftUpperLeg",
    share: 1,
  };
  const options = {
    type: "ankleCross",
    phases,
    side: "right",
    target,
    contact: "contact",
    release: "release",
    back: "end",
  } as const;
  const cross = AutoMovieMotionHumanReach.leg(context, options);
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [cross],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  function at(time: number): IAutoMovieResolvedBones {
    return body.poseResolution.resolveMap(
      display(read(time, [], undefined, context.entry.posture)),
    );
  }
  const contact: number = phases.time("contact");
  const release: number = phases.time("release");
  const initial = at(0);
  const station = initial[AutoMovieEngineBoneIndex.leftLowerLeg]!.worldPosition;
  const right: number = AutoMovieEngineBoneIndex.rightFoot;
  const left: number = AutoMovieEngineBoneIndex.leftFoot;
  const rest = context.entry.feet;
  const landed = at(contact);
  const crossed: IAutoMovieVector3 = landed[right]!.worldPosition;
  TestValidator.predicate(
    "the raised ankle reaches above the named thigh station",
    Math.hypot(crossed.x - station.x, crossed.z - station.z) <=
      AutoMovieEngineFilmTolerance.SELF &&
      crossed.y > station.y,
  );
  const gap = prepareThighGap(body);
  const distance = gap(landed);
  TestValidator.predicate(
    "the raised ankle bears within a millimetre without penetrating the thigh",
    distance >= 0 && distance <= AutoMovieEngineFilmTolerance.REFINEMENT,
  );
  TestValidator.predicate(
    "the ankle rests on the thigh between the two events",
    vclose(at((contact + release) / 2)[right]!.worldPosition, crossed, 1e-9),
  );
  const seatSocket = body.surfaces.sockets.seat;
  const seatPoint =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      seatSocket,
    );
  const seatBone = AutoMovieEngineBoneIndex[seatSocket.bone];
  const initialSeat = seatPoint(initial[seatBone]!);
  for (const time of [release, contact / 2, contact, phases.end]) {
    const bones = at(time);
    TestValidator.predicate(
      `the carrying foot stays planted at ${time} s`,
      vclose(
        bones[left]!.worldPosition,
        rest.left.ankle,
        AutoMovieEngineFilmTolerance.REFINEMENT,
      ),
    );
    TestValidator.predicate(
      `the displayed seat socket stays on its support at ${time} s`,
      vclose(
        seatPoint(bones[seatBone]!),
        initialSeat,
        AutoMovieEngineFilmTolerance.REFINEMENT,
      ),
    );
  }
  TestValidator.predicate(
    "the returning ankle lands at its entry plant",
    vclose(
      at(phases.end)[right]!.worldPosition,
      rest.right.ankle,
      AutoMovieEngineFilmTolerance.REFINEMENT,
    ),
  );
  TestValidator.predicate(
    "the hold identifies the other thigh and preserves the seat",
    motion.contacts.some(
      ({ kind, support }) =>
        kind === "bear" &&
        support.kind === "person" &&
        support.bone === target.link,
    ) &&
      motion.contacts.some(
        ({ part, start, end }) => part === "seat" && start === 0 && end === 1,
      ),
  );
  const refused = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanReach.leg(motionActionContext(body, {}), options),
  );
  TestValidator.predicate(
    "the ankle cross requires a stationary seat with grounded feet",
    refused?.kind === "base" && refused.axis === "base",
  );

  const ordinary = await humanFixtureBody("m-average");
  const { ankleHeight, shank, thighRadius } = ordinary.measure;
  const uncalibrated = afterSeating(ordinary, {
    ...seat,
    at: { ...seat.at, y: ankleHeight + shank - thighRadius },
  });
  const unreachable = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanReach.leg(uncalibrated, options),
  );
  TestValidator.predicate(
    "the ordinary seated hip refuses a figure-four fit",
    unreachable?.kind === "reach" && unreachable.axis === "target",
  );
}

/** Measure the displayed material gap without using the ankle fitting path. */
function prepareThighGap(
  body: IAutoMovieMotionHumanBody,
): (bones: IAutoMovieResolvedBones) => number {
  function segmentsFor(...names: readonly AutoMovieHumanoidBone[]) {
    return body.colliders.segments.flatMap((segment) => {
      const name = names.find((bone) => bone === segment.bone);
      if (name === undefined) return [];
      const slot = AutoMovieEngineBoneIndex[name];
      function place(bones: IAutoMovieResolvedBones): IAutoMovieRigidTransform {
        const { worldPosition, worldRotation } = bones[slot]!;
        return AutoMovieEngineRigidTransform.prepareCompose({
          position: worldPosition,
          rotation: worldRotation,
        })({ position: segment.offset, rotation: segment.rotation });
      }
      return segment.shapes.map((shape: IAutoMoviePhysicalShape) => ({
        shape,
        place,
      }));
    });
  }
  const thigh = segmentsFor("leftUpperLeg");
  const ankle = segmentsFor("rightLowerLeg", "rightFoot");
  const distances = thigh.flatMap((fixed) =>
    ankle.map((moving) => {
      const distance = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
        fixed.shape,
        moving.shape,
      );
      return (bones: IAutoMovieResolvedBones): number =>
        distance(fixed.place(bones), moving.place(bones));
    }),
  );
  return (bones) => Math.min(...distances.map((distance) => distance(bones)));
}

/** Enter on the displayed posture and active supports after a completed sit. */
function afterSeating(
  body: IAutoMovieMotionHumanBody,
  seat: IAutoMovieMotionHumanSeated.ISeat,
  back: "upright" | "slump" = "upright",
): IAutoMovieMotionHumanActionContext {
  const entry = motionActionContext(body, {});
  const seating = AutoMovieMotionHumanBase.prepareSeating(entry, {
    seat,
    back,
  });
  const down = AutoMovieMotionHumanPhases.sequence(entry, {
    phases: [{ name: "lower", length: seating.end, fixed: true, event: false }],
  });
  const seated = AutoMovieMotionHumanAuthoring.prepare(entry, {
    phases: down,
    base: seating.part,
    parts: [],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, seated);
  return motionActionContext(
    body,
    {},
    {
      posture: read(
        AutoMovieEngineMath.adjacentFloat64(seated.end, false),
        [],
        undefined,
        entry.entry.posture,
      ),
      base: seated.ends!,
      supports: seated.contacts.filter(({ end }): boolean => end === 1),
    },
  );
}
