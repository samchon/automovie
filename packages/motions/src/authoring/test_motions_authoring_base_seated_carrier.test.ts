import { AutoMovieArchetypeSwing } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionCycle,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pin the seated contact under a moving carrier and the pump's turn timing.
 *
 * Scenarios:
 * 1. An ordinary seated entry bears on the stock seat with both feet flat.
 *    The seat moves while both displayed feet stay on the floor.
 * 2. After a nonzero film offset, the seat moves on film seconds and the knees
 *    alternate around action-local turn cues.
 * 3. A seat without a published cycle refuses a pump.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers the two clocks, the displayed seat and floor contacts, and the missing-cycle refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares the seated entry, ride and pump with the public base commands, then reads the stock body's displayed seat, knees and feet.
 * @evidence contracts/development/testing.md#independent-expectations The seat face and level floor set the entry supports. The authored cosine and placed film turn instants set the expected ride and pump.
 */
export async function test_motions_authoring_base_seated_carrier(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const stood = motionActionContext(body, {});
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const sites = body.surfaces.sockets;
  const { shank, thigh } = body.measure;
  const seat = { type: "site", entity: "swing", site: "seat" } as const;
  // With the thigh level and the shank vertical, the physical sole offset
  // and the seat socket's depth set the seat's height above the floor.
  const clearance: number = shank - sites.soleLeft.point.y + sites.seat.point.y;
  const model = AutoMovieArchetypeSwing.seat(
    AutoMovieArchetypeSwing.create({ clearance, seatDepth: 0.22 }, 1),
  );
  const affordance = model.affordance(seat.site);
  const depth: number = model.dimensions.depth!;
  const frontEdge: IAutoMovieVector3 = {
    x: 0,
    y: clearance,
    // The shallow seat ends about halfway from the hips to the knees.
    z:
      (stood.entry.feet.left.ankle.z + stood.entry.feet.right.ankle.z - thigh) /
      2,
  };
  const seating = AutoMovieMotionHumanBase.prepareSeating(
    stood,
    { seat: { at: frontEdge, yaw: 0, depth } },
    { contact: 3.2, seated: 5.7, end: 6.7 },
  );
  const base = seating.part.ends;
  assert.equal(base?.kind, "seated");
  assert.ok(base);
  const seated: IAutoMovieMotionHumanPosture = seating.read(
    seating.times.seated,
  );
  const entryPose = display(seated);
  // Bake the entry so the ride has to carry the floor plants itself.
  const entry: IAutoMovieMotionHumanPosture = {
    ...seated,
    joints: Object.fromEntries(
      entryPose.joints.map(({ bone, flexion, abduction, twist }) => [
        bone,
        [flexion ?? 0, abduction ?? 0, twist ?? 0] as const,
      ]),
    ),
    limbs: {},
  };
  const footSites = [
    "heelLeft",
    "soleLeft",
    "ballLeft",
    "toeLeft",
    "heelRight",
    "soleRight",
    "ballRight",
    "toeRight",
  ] as const;
  const bones = body.poseResolution.prepareBones([
    sites.seat.bone,
    ...footSites.map((site) => sites[site].bone),
  ]);
  const projectSeat = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    sites.seat,
  );
  const soles = footSites.map((id) => {
    const site: IAutoMovieHumanoidSurfaces.IFrame = sites[id];
    return {
      id,
      bone: AutoMovieEngineBoneIndex[site.bone],
      point: AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
        site,
      ),
    };
  });
  const entering = bones.map(entryPose);
  const enteringSeat = seatPoint(entering);
  assert.ok(
    nclose(enteringSeat.y, frontEdge.y, AutoMovieEngineFilmTolerance.SITE),
    `the entering seat socket is on the seat face (${enteringSeat.y} m)`,
  );
  assert.ok(
    frontEdge.z - depth < enteringSeat.z && enteringSeat.z < frontEdge.z,
  );
  const enteringSoles = soles.map(({ id, bone, point }) => {
    const sole: IAutoMovieVector3 = point(entering[bone]!);
    assert.ok(
      nclose(sole.y, 0, AutoMovieEngineFilmTolerance.RIGID),
      `${id} enters on the floor (${sole.y} m)`,
    );
    return sole;
  });

  const carrierStart = 4;
  const offset = 4.25;
  const duration = 2.25;
  const pivot = AutoMovieEngineVector3.subtract(
    frontEdge,
    affordance.frame.translation,
  );
  const rotation = AutoMovieEngineQuaternion.identity();
  const openingShift = shift(offset);
  const cycle = AutoMovieEngineMotionCycle.prepareFromTime({
    name: "swing",
    start: carrierStart,
    frequency: 0.5,
  });
  const turns: Readonly<Partial<Record<string, number>>> = {
    turn1: 5,
    turn2: 6,
    turn3: 7,
  };
  const carrier: IAutoMovieMotionEntityReader = {
    entity: seat.entity,
    root: frame,
    site: (siteId) => {
      assert.equal(siteId, seat.site);
      return (film) => ({
        position: AutoMovieEngineVector3.add(
          frame(film).position,
          affordance.frame.translation,
        ),
        rotation,
      });
    },
    link: () => {
      throw new Error("The swing fixture has no rig links");
    },
    segment: () => {
      throw new Error("The swing fixture has no rig segments");
    },
    rate: () => () => null,
    cycle: (name) => name === "swing" ? cycle : undefined,
    instant: (name) => turns[name],
    claims: () => [],
    restsThrough: () => false,
  };
  const grounded = motionActionContext(
    body,
    {},
    {
      base,
      posture: entry,
      pose: entryPose,
      supports: seating.part.contacts.filter(
        ({ end, kind }): boolean => end === 1 && kind === "plant",
      ),
      offset,
      props: [
        {
          subject: seat.entity,
          frame: frame(offset),
          affordances: [affordance],
          points: {},
          motion: frame,
        },
      ],
    },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(grounded, {
    phases: [{ name: "travel", length: duration, fixed: true, event: false }],
  });
  const ride = AutoMovieMotionHumanAuthoring.prepare(grounded, {
    phases,
    base: AutoMovieMotionHumanBase.ride(grounded, {
      phases,
      site: seat,
      posture: "seat",
      share: 0,
    }),
    parts: [],
  });
  assert.equal(ride.ends?.kind, "seated");
  assert.ok(
    ride.contacts.some(
      ({ part, kind, start, end, support }): boolean =>
        part === "seat" &&
        kind === "seat" &&
        start === 0 &&
        end === 1 &&
        support.kind === "prop" &&
        support.subject === seat.entity &&
        support.point === seat.site,
    ),
    "the swing seat bears the rider throughout",
  );
  for (const part of ["leftFoot", "rightFoot"] as const)
    assert.ok(
      ride.contacts.some((contact) =>
        contact.part === part &&
        contact.kind === "plant" &&
        contact.support.kind === "ground" &&
        contact.start === 0 &&
        contact.end === 1,
      ),
      `${part} bears on the floor throughout`,
    );
  const riding = AutoMovieMotionHumanEvaluator.prepareRead(body, ride);
  for (const time of [0, 0.375, 0.75, 1.25, 1.75, 2.125]) {
    const posture = riding(time, [], undefined, entry);
    const shown = bones.map(display(posture));
    const delta = shift(offset + time) - openingShift;
    assert.ok(
      vclose(
        seatPoint(shown),
        { ...enteringSeat, z: enteringSeat.z + delta },
        AutoMovieEngineFilmTolerance.SITE,
      ),
      `the displayed rider sits on the moving seat at ${time}s`,
    );
    for (const [i, { id, bone, point }] of soles.entries()) {
      const sole = point(shown[bone]!);
      assert.ok(
        nclose(sole.y, 0, AutoMovieEngineFilmTolerance.RIGID),
        `${id} stays on the floor at ${time}s (${sole.y} m)`,
      );
      assert.ok(
        vclose(sole, enteringSoles[i]!, AutoMovieEngineFilmTolerance.SLIP),
        `${id} stays planted at ${time}s`,
      );
    }
  }

  const context: IAutoMovieMotionHumanActionContext = {
    ...grounded,
    entity(subject: string): IAutoMovieMotionEntityReader {
      assert.equal(subject, seat.entity);
      return carrier;
    },
  };
  const swing = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.pump(context, {
      phases,
      seat,
      start: "start",
      end: "end",
      lean: 20,
    }),
    parts: [],
  });
  assert.deepEqual(
    swing.events
      .filter(({ name }): boolean => name.startsWith("turn"))
      .map(({ name, time }) => ({ name, time })),
    [{ name: "turn1", time: 0.75 }, { name: "turn2", time: 1.75 }],
  );
  const pump = AutoMovieMotionHumanEvaluator.prepareRead(body, swing);
  assert.equal(swing.inputs.length, 1);
  const readSeat = AutoMovieMotionHumanFrame.prepareSample(
    context,
    swing.inputs[0]!,
  );
  assert.ok(vclose(readSeat(0).transform.position, frontEdge, 1e-9));
  // A quarter second away from each turn is outside the knee transition.
  for (const [time, flexion] of [
    [0.5, 15],
    [1, 90],
    [2, 15],
  ] as const) {
    const film = offset + time;
    const posture = pump(time, [readSeat(time)], undefined, entry);
    assert.ok(
      nclose(posture.root.z - entry.root.z, shift(film) - openingShift, 1e-9),
      `the pump follows the seat at film second ${film}`,
    );
    const pose = display(posture);
    for (const bone of ["leftLowerLeg", "rightLowerLeg"] as const) {
      const angle = pose.joints.find((joint) => joint.bone === bone)?.flexion;
      assert.ok(
        angle !== null &&
        angle !== undefined &&
        nclose(angle, flexion, AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE),
        `${bone} shows ${flexion} degrees of flexion at action second ${time}`,
      );
    }
  }
  const refused = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanBase.pump(grounded, {
      phases,
      seat,
      start: "start",
      end: "end",
    }),
  );
  assert.equal(refused?.kind, "participant");
  assert.equal(refused?.axis, "seat");

  function seatPoint(shown: IAutoMovieResolvedBones): IAutoMovieVector3 {
    return projectSeat(shown[AutoMovieEngineBoneIndex[sites.seat.bone]]!);
  }

  // Six centimetres of travel over each half swing keeps the floor plants reachable.
  function shift(film: number): number {
    return -0.03 * Math.cos(Math.PI * (film - carrierStart));
  }

  function frame(film: number): IAutoMovieRigidTransform {
    return {
      position: { ...pivot, z: pivot.z + shift(film) - openingShift },
      rotation,
    };
  }
}
