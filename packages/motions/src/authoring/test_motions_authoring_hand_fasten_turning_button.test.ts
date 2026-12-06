import {
  AutoMovieArchetypeArticulation,
  AutoMovieArchetypeFrame,
} from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { ZERO } from "../internal/reference-frames/ZERO";
import { ORIGIN as IDENTITY } from "../internal/reference-frames/ORIGIN";

/**
 * A hinge turns both faces and the button collider during a slider stroke.
 *
 * Scenarios:
 * 1. Closing and opening advance two independent coordinates on one clock,
 *    reaching and holding the exact stops without exceeding either range.
 * 2. Both pads stay on their moving material faces at shuffled instants.
 * 3. The ends and centre clear a smaller slot whose edge is crossed earlier.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two coordinates, pad contact and interior aperture violation.
 * @evidence contracts/development/testing.md#behavioral-verification Places Hand.fasten in a performance and reads its held articulation states, displayed pads and driven material sites.
 * @evidence contracts/development/testing.md#independent-expectations The quintic shares and the local face line give independent travel and clearance expectations.
 */
export async function test_motions_authoring_hand_fasten_turning_button(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry = motionActionContext(
    body,
    {},
    {
      offset: 4,
      posture: {
        root: ZERO,
        yaw: 0,
        pitch: 0,
        roll: 0,
        limbs: {},
        joints: {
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
  );
  const thumbPad = AutoMovieMotionHumanHandFrame.prepareOfPose(
    body,
    "right",
    "thumbPad",
  );
  const indexPad = AutoMovieMotionHumanHandFrame.prepareOfPose(
    body,
    "right",
    "indexPad",
  );
  const thumb: IAutoMovieVector3 = thumbPad(entry.entry.pose).point;
  const index: IAutoMovieMotionHumanHand.IFrame = indexPad(entry.entry.pose);
  const middle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(thumb, index.point)(
    0.5,
  );
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    index.normal,
  );
  const rotation = AutoMovieEngineMath.rotationBetween(UP, normal);
  const through: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    { x: 0, y: 0, z: 1 },
  );
  const wrist = body.poseResolution.prepareBones(["rightHand"]).map(
    entry.entry.pose,
  )[AutoMovieEngineBoneIndex.rightHand]!;
  const room: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(wrist.worldPosition, middle),
    normal,
  );
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    middle,
    normal,
    Math.min(0, room - 0.01),
  );
  const box: IAutoMoviePhysicalShapeBox = {
    id: "box",
    kind: "box",
    material: "button",
    halfExtents: { x: 0.011, y: 0.004, z: 0.008 },
    transform: { position: centre, rotation },
  };
  const phases = AutoMovieMotionHumanPhases.sequence(entry, {
    phases: [
      { name: "approach", length: 1, fixed: true },
      { name: "pinch", length: 1, fixed: true },
      { name: "release", length: 1, fixed: true },
    ],
  });
  const request = {
    phases,
    side: "right",
    start: "start",
    time: "pinch",
    holdEnd: "release",
    end: "end",
    fastener: {
      type: "button",
      button: target("thumb"),
      opposite: target("index"),
      opening: target("opening"),
      turn: { hinge: "turn", open: -ANGLE, closed: ANGLE },
    },
  } as const;

  function fixture(height: number, opened: boolean): IAutoMovieMotionHumanActionContext {
    const across: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      X,
    );
    const slider: IAutoMovieAffordance = {
      ...site("slide", "slider", centre, AutoMovieEngineMath.rotationBetween(X, through)),
      travel: STROKE,
    };
    const turn: IAutoMovieAffordance = {
      ...site("turn", "hinge", centre, AutoMovieEngineMath.rotationBetween(UP, across)),
      travel: ANGLE,
      reverse: ANGLE,
      rides: slider.id,
      parts: [box.id],
    };
    const first: IAutoMovieAffordance = {
      ...site("thumb", "surface", AutoMovieEngineVector3.addScaled(centre, normal, box.halfExtents.y), rotation),
      rides: turn.id,
      materialPart: box.id,
    };
    const other: IAutoMovieAffordance = {
      ...site("index", "surface", AutoMovieEngineVector3.addScaled(centre, normal, -box.halfExtents.y),
        AutoMovieEngineMath.rotationBetween(UP, AutoMovieEngineVector3.scale(normal, -1))),
      rides: turn.id, materialPart: box.id,
    };
    const opening: IAutoMovieAffordance = {
      ...site("opening", "aperture", AutoMovieEngineVector3.addScaled(
        AutoMovieEngineVector3.addScaled(centre, through, STROKE / 2), normal, -height / 2,
      ), rotation),
      width: 0.024, height, materialPart: "placket",
    };
    const affordances: readonly IAutoMovieAffordance[] = [
      slider,
      turn,
      first,
      other,
      opening,
    ];
    const project = AutoMovieArchetypeArticulation.prepare(SUBJECT, {
      parts: [],
      affordances: [...affordances],
    });
    const prop: IAutoMovieMotionHumanProp = {
      subject: SUBJECT,
      frame: IDENTITY,
      points: {},
      fixed: true,
      affordances,
      shapes: [box],
      articulate: (state): IAutoMovieMotionHumanProp.IPosed => {
        const posed = project(new Map(Object.entries(state)));
        const moved = AutoMovieArchetypeFrame.move(posed.motion(turn), {
          ...box.transform,
          translation: centre,
          scale: SCALE,
        });
        return {
          affordances: affordances.map(
            (face): IAutoMovieAffordance => ({
              ...face,
              frame: posed.frame(face.id)!,
            }),
          ),
          shapes: [
            {
              ...box,
              transform: {
                position: moved.translation,
                rotation: moved.rotation,
              },
            },
          ],
        };
      },
    };
    return {
      ...entry,
      prop: () => ({
        prop,
        frame: () => IDENTITY,
        state: () =>
          opened ? { slide: 0, turn: -ANGLE } : { slide: STROKE, turn: ANGLE },
      }),
    };
  }

  const context: IAutoMovieMotionHumanActionContext = fixture(0.014, true);
  const close: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanHand.fasten(
    context,
    request,
  );
  const closed: IAutoMovieMotionHumanActionContext = fixture(0.014, false);
  const open: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanHand.fasten(
    closed,
    { ...request, direction: "open" },
  );
  assert.deepEqual(
    close.drives.map(({ articulation }) => articulation),
    ["slide", "turn"],
  );
  assert.deepEqual(
    close.inputs.map(({ target: site }) => site),
    [target("thumb")],
  );
  function place(
    context: IAutoMovieMotionHumanActionContext,
    part: IAutoMovieMotionHumanPreparedPart,
  ): AutoMovieMotionHumanPerformance {
    const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
      context,
      {
        phases,
        base: AutoMovieMotionHumanBase.entered(context, { phases }),
        parts: [part],
      },
    );
    return new AutoMovieMotionHumanPerformance({
      seed: "turning button",
      performers: [{
        subject: "wearer", body, at: ZERO, yaw: 0,
        proficiency: { type: "level", level: "trained" },
      }],
      props: [context.prop(SUBJECT).prop],
      composition: AutoMovieMotionHumanChain.subject("wearer").play({
        name: "fasten", params: {}, reads: [SUBJECT], template: () => motion,
      }).node,
    });
  }
  const closing: AutoMovieMotionHumanPerformance = place(context, close);
  const opening: AutoMovieMotionHumanPerformance = place(closed, open);
  const closeState: (time: number) => Record<string, number> = closing.state(
    SUBJECT,
  );
  const openState: (time: number) => Record<string, number> = opening.state(
    SUBJECT,
  );
  const material = context.prop(SUBJECT).prop.articulate!;
  const thumbFace: (time: number) => IAutoMovieRigidTransform = closing.site(
    SUBJECT,
    "thumb",
  );
  const indexFace: (time: number) => IAutoMovieRigidTransform = closing.site(
    SUBJECT,
    "index",
  );
  const pose: (time: number) => IAutoMoviePose = closing.pose("wearer");
  for (const [time, share] of [
    [2, 1],
    [1.25, 53 / 512],
    [1.5, 0.5],
    [1, 0],
    [1.75, 459 / 512],
    [2 - Number.EPSILON, 1],
    [2.25, 1],
    [1.25, 53 / 512],
  ] as const) {
    const shownTravel: Record<string, number> = closeState(time);
    const { slide: travel, turn: angle } = shownTravel;
    const { slide: reversed, turn: turned } = openState(time);
    assert.ok(
      travel! >= 0 && travel! <= STROKE && Math.abs(angle!) <= ANGLE,
      `closing left its articulation range at ${time}s: ${travel}m, ${angle}°`,
    );
    assert.ok(
      reversed! >= 0 && reversed! <= STROKE && Math.abs(turned!) <= ANGLE,
      `opening left its articulation range at ${time}s: ${reversed}m, ${turned}°`,
    );
    if (time === 1 || time >= 2) {
      assert.equal(travel, STROKE * share);
      assert.equal(angle, ANGLE * (2 * share - 1));
      assert.ok(
        reversed === STROKE * (1 - share),
        `opening slider stop at ${time}s: ${reversed}`,
      );
      assert.equal(turned, ANGLE * (1 - 2 * share));
    } else {
      assert.ok(nclose(travel!, STROKE * share, 1e-10));
      assert.ok(nclose(angle!, ANGLE * (2 * share - 1), 1e-10));
      assert.ok(nclose(reversed!, STROKE * (1 - share), 1e-10));
      assert.ok(nclose(turned!, ANGLE * (1 - 2 * share), 1e-10));
    }
    const posed: IAutoMovieMotionHumanProp.IPosed = material(shownTravel);
    if (time <= 2) {
      const shown: IAutoMoviePose = pose(time);
      assert.ok(
        vclose(
          thumbPad(shown).point,
          thumbFace(time).position,
          AutoMovieEngineFilmTolerance.SITE,
        ),
      );
      assert.ok(
        vclose(
          indexPad(shown).point,
          indexFace(time).position,
          AutoMovieEngineFilmTolerance.SITE,
        ),
      );
    }
    const expected: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      centre,
      through,
      STROKE * share,
    );
    assert.ok(vclose(posed.shapes![0]!.transform.position, expected, 1e-9));
  }

  // At share 1/4 the box centre is 6.5 mm behind the plane. On its top
  // face, sawed through the plane at that instant, y = h cos(a) - z sin(a).
  const angle: number = -ANGLE * Math.PI / 360;
  const z: number = (STROKE / 4 - box.halfExtents.y * Math.sin(angle)) / Math.cos(angle);
  const y: number = box.halfExtents.y * Math.cos(angle) - z * Math.sin(angle);
  assert.ok(
    Math.abs(z) < box.halfExtents.z && y - 0.003 > AutoMovieEngineFilmTolerance.RIGID,
  );
  assert.ok(box.halfExtents.y - 0.003 < AutoMovieEngineFilmTolerance.RIGID);
  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanHand.fasten(fixture(0.006, true), request),
  );
  assert.equal(refusal?.kind, "affordance");
  assert.equal(refusal?.axis, "fastener.opening");
}

function site(id: string, kind: IAutoMovieAffordance["kind"], translation: IAutoMovieVector3, rotation: IAutoMovieRigidTransform["rotation"]): IAutoMovieAffordance {
  return {
    id,
    kind,
    extent: null,
    frame: { translation, rotation, scale: SCALE },
  };
}

function target(site: string): IAutoMovieMotionFrameTargetSite {
  return { type: "site", entity: SUBJECT, site };
}

const SUBJECT: string = "turning-button";
const ANGLE: number = 18;
const STROKE: number = 0.026;
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const SCALE: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
