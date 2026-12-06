import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { drivenCarrierFixture } from "../../../../tooling/test-runner/src/support/motions/fixtures/drivenCarrierFixture";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Drive a carrier from the same action's moving base root.
 *
 * Scenarios:
 *
 * 1. Translate and turn the performer while both hands stay on their handles.
 * 2. The carrier stops at its root-relative endpoint while the base keeps
 *    moving. The displayed grips stay seated until release.
 * 3. Replaying an interior sample after the stop gives the same placement.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios specify the root, grips, stop and replay.
 * @evidence contracts/development/testing.md#behavioral-verification Uses Custody.push and samples the placed prop and wrists.
 * @evidence contracts/development/testing.md#independent-expectations Computes rigid rotation and translation from the fixture's linear root keys and initial offset.
 */
export async function test_motions_perform_prepared_carrier_live_root(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const prop = drivenCarrierFixture(body);
  const side = ["left", "right"] as const;
  const start: number = 0.4;
  const stop: number = 1.4;
  const finish: number = 1.6;
  const yawRate: number = Math.PI / 30;
  const speed: number = 0.06;
  const chain = AutoMovieMotionHumanChain.subject("actor").play({
    name: "push",
    params: {},
    template: (
      context: IAutoMovieMotionHumanActionContext,
    ): IAutoMovieMotionHumanPrepared => {
      const phases = AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "approach", length: start, fixed: true },
          { name: "travel", length: stop - start, fixed: true },
          { name: "relax", length: finish - stop, fixed: true },
        ],
      });
      const entered = AutoMovieMotionHumanBase.entered(context, { phases });
      const moving: IAutoMovieMotionHumanPreparedRoot = {
        type: "root",
        start,
        end: phases.end,
        blend: "add",
        position: {
          times: [start, finish],
          width: 3,
          degree: 1,
          coefficients: [0, 0, 0, 0, 0, speed],
        },
        rotation: {
          times: [start, finish],
          width: 4,
          degree: 1,
          coefficients: [0, 0, 0, yawRate, 0, 0],
          origins: [0, 0, 0, 1],
        },
      };
      const base: IAutoMovieMotionHumanPreparedPart = {
        ...entered,
        tracks: [...entered.tracks, moving],
      };
      const pushed = AutoMovieMotionHumanCustody.push(
        AutoMovieMotionHumanAuthoring.over(context, [base]),
        {
          phases,
          carrier: prop.subject,
          handles: side.map((hand: AutoMovieHumanSide) => ({ side: hand, site: hand })),
          direction: "push",
          resistance: { type: "force", newtons: 0 },
          start: "travel",
          end: "relax",
          release: "end",
        },
      );
      return AutoMovieMotionHumanAuthoring.prepare(context, {
        phases,
        base,
        parts: [pushed],
      });
    },
  });
  const performance = new AutoMovieMotionHumanPerformance({
    seed: "root-relative-carrier",
    performers: [
      {
        subject: "actor",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    props: [prop],
    composition: chain.node,
  });
  const context = motionActionContext(body, {}, { props: [prop] });
  const offsets: IAutoMovieVector3[] = side.map(
    (hand: AutoMovieHumanSide): IAutoMovieVector3 =>
      AutoMovieMotionHumanGrip.prepareAt(context, {
        side: hand,
        target: { type: "site", entity: prop.subject, site: hand },
      })(0).goal.contact!,
  );
  const frame = performance.prop(prop.subject);
  const bones = performance.bones("actor");
  const sites = side.map((hand: AutoMovieHumanSide) =>
    performance.site(prop.subject, hand),
  );
  const before: IAutoMovieRigidTransform = frame(0.9);
  // Yaw turns the carrier about the calibrated standing root.
  const pivot: IAutoMovieVector3 = context.entry.pose.root!.translation;
  const dx: number = prop.frame.position.x - pivot.x;
  const dz: number = prop.frame.position.z - pivot.z;
  for (const t of [start, 0.9, stop, 1.53, 0.62]) {
    const elapsed: number = Math.min(t, stop) - start;
    const angle: number = yawRate * elapsed;
    const sine: number = Math.sin(angle);
    const cosine: number = Math.cos(angle);
    const expected: IAutoMovieVector3 = {
      x: pivot.x + dx * cosine + dz * sine,
      y: prop.frame.position.y,
      z: pivot.z - dx * sine + dz * cosine + speed * elapsed,
    };
    const actual = frame(t);
    TestValidator.predicate(
      `carrier origin at ${t} s, actual ${JSON.stringify(actual.position)}, expected ${JSON.stringify(expected)}`,
      vclose(actual.position, expected, 1e-9),
    );
    TestValidator.predicate(
      `carrier rotation at ${t} s`,
      qclose(
        actual.rotation,
        {
          x: 0,
          y: Math.sin(angle / 2),
          z: 0,
          w: Math.cos(angle / 2),
        },
        1e-9,
      ),
    );
    const shown = bones(t);
    for (const [i, hand] of side.entries()) {
      const wrist = shown[AutoMovieEngineBoneIndex[`${hand}Hand`]]!;
      const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        wrist.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(wrist.worldRotation, offsets[i]!),
      );
      TestValidator.predicate(
        `${hand} grip remains on its handle at ${t} s`,
        vclose(
          contact,
          sites[i]!(t).position,
          AutoMovieEngineFilmTolerance.SITE,
        ),
      );
    }
  }
  TestValidator.predicate(
    "interior origin replays",
    vclose(frame(0.9).position, before.position, 1e-10),
  );
  TestValidator.predicate(
    "interior rotation replays",
    qclose(frame(0.9).rotation, before.rotation, 1e-10),
  );
}
