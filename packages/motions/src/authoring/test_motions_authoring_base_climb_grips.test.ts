import { AutoMovieArchetypeLadder } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBaseClimbLadder,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { testAffordance } from "../../../../tooling/test-runner/src/support/motions/testAffordance";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pin rung and rail grips on the fixed material of an authored climb.
 *
 * Scenarios:
 * 1. With the same one-rung climb and no upper landing, the two grip choices
 *    hold their own material and alternate hands and feet with three contacts
 *    throughout the four movement beats. Both routes end in a hang.
 * 2. Rail grip targets replay after out-of-order reads. A missing rail refuses
 *    the rail route while the same ladder still admits rung grips.
 * 3. A rail-grip climb to a fixed landing keeps both hands on rails through
 *    the transfer and ends standing on that landing.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names both grip sequences, a missing rail, a landing transfer and replay.
 * @evidence contracts/development/testing.md#behavioral-verification Evaluates prepared Base climb plans on physical ladder and landing fixtures.
 * @evidence contracts/development/testing.md#independent-expectations The fixture's material cylinders define the grip axes. A four-beat climb moves one of four limbs at a time after the initial grip, and the rail-only transfer declares no hand grip on a rung.
 */
export async function test_motions_authoring_base_climb_grips(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const ladder: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "ladder",
    AutoMovieArchetypeLadder.create({
      kind: "fixed",
      rungs: 5,
      spacing: 0.3,
      width: 0.41,
      rungDiameter: 0.03,
    }),
    { at: { x: 0, y: 0, z: 0.35 }, yaw: 180, fixed: true },
  );
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [ladder] },
  );
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  for (const grips of ["rungs", "rails"] as const) {
    const route: IAutoMovieMotionHumanBaseClimbLadder = {
      type: "ladder",
      ladder: "ladder",
      rungs: 1,
      grips,
    };
    const motion: IAutoMovieMotionHumanPrepared = placed(context, route);
    assert.equal(motion.ends?.kind, "hanging");
    const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    for (const limb of [
      "rightHand",
      "rightFoot",
      "leftHand",
      "leftFoot",
    ] as const) {
      const release: number = cue(motion, `${limb}Release1`);
      const arrival: number = cue(motion, `${limb}Contact1`);
      assert.ok(release < arrival);
      const middle: number = (release + arrival) / 2;
      const share: number = middle / motion.end;
      const carrying: IAutoMovieMotionHumanPreparedContact[] = motion.contacts.filter(
        ({ start, end }) => start <= share && share < end,
      );
      assert.equal(carrying.length, 3);
      assert.ok(carrying.every(({ part }) => part !== limb));

      const before: IAutoMovieResolvedBones = bones(middle);
      bones(release);
      const replay: IAutoMovieResolvedBones = bones(middle);
      for (const contact of carrying) {
        if (contact.kind !== "grip") continue;
        assert.equal(contact.support.kind, "prop");
        if (contact.support.kind !== "prop") continue;
        assert.equal(contact.support.subject, "ladder");
        const site: string = contact.support.point!.split("@")[0]!;
        assert.match(site, grips === "rails" ? /Rail$/ : /^rung\d+$/);
        const affordance: IAutoMovieAffordance = ladder.affordances!.find(
          ({ id }) => id === site,
        )!;
        const center: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          ladder.frame.position,
          AutoMovieEngineQuaternion.rotateVector(
            ladder.frame.rotation,
            affordance.frame.translation,
          ),
        );
        const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.multiply(
            ladder.frame.rotation,
            affordance.frame.rotation,
          ),
          { x: 1, y: 0, z: 0 },
        );
        const socket = body.surfaces.sockets[contact.part === "leftHand"
          ? "gripLeft"
          : "gripRight"];
        const point = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
          socket,
        );
        const index: number = AutoMovieEngineBoneIndex[socket.bone];
        const shown: IAutoMovieVector3 = point(before[index]!).point;
        const distance: number = AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.cross(
            AutoMovieEngineVector3.subtract(shown, center),
            axis,
          ),
        );
        if (distance > 0.01) {
          const authored = motion.tracks.find((track) => track.type === "posture")?.read(
            middle,
          );
          const side = contact.part === "leftHand" ? "left" : "right";
          assert.fail(`${contact.part} at ${site} is ${distance} m from its bar during ${limb} at ${middle} s: ${JSON.stringify({
            center, axis, shown,
            root: authored?.root,
            goal: authored?.limbs[`${side}Arm`],
            shoulder: before[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition,
            elbow: before[AutoMovieEngineBoneIndex[`${side}LowerArm`]]!.worldPosition,
            wrist: before[index]!.worldPosition,
            rotation: before[index]!.worldRotation,
            reach: body.measure.upperArm + body.measure.forearm,
          })}`);
        }
        assert.ok(vclose(shown, point(replay[index]!).point, 1e-9));
      }
    }

    function bones(t: number): IAutoMovieResolvedBones {
      return body.poseResolution.resolveMap(
        display(read(t, [], undefined, context.entry.posture)),
      );
    }
  }

  const missing: IAutoMovieMotionHumanProp = {
    ...ladder,
    affordances: ladder.affordances!.filter(({ id }) => id !== "leftRail"),
  };
  const oneRail: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [missing] },
  );
  const route: IAutoMovieMotionHumanBaseClimbLadder = {
    type: "ladder",
    ladder: "ladder",
    rungs: 1,
    grips: "rails",
  };
  const refusal = AutoMovieMotionHumanBase.measureClimb(oneRail, { route });
  assert.ok(!refusal.success);
  assert.equal(refusal.axis, "route.grips");
  assert.ok(
    AutoMovieMotionHumanBase.measureClimb(oneRail, { route: { ...route, grips: "rungs" } }).success,
  );

  const loft: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "loft",
    {
      affordances: [
        testAffordance("edge", "surface", { x: 0, y: 0, z: 0 }, undefined, {
          width: 0.8,
          depth: 0.8,
        }),
      ],
    },
    { at: { x: 0, y: 0.9, z: 0.8 }, yaw: 0, fixed: true },
  );
  const access: IAutoMovieMotionHumanPrepared = placed(
    motionActionContext(body, {}, { props: [ladder, loft] }),
    { ...route, rungs: 2, landing: { prop: "loft", point: "edge" } },
  );
  const handholds: IAutoMovieMotionHumanPreparedContact[] =
    access.contacts.filter(({ kind }) => kind === "grip");
  assert.ok(handholds.length >= 2);
  assert.ok(
    handholds.every(
      ({ support }) => support.kind === "prop" && /Rail:/.test(support.point ?? ""),
    ),
  );
  const transfer: number = cue(access, "leftLanding") / access.end;
  assert.equal(
    handholds.filter(({ start, end }) => start <= transfer && transfer < end).length,
    2,
  );
  assert.equal(access.ends?.kind, "standing");

  function placed(
    at: IAutoMovieMotionHumanActionContext,
    route: IAutoMovieMotionHumanBaseClimbLadder,
  ): IAutoMovieMotionHumanPrepared {
    const measure = AutoMovieMotionHumanBase.measureClimb(at, { route });
    assert.ok(measure.success, measure.success ? undefined : measure.reason);
    const phases = AutoMovieMotionHumanPhases.sequence(at, {
      phases: [
        {
          name: "move",
          length: measure.duration + 0.5,
          fixed: true,
          event: false,
        },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(at, {
      phases,
      base: AutoMovieMotionHumanBase.climb(at, {
        route,
        phases,
        start: "move",
        end: "end",
      }),
      parts: [],
    });
  }
}

function cue(motion: IAutoMovieMotionHumanPrepared, name: string): number {
  const time: number | undefined = motion.events.find(
    (event) => event.name === name,
  )?.time;
  assert.ok(time !== undefined, name);
  return time;
}
