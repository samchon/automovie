import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Derives the grip's freedom in the resting hand's frame.
 *
 * Scenarios:
 *
 * 1. Round power grips follow the grip's forward axis in two site orientations.
 * 2. Longer bars slide half their excess breadth each way. A narrow bar holds.
 * 3. A hook keeps the bar axis and allows a 45-degree palm-normal diagonal.
 * 4. Three ungripped bearing surfaces permit turns about the palm normal.
 * 5. A precision grip, a non-round handle and a button keep the frame fixed.
 * 6. A missing affordance gives the authored site in a typed refusal.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the affordance branches, axes and slide and turn bounds.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public grip-freedom command with one rigid prop and the two hands of a recorded body.
 * @evidence contracts/development/testing.md#independent-expectations A sphere centered at each palm has known breadth 8 cm. Public hand frames give the local anatomical axes.
 */
export async function test_motions_compose_contact_freedom_derived(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const rest: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation,
  };
  const round: IAutoMovieAffordance = {
    id: "round",
    kind: "handle",
    frame: {
      translation: rest.position,
      rotation,
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
    symmetry: "round",
    aperture: 0.04,
  };
  const hands: readonly [AutoMovieHumanoidBone, AutoMovieHumanoidBone] = [
    "leftHand",
    "rightHand",
  ];
  const measured: IAutoMovieMotionHumanBody = {
    ...body,
    colliders: {
      bones: hands,
      segments: hands.map(
        (
          bone: AutoMovieHumanoidBone,
          i: number,
        ): IAutoMovieMotionHumanColliders.ISegment => ({
          bone,
          offset:
            body.surfaces.sockets[i === 0 ? "palmLeft" : "palmRight"].point,
          rotation,
          shapes: [
            {
              id: bone,
              kind: "sphere",
              radius: PALM_RADIUS,
              material: "solid",
              transform: rest,
            },
          ],
        }),
      ),
    },
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    measured,
    {},
    {
      props: [
        {
          subject: "fixture",
          frame: {
            ...rest,
            rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
              x: 0,
              y: 0,
              z: 1,
            })(90),
          },
          points: {},
          shapes: [
            {
              id: "solid",
              kind: "sphere",
              radius: 0.02,
              material: "solid",
              transform: rest,
            },
          ],
          affordances: [
            round,
            {
              ...round,
              id: "skew",
              frame: {
                ...round.frame,
                rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
                  x: 0,
                  y: 1,
                  z: 0,
                })(61),
              },
            },
            { ...round, id: "long", length: 0.5 },
            { ...round, id: "medium", length: 0.3 },
            { ...round, id: "short", length: 0.01 },
            { ...round, id: "surface", kind: "surface", symmetry: "half" },
            { ...round, id: "ledge", kind: "ledge", symmetry: "half" },
            {
              ...round,
              id: "stack-top",
              kind: "stack-top",
              symmetry: "half",
              extent: [
                { x: 0, y: 0, z: 0 },
                { x: 1, y: 0, z: 0 },
                { x: 0, y: 0, z: 1 },
              ],
            },
            { ...round, id: "half", symmetry: "half" },
            { ...round, id: "button", kind: "button", symmetry: "half" },
          ],
        },
      ],
    },
  );
  function freedom(
    side: AutoMovieHumanSide,
    site: string,
    grip: AutoMovieGripKind,
  ): IAutoMovieMotionContactFreedom {
    return AutoMovieMotionHumanGrip.freedom(context, {
      side,
      target: { type: "site", entity: "fixture", site },
      grip,
    });
  }

  for (const side of ["left", "right"] as const) {
    const bones: (
      | Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">
      | undefined
    )[] = [];
    bones[AutoMovieEngineBoneIndex[`${side}Hand`]] = {
      worldPosition: rest.position,
      worldRotation: rotation,
    };
    const grip: IAutoMovieMotionHumanHand.IFrame =
      AutoMovieMotionHumanHandFrame.prepareOf(
        body,
        side,
        "grip",
        "flat",
      )(bones);
    const palm: IAutoMovieMotionHumanHand.IFrame =
      AutoMovieMotionHumanHandFrame.prepareOf(
        body,
        side,
        "palm",
        "flat",
      )(bones);
    const relaxed: IAutoMovieMotionHumanHand.IFrame =
      AutoMovieMotionHumanHandFrame.prepareOf(
        body,
        side,
        "palm",
        "relaxed",
      )(bones);
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.addScaled(
        grip.forward,
        grip.normal,
        -AutoMovieEngineVector3.dot(grip.forward, grip.normal),
      ),
    );
    const cylinder: IAutoMovieMotionContactFreedom = freedom(
      side,
      "round",
      "power",
    );
    TestValidator.predicate(
      `${side} round power grip`,
      cylinder.type === "cylinder" &&
        cylinder.slide === undefined &&
        vclose(cylinder.axis, axis, ROUNDING),
    );
    const skew: IAutoMovieMotionContactFreedom = freedom(side, "skew", "power");
    TestValidator.predicate(
      `${side} rotated site keeps the wrapped axis in the hand's frame`,
      skew.type === "cylinder" &&
        skew.slide === undefined &&
        vclose(skew.axis, axis, ROUNDING),
    );

    const long: IAutoMovieMotionContactFreedom = freedom(side, "long", "power");
    const medium: IAutoMovieMotionContactFreedom = freedom(
      side,
      "medium",
      "power",
    );
    TestValidator.predicate(
      `${side} slide is half the bar's excess over the 8 cm palm breadth`,
      long.type === "cylinder" &&
        medium.type === "cylinder" &&
        long.slide !== undefined &&
        medium.slide !== undefined &&
        nclose(
          long.slide.back,
          (0.5 - 2 * PALM_RADIUS) / 2,
          BREADTH_ROUNDING,
        ) &&
        nclose(
          medium.slide.back,
          (0.3 - 2 * PALM_RADIUS) / 2,
          BREADTH_ROUNDING,
        ) &&
        nclose(long.slide.back, long.slide.ahead, ROUNDING) &&
        nclose(medium.slide.back, medium.slide.ahead, ROUNDING) &&
        nclose(long.slide.back - medium.slide.back, 0.1, ROUNDING),
    );
    const short: IAutoMovieMotionContactFreedom = freedom(
      side,
      "short",
      "power",
    );
    TestValidator.predicate(
      `${side} short bar has no slide`,
      short.type === "cylinder" && short.slide === undefined,
    );

    const hook: IAutoMovieMotionContactFreedom = freedom(side, "round", "hook");
    TestValidator.predicate(
      `${side} hook axis and diagonal`,
      hook.type === "hook" &&
        vclose(hook.axis, axis, ROUNDING) &&
        vclose(
          hook.across,
          AutoMovieEngineVector3.normalize(relaxed.normal),
          ROUNDING,
        ) &&
        hook.diagonal === 45,
    );
    for (const site of ["surface", "ledge", "stack-top"]) {
      const slab: IAutoMovieMotionContactFreedom = freedom(side, site, "power");
      TestValidator.predicate(
        `${side} ${site} turns about its palm normal`,
        slab.type === "slab" &&
          slab.turn === undefined &&
          vclose(
            slab.normal,
            AutoMovieEngineVector3.normalize(palm.normal),
            ROUNDING,
          ),
      );
    }
  }

  TestValidator.equals(
    "precision grip",
    freedom("left", "round", "precision").type,
    "fixed",
  );
  TestValidator.equals(
    "non-round handle",
    freedom("left", "half", "power").type,
    "fixed",
  );
  TestValidator.equals(
    "button",
    freedom("left", "button", "precision").type,
    "fixed",
  );
  let refusal: unknown;
  try {
    freedom("left", "missing", "power");
  } catch (error) {
    refusal = error;
  }
  TestValidator.predicate(
    "a missing site is a grip refusal with the authored id",
    refusal instanceof AutoMovieMotionHumanRefusal &&
      refusal.kind === "reach" &&
      refusal.axis === "affordance" &&
      refusal.value === "missing",
  );
}
const ROUNDING: number = 1e-9;
const PALM_RADIUS: number = 0.04;

const BREADTH_ROUNDING: number = 1e-8;
