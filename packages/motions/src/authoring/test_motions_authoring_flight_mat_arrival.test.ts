import {
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFlight,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Pins the finite receiving layer's first arrival and normal compression.
 *
 * Scenarios:
 * 1. A rotating performer crosses the top outline with the feet first.
 * 2. The arriving material point's angular rate contributes to the inward
 *    speed that both the displayed performer and mat layer receive.
 * 3. Moving only the finite mat aside refuses the same approach.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify finite arrival, rotation and a missed face.
 * @evidence contracts/development/testing.md#behavioral-verification The public Flight command binds a real material face and public playback reads its prepared human track.
 * @evidence contracts/development/testing.md#independent-expectations The rotation of a material point about the root and the closed critical-damping equation predict the recorded compression independently.
 */
export async function test_motions_authoring_flight_mat_arrival(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const identity = AutoMovieEngineQuaternion.identity();
  const mat: IAutoMovieMotionHumanProp = {
    subject: "mat",
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
    points: {},
    affordances: [
      {
        id: "top",
        kind: "surface",
        width: 2.2,
        depth: 2.2,
        extent: null,
        frame: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: identity,
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    ],
  };
  const outside: IAutoMovieMotionHumanProp = {
    ...mat,
    subject: "miss",
    frame: { ...mat.frame, position: { x: 8, y: 0, z: 0 } },
  };
  const context = motionActionContext(
    body,
    {},
    { at: { x: 0, y: 0.38, z: 0 }, props: [mat, outside] },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "fall", length: 0.8, fixed: true, event: false },
      { name: "bearing", length: 0.4, fixed: true, event: false },
    ],
  });
  const origin: IAutoMovieVector3 = context.entry.posture.root;
  const velocity: IAutoMovieVector3 = { x: 0, y: -0.8, z: 0 };
  const pitch = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 1,
    y: 0,
    z: 0,
  });
  const fall = AutoMovieMotionHumanPose.root(context, {
    phases,
    frame: "world",
    keys: [
      {
        time: "start",
        root: { position: origin, rotation: identity },
        velocity,
      },
      {
        time: "bearing",
        root: {
          position: { ...origin, y: origin.y + velocity.y * 0.8 },
          rotation: pitch(22),
        },
        velocity,
      },
    ],
  });
  const under = AutoMovieMotionHumanAuthoring.over(context, [fall]);
  const props = {
    phases,
    mat: { type: "site", entity: "mat", site: "top" },
    start: "start",
    through: "bearing",
    end: "end",
    land: "feet",
    frequency: 2.5,
    travel: 0.2,
  } as const;
  const landing = AutoMovieMotionHumanFlight.landOnMat(under, props);
  const time: number = landing.events.find(
    (event): boolean => event.name === "touchdown",
  )!.time;
  const contact = landing.contacts[0]!;
  const material = contact.material!;
  TestValidator.predicate("the finite foot witness is attached at first bearing", (
    time > 0.2 && time < 0.8 && Math.abs(material.clearance) < 0.0001 &&
    Math.abs(material.point.x) < 1.1 && Math.abs(material.point.z) < 1.1 &&
    nclose(contact.start * phases.end, time, 1e-10)
  ));
  const onlyAir = AutoMovieMotionHumanEvaluator.prepareRead(
    body,
    AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: fall,
      parts: [],
    }),
  );
  const supported = AutoMovieMotionHumanEvaluator.prepareRead(
    body,
    AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: fall,
      parts: [landing],
    }),
  );
  const shown = (t: number): IAutoMovieMotionHumanPosture => supported(
    t,
    [],
    undefined,
    context.entry.posture,
  );
  const h: number = 0.0003;
  const before: IAutoMovieMotionHumanPosture = onlyAir(
    time - h,
    [],
    undefined,
    context.entry.posture,
  );
  const after: IAutoMovieMotionHumanPosture = onlyAir(
    time + h,
    [],
    undefined,
    context.entry.posture,
  );
  const omega: number = ((after.pitch - before.pitch) * Math.PI) / (360 * h);
  const normalSpeed: number = -velocity.y + omega * (material.point.z - origin.z);
  const elapsed: number = 0.1;
  const w: number = 2 * Math.PI * props.frequency;
  const staticDepth: number = AutoMovieEngineGravity.STANDARD / w ** 2;
  const expected: number = staticDepth + ((normalSpeed - w * staticDepth) * elapsed - staticDepth) * Math.exp(-w * elapsed);
  const drive = landing.tracks.find((track) => track.type === "prop")!;
  const propRate: number = -drive.position.coefficients[5]!;
  TestValidator.predicate("the shared response carries the off-axis material velocity", (
    Math.abs(normalSpeed + velocity.y) > 0.01 && nclose(propRate, normalSpeed, 0.003) &&
    nclose(shown(time).root.y - shown(time + elapsed).root.y, expected, 0.0001)
  ));
  TestValidator.predicate(
    "the same fall misses a laterally displaced finite face",
    captureRefusal(AutoMovieMotionHumanRefusal, () => AutoMovieMotionHumanFlight.landOnMat(under, { ...props, mat: { ...props.mat, entity: "miss" } })) !== undefined,
  );
}
