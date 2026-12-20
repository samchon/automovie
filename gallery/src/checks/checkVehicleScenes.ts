import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance, AutoMovieCoreKinematics } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidSocket,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanRide,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFoot,
  type AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanSignature,
  AutoMovieMotionHumanVerdicts,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { requireSceneResult } from "./requireSceneResult";
import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SceneTake } from "../scenes/SceneTake";
import { SCENES_VEHICLES } from "../scenes/data/SCENES_VEHICLES";
import { SceneArchetype } from "../scenes/package/SceneArchetype";
import type { IScene } from "../scenes/structures/IScene";
import type { checkSceneTakes } from "./checkSceneTakes";
import { sceneAffordanceFrame } from "./sceneAffordanceFrame";

/** The ride's sampled shares, through its start, cruise and stop. */
const RIDE_SHARES: readonly number[] = [0.2, 0.43, 0.67, 0.88];

/** The push's sampled fractions of the left hand's grip window. */
const PUSH_FRACTIONS: readonly number[] = [0.1, 0.45, 0.8, 0.95];

/** The grip and rod-axis allowance in metres, the touch law's site bound. */
const GRIP: number = 0.01;

/** How far a vehicle must travel in its take, metres. */
const TRAVEL: number = 0.3;

/** How long before the end a vehicle must have stopped, seconds. */
const STOPPED: number = 0.3;

/** Which trolley handle each wrist socket holds. */
const PUSH_HANDLES: readonly IPushHandle[] = [
  { id: "leftHandle", socket: "gripLeft" },
  { id: "rightHandle", socket: "gripRight" },
];

interface IPushHandle {
  id: string;
  socket: AutoMovieHumanoidSocket;
}

/** The bicycle ride, whose stopped transfers frame the ride. */
const BICYCLE: IScene = SCENES_VEHICLES.find(
  ({ id }: IScene): boolean => id === "a-bicycle-ride",
)!;

/**
 * Every take's place among a scene's takes.
 *
 * @param takes The scene's takes.
 * @returns Their places.
 */
function every(takes: readonly IScene.ITake[]): number[] {
  return takes.map((_: IScene.ITake, index: number): number => index);
}

/**
 * Check the published vehicle stages against the actual carried seats, grips,
 * treads and wheels on the displayed models.
 *
 * Scenarios, for every published take of every vehicle scene, since a seed,
 * body or skill take plans its ride differently:
 *
 * 1. Through the ride the seat bones sit at the seated height within the seat's
 *    depth, each authored foot rest bears the ball of its foot and each
 *    authored grip holds its hand.
 * 2. Through the trolley push both wrists stay on their handle rods.
 * 3. The vehicle travels and stands still for its last 0.3 s, and each of its
 *    articulations, such as the car's doors, shows every key the composition
 *    places at a film second at that second and its last key at the end. The
 *    bicycle ride begins and ends with a stopped transfer, and the rider's arms
 *    clear the legs through grip acquisition, pedalling and the stopped
 *    handover.
 * 4. A bicycle trajectory that starts during the transfer refuses.
 *
 * Scenarios 1 to 3 read each take as `scenes` already plays it, or as the
 * bake played its first take; the probe plays scenario 4.
 */
export namespace checkVehicleScenes {
  /** The played takes scenarios 1 to 3 read: every take of each scene. */
  export const READERS: readonly checkSceneTakes.IReader[] = [
    ...SCENES_VEHICLES.map(
      ({ id, takes }: IScene): checkSceneTakes.IReader => ({
        scene: id,
        takes: every(takes),
        read,
      }),
    ),
    {
      scene: BICYCLE.id,
      takes: every(BICYCLE.takes),
      read: readBicycle,
    },
    { scene: "van-and-pickup", takes: [0, 2], read: readLoading },
    { scene: "cavalry-charge", takes: [0, 2], read: readMountedDisplay },
  ];

  /** Scenario 4. */
  export function probe(): void {
    const impossible: IPlaygroundComposition = SceneTake.apply(
      BICYCLE.composition!,
      BICYCLE.takes[0]!,
    );
    impossible.objects![0]!.trajectory!.at = 0.1;
    const refused = PlaygroundPerformance.prepare(impossible);
    assert(!refused.success);
    assert(refused.errors.some(({ reason }) => reason.includes("move during the stopped transfer")));
  }
}

/** The carrier advances through the cue and the padded prop stays held. */
function readMountedDisplay({ performance }: checkSceneTakes.IPlayed): void {
  const trumpet = requireSceneResult(performance.time({ of: "charge", event: "charge" }));
  for (const index of [0, 1, 2, 3, 4, 5]) {
    const accent = requireSceneResult(performance.time({ of: `display-${index}`, event: "accent" }));
    assert.equal(accent, trumpet);
    assert.equal(performance.flights(`s${index}`).length, 0);
    const prop = performance.prop(`s${index}`);
    const upright = AutoMovieGeometryQuaternion.rotateVector(prop(accent).rotation, { x: 0, y: 1, z: 0 });
    assert(upright.y > 0.8, "the padded display stays upright at the shared cue");
    const bones = performance.bones(`r${index}`);
    const hips = AutoMovieGeometryBoneIndex.hips;
    assert(bones(accent)[hips]!.worldPosition.z > bones(accent - 0.5)[hips]!.worldPosition.z);
  }
}

/** Read the open joints and the support heights of both placed loads. */
function readLoading({ composition, performance }: checkSceneTakes.IPlayed): void {
  const van = performance.state("van")(performance.end);
  const pickup = performance.state("pickup")(performance.end);
  assert(van["cargoLeftDoor"]! > 0 && van["cargoLeftDoor"] === van["cargoRightDoor"]);
  assert(van["bonnet"]! > 0 && pickup["tailgate"]! > 0);
  const model = (id: string): SceneArchetype.Model => {
    const object = composition.objects?.find(({ subject }) => subject === id);
    assert(object);
    return SceneArchetype.model(object);
  };
  const cargo: IAutoMovieRigidTransform = requireSceneResult(performance.site("van", "cargo")(performance.end));
  const briefcase = performance.prop("case")(performance.end);
  assert(Math.abs(briefcase.position.y - cargo.position.y) <= AutoMovieCoreFilmTolerance.SITE);
  const hinge: IAutoMovieRigidTransform = requireSceneResult(performance.site("pickup", "tailgate")(performance.end));
  const bed: IAutoMovieRigidTransform = requireSceneResult(performance.site("pickup", "bed")(performance.end));
  const edge: IAutoMovieRigidTransform = requireSceneResult(performance.site("pickup", "tailgateGrip")(performance.end));
  const truck = model("pickup");
  const grip = truck.affordance("tailgateGrip");
  const toolbox = performance.prop("toolbox")(performance.end);
  assert(Math.abs(hinge.position.y - bed.position.y) <= AutoMovieCoreFilmTolerance.SITE);
  assert(Math.abs(toolbox.position.y - bed.position.y) <= AutoMovieCoreFilmTolerance.SITE);
  assert(Math.abs(toolbox.position.y - edge.position.y - grip.aperture!) <= AutoMovieCoreFilmTolerance.SITE);
  assert(Math.abs(toolbox.position.z - (hinge.position.z + edge.position.z) / 2) <= AutoMovieCoreFilmTolerance.SITE);
  // Both trucks are parked facing world +Z. Check the four feet of each
  // load in its final orientation, including any yaw chosen by the planner.
  const carrier = model("van");
  const bay = carrier.affordance("cargo");
  for (const [id, pose, centre, width, depth] of [
    ["case", briefcase, cargo.position, bay.width!, bay.depth!],
    ["toolbox", toolbox, {
      x: hinge.position.x,
      y: hinge.position.y,
      z: (hinge.position.z + edge.position.z) / 2,
    }, truck.affordance("bed").width!, hinge.position.z - edge.position.z],
  ] as const) {
    const dimensions = model(id).dimensions;
    for (const x of [-0.5, 0.5])
      for (const z of [-0.5, 0.5]) {
        const corner = AutoMovieGeometryVector3.add(
          pose.position,
          AutoMovieGeometryQuaternion.rotateVector(pose.rotation, {
            x: x * dimensions["width"]!, y: 0, z: z * dimensions["depth"]!,
          }),
        );
        assert(Math.abs(corner.x - centre.x) <= width / 2, id + " width");
        assert(Math.abs(corner.z - centre.z) <= depth / 2, id + " depth");
        assert(Math.abs(corner.y - centre.y) <= AutoMovieCoreFilmTolerance.SITE, id + " bearing");
      }
  }
  for (const [loader, vehicle, handles] of [
    ["ann", "van", ["cargoRightDoorHandle", "cargoLeftDoorHandle"]],
    ["ben", "pickup", ["tailgateGrip"]],
  ] as const) {
    const actor = performance.performers.find(({ subject }) => subject === loader);
    assert(actor);
    const colliders = AutoMovieMotionHumanPosture.prepareColliderDistance(actor.body);
    const bonesAt = performance.bones(loader);
    const vehicleAt = sceneAffordanceFrame.prepare(performance, vehicle === "van" ? carrier : truck, vehicle);
    const strokes = performance.segments(loader).filter(({ name }) => name === "operate");
    assert.equal(strokes.length, handles.length);
    for (const [i, stroke] of strokes.entries()) {
      const window = stroke.motion.contacts.find(({ kind, support }) =>
        kind === "grip" && support.kind === "prop" && support.subject === vehicle);
      assert(window && (window.part === "leftHand" || window.part === "rightHand"));
      const slot = AutoMovieGeometryBoneIndex[window.part];
      for (const fraction of PUSH_FRACTIONS) {
        const share = window.start + fraction * (window.end - window.start);
        const at = stroke.offset + share * stroke.motion.end;
        const hand: IAutoMovieResolvedBones = Object.assign([], { [slot]: bonesAt(at)[slot] });
        const handle = vehicleAt(at)(handles[i]!);
        const point = handle.pose.translation;
        assert(colliders(hand)(point, point).distance <= handle.site.aperture! / 2 + GRIP, handles[i]);
      }
    }
  }
}

/**
 * Every rider's seat, grips and push, and the vehicle's travel, on one played
 * take.
 */
function read(played: checkSceneTakes.IPlayed): void {
  const id: string = played.scene.id;
  const object: IPlaygroundComposition.IObject =
    played.composition.objects![0]!;
  const model: SceneArchetype.Model = SceneArchetype.model(object);
  const performance: AutoMovieMotionHumanPerformance = played.performance;
  for (const actor of performance.performers) {
    const motion: readonly IAutoMovieMotionHumanSegment[] =
      performance.segments(actor.subject);
    const ride: IAutoMovieMotionHumanSegment | undefined = motion.find(
      ({ name }: IAutoMovieMotionHumanSegment): boolean =>
        name === "rideSeated",
    );
    const push: IAutoMovieMotionHumanSegment | undefined = motion.find(
      ({ name }: IAutoMovieMotionHumanSegment): boolean => name === "pushCart",
    );
    assert(ride !== undefined || push !== undefined, id);
    if (ride !== undefined)
      checkRide(performance, model, object.subject, actor, ride, id);
    if (push !== undefined)
      checkPush(performance, model, object.subject, actor, push);
  }
  checkTravel(performance, object.subject, id);
  checkJoints(performance, object, id);
}

/** Observe both arm-to-leg directions as the rider takes and leaves the grips. */
function checkBicycleClearance(
  performance: IAutoMovieMotionHumanPerformance.IView,
  actor: IAutoMovieMotionHumanPerformer,
  ride: IAutoMovieMotionHumanSegment,
  dismount: IAutoMovieMotionHumanSegment,
): void {
  // The ride contract gives both hands 0.6 s to close on their grips.
  const acquisition = 0.6;
  const times: number[] = [
    ride.offset,
    ride.offset + acquisition / 2,
    ride.offset + acquisition,
    ...RIDE_SHARES.map((share) => ride.offset + share * ride.motion.end),
    dismount.entryTime,
  ];
  const arm = /UpperArm$|LowerArm$|Hand$/;
  const leg = /UpperLeg$|LowerLeg$|Foot$/;
  const bonesAt = performance.bones(actor.subject);
  const tangle = AutoMovieMotionHumanVerdicts.prepareTangle(actor.body);
  const read = (at: number): IAutoMovieMotionHumanAuditTangle.IPair[] =>
    tangle(bonesAt(at)).filter(
      ({ a, b }) =>
        (arm.test(a) && leg.test(b)) || (arm.test(b) && leg.test(a)),
    );
  const samples = times.map(read);
  for (const [index, pairs] of samples.entries()) {
    const overlap = pairs.find(({ depth }) => depth > AutoMovieCoreFilmTolerance.SELF);
    assert.equal(
      overlap,
      undefined,
      `${actor.subject} ${overlap?.a}/${overlap?.b} at ${times[index]} s`,
    );
  }
  for (let index = times.length - 1; index >= 0; index--)
    assert.deepEqual(read(times[index]!), samples[index]);
  assert.deepEqual(read(times[0]!), samples[0]);
}

/** Seat, foot rests and grips of one rider on the displayed vehicle. */
function checkRide(
  performance: IAutoMovieMotionHumanPerformance.IView,
  model: SceneArchetype.Model,
  subject: string,
  actor: IAutoMovieMotionHumanPerformer,
  ride: IAutoMovieMotionHumanSegment,
  label: string,
): void {
  const params: IAutoMovieMotionHumanRide.IParams =
    ride.params as IAutoMovieMotionHumanRide.IParams;
  const colliders = AutoMovieMotionHumanPosture.prepareColliderDistance(
    actor.body,
  );
  const sides = (["left", "right"] as const).map((side) => {
    const rest = params.feet?.[side];
    return {
      side,
      foot:
        rest === undefined
          ? undefined
          : {
              rest,
              sockets: AutoMovieMotionHumanSignature.prepareFootSockets(
                actor.body,
                side,
              ),
            },
    };
  });
  const bonesAt = performance.bones(actor.subject);
  const vehicleAt = sceneAffordanceFrame.prepare(performance, model, subject);
  const socket: IAutoMovieHumanoidSurfaces.IFrame =
    actor.body.surfaces.sockets.seat;
  const seatSocketSlot: number = AutoMovieGeometryBoneIndex[socket.bone];
  const resolveSeat =
    AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(socket);
  const { rest, measure } = actor.body;
  // The seat bears on whichever hangs lower, the ischia or the thighs' backs.
  const lift: number = Math.max(
    0,
    rest[seatSocketSlot]!.y +
      socket.point.y -
      (rest[AutoMovieGeometryBoneIndex.leftUpperLeg]!.y - measure.thighRadius),
  );
  for (const share of RIDE_SHARES) {
    const at: number = ride.offset + share * ride.motion.end;
    const bones: IAutoMovieResolvedBones =
      bonesAt(at);
    const siteAt: sceneAffordanceFrame.AtTime = vehicleAt(at);
    const support: sceneAffordanceFrame.IPlaced = siteAt(params.seat!);
    const seatPoint: IAutoMovieVector3 = resolveSeat(bones[seatSocketSlot]!);
    const onSeat: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      AutoMovieGeometryQuaternion.inverse(support.pose.rotation),
      AutoMovieGeometryVector3.subtract(seatPoint, support.pose.translation),
    );
    assert(
      Math.abs(onSeat.y - lift) <= AutoMovieMotionHumanFoot.BEARING,
      label + " seat height",
    );
    assert(
      onSeat.z <= 0 && onSeat.z >= -support.site.depth!,
      label + " seat depth",
    );
    for (const { side, foot } of sides) {
      if (foot !== undefined) {
        const ball: IAutoMovieVector3 = foot.sockets(bones).find(
          ({ socket }: IAutoMovieMotionHumanFoot.ISocket): boolean =>
            socket === "ball",
        )!.point;
        const anchor: IAutoMovieVector3 = siteAt(foot.rest).pose.translation;
        assert(
          AutoMovieGeometryVector3.distance(ball, anchor) <= AutoMovieMotionHumanFoot.BEARING,
          label + " " + foot.rest,
        );
      }
      const grip: string | undefined = params.hands?.[side];
      if (grip !== undefined) {
        const hand: AutoMovieHumanoidBone =
          side === "left" ? "leftHand" : "rightHand";
        const anchor: sceneAffordanceFrame.IPlaced = siteAt(grip);
        const index = AutoMovieGeometryBoneIndex[hand];
        const selected: IAutoMovieResolvedBones = Object.assign([], {
          [index]: bones[index],
        });
        assert(
          colliders(selected)(anchor.pose.translation, anchor.pose.translation).distance <=
            (anchor.site.aperture ?? 0) / 2 + GRIP,
          label + " " + grip,
        );
      }
    }
  }
}

/** Both wrists stay on the trolley's two handle rods through the push. */
function checkPush(
  performance: IAutoMovieMotionHumanPerformance.IView,
  model: SceneArchetype.Model,
  subject: string,
  actor: IAutoMovieMotionHumanPerformer,
  push: IAutoMovieMotionHumanSegment,
): void {
  const window: IAutoMovieMotionHumanPreparedContact = push.motion.contacts.find(
    ({ part, kind }: IAutoMovieMotionHumanPreparedContact): boolean =>
      part === "leftHand" && kind === "grip",
  )!;
  const bonesAt = performance.bones(actor.subject);
  const cartAt = sceneAffordanceFrame.prepare(performance, model, subject);
  const handles = PUSH_HANDLES.map(({ id, socket: key }) => {
    const hand: IAutoMovieHumanoidSurfaces.IFrame =
      actor.body.surfaces.sockets[key];
    return {
      id,
      slot: AutoMovieGeometryBoneIndex[hand.bone],
      resolve: AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(hand),
    };
  });
  for (const fraction of PUSH_FRACTIONS) {
    const share: number = window.start + (window.end - window.start) * fraction;
    const at: number = push.offset + push.motion.end * share;
    const bones: IAutoMovieResolvedBones =
      bonesAt(at);
    const siteAt: sceneAffordanceFrame.AtTime = cartAt(at);
    for (const { id, slot, resolve } of handles) {
      const wrist: IAutoMovieVector3 = resolve(bones[slot]!);
      const handle: sceneAffordanceFrame.IPlaced = siteAt(id);
      const local: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(handle.pose.rotation),
        AutoMovieGeometryVector3.subtract(wrist, handle.pose.translation),
      );
      const radial: number = Math.hypot(local.y, local.z);
      const band: number = handle.site.length! / 2 + GRIP;
      const label: string = `${id} at ${at} s (grip fraction ${fraction})`;
      assert(radial <= GRIP, `${label} rod axis gap ${radial} m exceeds ${GRIP} m`);
      assert(
        Math.abs(local.x) <= band,
        `${label} material band offset ${local.x} m exceeds ±${band} m`,
      );
    }
  }
}

/**
 * The vehicle travels, stops, and the car's door and bicycle's transfers frame
 * the trip.
 */
function checkTravel(
  performance: IAutoMovieMotionHumanPerformance.IView,
  subject: string,
  label: string,
): void {
  const propAt = performance.prop(subject);
  const start: IAutoMovieRigidTransform = propAt(0);
  const stopped: IAutoMovieRigidTransform = propAt(
    performance.end,
  );
  assert(
    AutoMovieGeometryVector3.distance(start.position, stopped.position) > TRAVEL,
    label,
  );
  assert.deepEqual(
    propAt(performance.end - STOPPED),
    stopped,
    label,
  );
}

/**
 * The vehicle's articulations, such as the car's doors, show each key the
 * composition places at a film second at that second, and the last key at the
 * end.
 */
function checkJoints(
  performance: IAutoMovieMotionHumanPerformance.IView,
  object: IPlaygroundComposition.IObject,
  label: string,
): void {
  const state: (t: number) => Record<string, number> = performance.state(
    object.subject,
  );
  for (const [joint, keys] of Object.entries(object.joints ?? {})) {
    for (const { seconds, value } of keys)
      if (typeof seconds === "number")
        assert.equal(state(seconds)[joint], value, `${label} ${joint} at ${seconds} s`);
    assert.equal(
      state(performance.end)[joint],
      keys.at(-1)!.value,
      `${label} ${joint} at the end`,
    );
  }
}

/**
 * The bicycle ride begins and ends with a stopped transfer, and its rider's
 * arms clear the legs through grip acquisition, pedalling and the handover.
 */
function readBicycle(played: checkSceneTakes.IPlayed): void {
  const label: string = played.take.label;
  const performance: AutoMovieMotionHumanPerformance = played.performance;
  for (const actor of performance.performers) {
    const motion: readonly IAutoMovieMotionHumanSegment[] =
      performance.segments(actor.subject);
    assert.equal(motion[0]?.name, "bikeTransfer", `${label} stopped mount`);
    assert.equal(motion.at(-1)?.name, "bikeTransfer", `${label} stopped dismount`);
    const ride: IAutoMovieMotionHumanSegment | undefined = motion.find(
      ({ name }: IAutoMovieMotionHumanSegment): boolean =>
        name === "rideSeated",
    );
    assert(ride !== undefined, `${label} ride`);
    checkBicycleClearance(performance, actor, ride, motion.at(-1)!);
  }
}
