import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFlight,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pins the displayed dry-to-immersed seam of a feet-first water entry.
 *
 * Scenarios:
 * 1. A moving launch over a named support reaches the water with the right foot.
 * 2. The dry keys and terminal flight meet on the same action clock, and the
 *    entry and stop preserve the expected one-sided rates.
 * 3. A shallow stop, a late line-up, a tilted launch and drift outside the patch are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the placed release, shared contact clock and finite-patch refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares the public Flight command and samples the composed display on a stored body.
 * @evidence contracts/development/testing.md#independent-expectations The displayed shape offset and constant-acceleration equations locate the contact and stop within ten micrometres, while one-sided differences check their rates within one millimetre per second.
 */
export async function test_motions_authoring_flight_feet_first_immersion(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const height: number = 3.2;
  const surface: number = 0.25;
  const offset: number = 6.375;
  const release: number = 0.32;
  const gravity: number = 8;
  const velocity: IAutoMovieVector3 = { x: 0.6, y: 1.25, z: 1.05 };
  const reads: number[] = [];
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: height, z: 0 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const board: IAutoMovieMotionHumanProp = {
    subject: "board",
    frame,
    points: {
      deck: { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
    },
    motion: (t: number): IAutoMovieRigidTransform => {
      reads.push(t);
      return frame;
    },
  };
  const support: IAutoMovieMotionHumanFlight.IFeetFirstWaterEntry["support"] = {
    kind: "prop",
    subject: "board",
    point: "deck",
  };
  const context = motionActionContext(
    body,
    {},
    {
      at: frame.position,
      offset,
      props: [board],
      supports: [
        { part: "leftFoot", kind: "plant", support },
        { part: "rightFoot", kind: "plant", support },
      ],
    },
  );
  const preflight = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "push", length: release, fixed: true, event: false },
      { name: "air", length: 1, fixed: true, event: false },
    ],
  });
  const root: IAutoMovieVector3 = context.entry.posture.root;
  const releaseRoot: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    root,
    velocity,
    release,
  );
  const launch: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanPose.root(
    context,
    {
      phases: preflight,
      frame: "world",
      keys: [
        {
          time: "start",
          root: { position: root, rotation: frame.rotation },
          velocity,
        },
        {
          time: "air",
          root: { position: releaseRoot, rotation: frame.rotation },
          velocity,
        },
      ],
    },
  );
  const beneath: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(
    context,
    [launch],
  );
  const shape: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    joints: { leftUpperLeg: [30, 0, 0], leftLowerLeg: [75, 0, 0] },
    limbs: {},
  };
  const props: IAutoMovieMotionHumanFlight.IFeetFirstWaterEntry = {
    support,
    release,
    gravity,
    shape,
    water: { height: surface, x: [-2, 4], z: [-2, 4] },
  };
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const hipIndex: number = AutoMovieEngineBoneIndex.hips;
  const placedShape: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    display(shape),
  );
  const shapeMarkers: IAutoMovieVector3[] = markers(placedShape);
  const lowest: number = Math.min(...shapeMarkers.map((marker) => marker.y));
  const highest: number = Math.max(...shapeMarkers.map((marker) => marker.y));
  const releaseHips: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    body.poseResolution.resolveMap(context.entry.pose)[hipIndex]!.worldPosition,
    velocity,
    release,
  );
  const drop: number = releaseHips.y + lowest - placedShape[hipIndex]!.worldPosition.y - surface;
  const duration: number = (velocity.y + Math.sqrt(velocity.y ** 2 + 2 * gravity * drop)) / gravity;
  const entryVelocity: IAutoMovieVector3 = {
    ...velocity,
    y: velocity.y - gravity * duration,
  };
  const braking: number = (2 * (highest - lowest + 0.25)) / -entryVelocity.y;
  const tolerance: number = 0.00001;
  reads.length = 0;
  const prepared = AutoMovieMotionHumanFlight.prepareFeetFirstWaterEntry(
    beneath,
    props,
  );
  const { entry } = prepared;
  const line: number = release + duration / 2;
  const key: number = release + (line - release) / 2;
  const late: number = entry.time - 0.001;
  const shallow: number = entry.time + braking / 3;
  const stop: number = entry.time + braking;
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "launch", length: release, fixed: true, event: false },
      { name: "shape", length: key - release, fixed: true, event: false },
      { name: "shapeKey", length: line - key, fixed: true, event: false },
      { name: "lined", length: late - line, fixed: true, event: false },
      { name: "late", length: shallow - late, fixed: true, event: false },
      { name: "shallow", length: stop - shallow, fixed: true, event: false },
      { name: "stopped", length: 0.2, fixed: true, event: false },
    ],
  });
  const part: IAutoMovieMotionHumanPreparedPart = prepared.prepareImmersion({
    phases,
    start: "lined",
    stop: "stopped",
    keys: [{ time: "shapeKey", posture: shape }],
  });
  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    context,
    {
      phases,
      base: launch,
      parts: [part],
      decisive: "waterEntry",
    },
  );
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const atHit: IAutoMovieResolvedBones = bonesAt(entry.time);
  const hipAtHit: IAutoMovieVector3 = atHit[hipIndex]!.worldPosition;
  const socketAtHit: IAutoMovieVector3 = socket(atHit, entry.socket);
  TestValidator.predicate("the displayed right foot leads the marker crossing", (
    entry.foot === "rightFoot" &&
    nclose(entry.time, release + duration, tolerance) &&
    nclose(socketAtHit.y, surface, tolerance) &&
    vclose(socketAtHit, entry.point, tolerance) &&
    vclose(hipAtHit, flightHips(entry.time), tolerance) &&
    vclose(entry.velocity, entryVelocity, tolerance) &&
    markers(atHit).every((marker) => marker.y >= surface - tolerance)
  ));

  const dt: number = 0.00001;
  const lined: number = phases.time("lined");
  const beforeLine: IAutoMovieResolvedBones = bonesAt(lined - dt);
  const atLine: IAutoMovieResolvedBones = bonesAt(lined);
  const lineVelocity: IAutoMovieVector3 = {
    ...velocity,
    y: velocity.y - gravity * (lined - release),
  };
  const linedMarkers: IAutoMovieVector3[] = markers(atLine);
  const beforeHit: IAutoMovieResolvedBones = bonesAt(entry.time - dt);
  const afterHit: IAutoMovieResolvedBones = bonesAt(entry.time + dt);
  TestValidator.predicate("the dry keys join the held shape and retain the entry tangent", (
    vclose(bonesAt(release)[hipIndex]!.worldPosition, releaseHips, tolerance) &&
    vclose(atLine[hipIndex]!.worldPosition, flightHips(lined), tolerance) &&
    vclose(rate(beforeLine[hipIndex]!.worldPosition, atLine[hipIndex]!.worldPosition), lineVelocity, 0.001) &&
    vclose(rate(atLine[hipIndex]!.worldPosition, bonesAt(lined + dt)[hipIndex]!.worldPosition), lineVelocity, 0.001) &&
    markers(beforeLine).every((marker, i) => (
      marker.y > surface && vclose(marker, linedMarkers[i]!, 0.001)
    )) &&
    markers(beforeHit).every((marker) => marker.y > surface) &&
    socket(afterHit, entry.socket).y < surface &&
    vclose(rate(socket(beforeHit, entry.socket), socketAtHit), entryVelocity, 0.001) &&
    vclose(rate(socketAtHit, socket(afterHit, entry.socket)), entryVelocity, 0.001) &&
    vclose(rate(hipAtHit, afterHit[hipIndex]!.worldPosition), entryVelocity, 0.001)
  ));

  const stopped: IAutoMovieResolvedBones = bonesAt(phases.time("stopped"));
  const held: IAutoMovieResolvedBones = bonesAt(stop + 0.1);
  const stoppedMarkers: IAutoMovieVector3[] = markers(stopped);
  const heldMarkers: IAutoMovieVector3[] = markers(held);
  const mid: IAutoMovieVector3 = bonesAt(
    entry.time + braking / 2,
  )[hipIndex]!.worldPosition;
  TestValidator.predicate("braking stops and holds all fourteen markers within the patch", (
    vclose(mid, AutoMovieEngineVector3.addScaled(hipAtHit, entryVelocity, (3 * braking) / 8), tolerance) &&
    vclose(stopped[hipIndex]!.worldPosition, AutoMovieEngineVector3.addScaled(hipAtHit, entryVelocity, braking / 2), tolerance) &&
    vclose(rate(bonesAt(stop - dt)[hipIndex]!.worldPosition, stopped[hipIndex]!.worldPosition), { x: 0, y: 0, z: 0 }, 0.001) &&
    stoppedMarkers.every((marker, i) =>
      marker.y < surface && marker.x >= -2 && marker.x <= 4 &&
      marker.z >= -2 && marker.z <= 4 && vclose(marker, heldMarkers[i]!, tolerance),
    )
  ));
  const entryEvents = motion.events.filter(
    (event) => event.name === "waterEntry",
  );
  TestValidator.predicate("the composed part publishes the measured crossing and the named stop", (
    entryEvents.length === 1 && entryEvents[0]!.time === entry.time &&
    motion.events.some((event) => event.name === "lineup" && event.time === lined) &&
    motion.events.some((event) => event.name === "immersionStopped" && event.time === phases.time("stopped")) &&
    part.flights === 1 && part.ends?.kind === "immersed" &&
    entry.contacts.length === 2 && entry.contacts.every(
      (contact) => contact.start === 0 && nclose(contact.end * entry.time, release, tolerance),
    )
  ));
  const tooLate = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    prepared.prepareImmersion({ phases, start: "late", stop: "stopped" }),
  );
  const tooShallow = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    prepared.prepareImmersion({ phases, start: "lined", stop: "shallow" }),
  );
  TestValidator.equals(
    "dry and wet admissions do not read the launch support again",
    reads,
    [offset],
  );
  const maxEntryX: number = Math.max(
    ...markers(atHit).map((marker) => marker.x),
  );
  const narrow = AutoMovieMotionHumanFlight.prepareFeetFirstWaterEntry(
    beneath,
    {
      ...props,
      water: {
        ...props.water,
        x: [-2, maxEntryX + entryVelocity.x * braking / 4],
      },
    },
  );
  const offPatch = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    narrow.prepareImmersion({ phases, start: "lined", stop: "stopped" }),
  );
  const tilted = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanFlight.prepareFeetFirstWaterEntry(beneath, {
      ...props,
      support: {
        kind: "ground",
        frame: {
          position: frame.position,
          rotation: AutoMovieEngineQuaternion.prepareFromEuler()({
            order: "XYZ",
            x: 15,
            y: 0,
            z: 0,
          }),
        },
      },
    }),
  );
  TestValidator.equals(
    "infeasible line-up, stop depth, patch and support give typed refusals",
    [tooLate?.axis, tooShallow?.axis, offPatch?.axis, tilted?.axis],
    ["line-up", "immersion duration", "water", "support"],
  );

  function bonesAt(t: number): IAutoMovieResolvedBones {
    return body.poseResolution.resolveMap(
      display(read(t, [], undefined, context.entry.posture)),
    );
  }

  function flightHips(t: number): IAutoMovieVector3 {
    const elapsed: number = t - release;
    return {
      x: releaseHips.x + velocity.x * elapsed,
      y: releaseHips.y + velocity.y * elapsed - gravity * elapsed ** 2 / 2,
      z: releaseHips.z + velocity.z * elapsed,
    };
  }

  function markers(bones: IAutoMovieResolvedBones): IAutoMovieVector3[] {
    return [
      ...BONES.map((name) => bones[AutoMovieEngineBoneIndex[name]]!.worldPosition),
      ...FEET.map((name) => socket(bones, name)),
    ];
  }

  function socket(bones: IAutoMovieResolvedBones, name: typeof FEET[number]): IAutoMovieVector3 {
    const site = body.surfaces.sockets[name];
    const bone = bones[AutoMovieEngineBoneIndex[site.bone]]!;
    return AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, site.point),
    );
  }

  function rate(from: IAutoMovieVector3, to: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(to, from),
      1 / dt,
    );
  }
}

const FEET = [
  "heelLeft",
  "soleLeft",
  "ballLeft",
  "toeLeft",
  "heelRight",
  "soleRight",
  "ballRight",
  "toeRight",
] as const;

const BONES = [
  "hips",
  "head",
  "leftHand",
  "rightHand",
  "leftFoot",
  "rightFoot",
] as const;
