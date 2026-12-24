import type { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidSocket,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanRide,
  IAutoMoviePerformanceReader,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { playgroundActionIds } from "../playground/package/playgroundActionIds";
import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SceneTake } from "../scenes/SceneTake";
import { SCENES_VEHICLES } from "../scenes/data/SCENES_VEHICLES";
import { SceneArchetype } from "../scenes/package/SceneArchetype";
import type { IScene } from "../scenes/structures/IScene";
import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";
import { requireSceneResult } from "./requireSceneResult";
import { sceneAffordanceFrame } from "./sceneAffordanceFrame";

/** The ride's sampled shares, through its start, cruise and stop. */
const RIDE_SHARES: readonly number[] = [0.2, 0.43, 0.67, 0.88];

/** The push's sampled fractions of the left hand's grip window. */
const PUSH_FRACTIONS: readonly number[] = [0.1, 0.45, 0.8, 0.95];

/** The grip and rod-axis allowance in metres, the film's bound of a contact site. */
const GRIP: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;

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
 * 4. A bicycle trajectory that starts during the transfer is an error of the
 *    transfer, beside what can be drawn of the ride.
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
    const early = PlaygroundPerformance.prepare(impossible);
    assert(!early.success);
    assert(early.value !== null, "the rider and the bicycle are drawn all the same");
    assert(early.errors.some(({ reason }) => reason.includes("A moving carrier cannot support the stopped transfer")));
  }
}

/**
 * The carrier advances through the cue and the padded prop stays held. The cue
 * falls where the leading horse reaches the speed of its last leg.
 */
function readMountedDisplay({ composition, performance }: checkSceneTakes.IPlayed): void {
  const { speeds, acceleration } = composition.objects?.find(({ subject }) => subject === "h0")?.trajectory ?? {};
  assert(speeds && acceleration, "the leading horse declares its speeds");
  const [canter, gallop] = speeds.slice(-2);
  const trumpet = readPerformance.instant(performance, "h0:gaits", "gait:canter-gallop") + (gallop! - canter!) / acceleration;
  for (const index of [0, 1, 2, 3, 4, 5]) {
    const accent = readPerformance.instant(performance, `display-${index}`, "accent");
    assert(Math.abs(accent - trumpet) <= 1e-9, `trooper ${index} displays at ${accent} s, the gallop is reached at ${trumpet} s`);
    assert.equal(
      performance.interactions.filter((event) => event.kind === "release" && event.object === `s${index}`).length,
      0,
    );
    const prop = readPerformance.prop(performance, `s${index}`);
    const upright = AutoMovieGeometryQuaternion.rotateVector(prop(accent).rotation, { x: 0, y: 1, z: 0 });
    assert(upright.y > 0.8, "the padded display stays upright at the shared cue");
    const bones = readPerformance.bones(performance, `r${index}`);
    const hips = AutoMovieGeometryBoneIndex.hips;
    assert(bones(accent)[hips]!.worldPosition.z > bones(accent - 0.5)[hips]!.worldPosition.z);
  }
}

/** Read the open joints and the support heights of both placed loads. */
function readLoading({ composition, performance, compiler }: checkSceneTakes.IPlayed): void {
  const end = performance.interval.end;
  const van = readPerformance.state(performance, "van")(end);
  const pickup = readPerformance.state(performance, "pickup")(end);
  assert(van["cargoLeftDoor"]! > 0 && van["cargoLeftDoor"] === van["cargoRightDoor"]);
  assert(van["bonnet"]! > 0 && pickup["tailgate"]! > 0);
  const model = (id: string): SceneArchetype.Model => {
    const object = composition.objects?.find(({ subject }) => subject === id);
    assert(object);
    return SceneArchetype.model(object);
  };
  const cargo: IAutoMovieRigidTransform = requireSceneResult(readPerformance.site(performance, "van", "cargo")(end));
  const briefcase = readPerformance.prop(performance, "case")(end);
  assert(Math.abs(briefcase.position.y - cargo.position.y) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE);
  const hinge: IAutoMovieRigidTransform = requireSceneResult(readPerformance.site(performance, "pickup", "tailgate")(end));
  const bed: IAutoMovieRigidTransform = requireSceneResult(readPerformance.site(performance, "pickup", "bed")(end));
  const edge: IAutoMovieRigidTransform = requireSceneResult(readPerformance.site(performance, "pickup", "tailgateGrip")(end));
  const truck = model("pickup");
  const grip = truck.affordance("tailgateGrip");
  const toolbox = readPerformance.prop(performance, "toolbox")(end);
  assert(Math.abs(hinge.position.y - bed.position.y) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE);
  assert(Math.abs(toolbox.position.y - bed.position.y) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE);
  assert(Math.abs(toolbox.position.y - edge.position.y - grip.aperture!) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE);
  assert(Math.abs(toolbox.position.z - (hinge.position.z + edge.position.z) / 2) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE);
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
        assert(Math.abs(corner.y - centre.y) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE, id + " bearing");
      }
  }
  for (const [loader, vehicle, handles] of [
    ["ann", "van", ["cargoRightDoorHandle", "cargoLeftDoorHandle"]],
    ["ben", "pickup", ["tailgateGrip"]],
  ] as const) {
    const body = readPerformance.bodyOf(composition, loader);
    const handDistance = prepareBoneDistance(compiler, body, loader);
    const bonesAt = readPerformance.bones(performance, loader);
    const vehicleAt = sceneAffordanceFrame.prepare(performance, vehicle === "van" ? carrier : truck, vehicle);
    const strokes = readPerformance.actions(performance, loader, false).filter(
      ({ program }) => program === "operate",
    );
    assert.equal(strokes.length, handles.length);
    for (const [i, stroke] of strokes.entries()) {
      const window = performance.contacts.find(
        ({ performer, action, kind, support }) =>
          performer === loader &&
          action === stroke.action &&
          kind === "grip" &&
          support.kind === "prop" &&
          support.subject === vehicle,
      );
      assert(window && (window.part === "leftHand" || window.part === "rightHand"));
      for (const fraction of PUSH_FRACTIONS) {
        const at = window.start + fraction * (window.end - window.start);
        const handle = vehicleAt(at)(handles[i]!);
        const point = handle.pose.translation;
        assert(handDistance(bonesAt(at), window.part, point) <= handle.site.aperture! / 2 + GRIP, handles[i]);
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
  const performance: IAutoMoviePerformanceReader = played.performance;
  for (const actor of played.composition.performers) {
    const motion = readPerformance.actions(performance, actor.subject, false);
    const ride = motion.find(({ program }) => program === "rideSeated");
    const push = motion.find(({ program }) => program === "pushCart");
    assert(ride !== undefined || push !== undefined, id);
    if (ride !== undefined)
      checkRide(played.compiler, performance, model, object.subject, actor, ride, played.composition.performers, id);
    if (push !== undefined)
      checkPush(played.compiler, performance, model, object.subject, actor, push);
  }
  checkTravel(performance, object.subject, id);
  checkJoints(performance, object, id);
}

/** Observe both arm-to-leg directions as the rider takes and leaves the grips. */
function checkBicycleClearance(
  compiler: AutoMovieCompiler,
  composition: IPlaygroundComposition,
  actor: IPlaygroundComposition.IPerformer,
  ride: IAutoMoviePerformanceReader.IAction,
  dismount: IAutoMoviePerformanceReader.IAction,
): void {
  // The ride contract gives both hands 0.6 s to close on their grips.
  const acquisition = 0.6;
  const duration = ride.interval.end - ride.interval.start;
  const times: number[] = [
    ride.interval.start,
    ride.interval.start + acquisition / 2,
    ride.interval.start + acquisition,
    ...RIDE_SHARES.map((share) => ride.interval.start + share * duration),
    dismount.entry,
  ];
  const shaped = PlaygroundPerformance.prepare(composition, undefined, undefined, false, {
    performers: [actor.subject],
    keypoints: [actor.subject],
    shapes: [actor.subject],
    mass: [actor.subject],
  }, compiler);
  assert.ok(shaped.success, shaped.success ? undefined : JSON.stringify(shaped.errors));
  const armBones: readonly AutoMovieHumanoidBone[] = [
    "leftUpperArm", "leftLowerArm", "leftHand",
    "rightUpperArm", "rightLowerArm", "rightHand",
  ];
  const legBones: readonly AutoMovieHumanoidBone[] = [
    "leftUpperLeg", "leftLowerLeg", "leftFoot",
    "rightUpperLeg", "rightLowerLeg", "rightFoot",
  ];
  const segments = readPerformance.colliderSegments(compiler, actor.body, actor.subject);
  const armSegments = segments.filter(({ bone }) => armBones.includes(bone));
  const legSegments = segments.filter(({ bone }) => legBones.includes(bone));
  const pairs = armSegments.flatMap((arm) =>
    legSegments.flatMap((leg) =>
      arm.shapes.flatMap((a) =>
        leg.shapes.map((b) => ({
          aBone: arm.bone,
          bBone: leg.bone,
          aIndex: AutoMovieGeometryBoneIndex[arm.bone],
          bIndex: AutoMovieGeometryBoneIndex[leg.bone],
          distance: AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(a, b),
        })),
      ),
    ),
  );
  const bonesAt = readPerformance.bones(shaped.value.performance, actor.subject);
  const readPairs = (at: number) => {
    const bones = bonesAt(at);
    return pairs.map(({ aBone, bBone, aIndex, bIndex, distance }) => {
      const a = bones[aIndex]!;
      const b = bones[bIndex]!;
      const gap = distance(
        { position: a.worldPosition, rotation: a.worldRotation },
        { position: b.worldPosition, rotation: b.worldRotation },
      );
      return { a: aBone, b: bBone, depth: Math.max(0, -gap) };
    });
  };
  const samples = times.map(readPairs);
  for (const [index, samplePairs] of samples.entries()) {
    const overlap = samplePairs.find(({ depth }) => depth > AutoMovieGeometryFilmToleranceOperations.FILM_SELF);
    assert.equal(
      overlap,
      undefined,
      `${actor.subject} ${overlap?.a}/${overlap?.b} at ${times[index]} s`,
    );
  }
  for (let index = times.length - 1; index >= 0; index--)
    assert.deepEqual(readPairs(times[index]!), samples[index]);
  assert.deepEqual(readPairs(times[0]!), samples[0]);
}

/** Seat, foot rests and grips of one rider on the displayed vehicle. */
function checkRide(
  compiler: AutoMovieCompiler,
  performance: IAutoMoviePerformanceReader,
  model: SceneArchetype.Model,
  subject: string,
  actor: IPlaygroundComposition.IPerformer,
  ride: IAutoMoviePerformanceReader.IAction,
  performers: readonly IPlaygroundComposition.IPerformer[],
  label: string,
): void {
  const authored = playgroundActionIds(performers).get(actor.subject)?.find(
    ({ id, action }) => action.name === "rideSeated" && id === ride.action,
  )?.action;
  assert(authored, `${label}: authored rideSeated params`);
  const params: IAutoMovieMotionHumanRide.IParams =
    authored.params as unknown as IAutoMovieMotionHumanRide.IParams;
  const handDistance = prepareBoneDistance(compiler, actor.body, actor.subject);
  const sides = (["left", "right"] as const).map((side) => {
    const rest = params.feet?.[side];
    return {
      side,
      foot:
        rest === undefined
          ? undefined
          : {
              rest,
              sockets: readPerformance.prepareBoneFootSockets(
                compiler,
                actor.body,
                side,
                actor.subject,
              ),
            },
    };
  });
  const bonesAt = readPerformance.bones(performance, actor.subject);
  const vehicleAt = sceneAffordanceFrame.prepare(performance, model, subject);
  const seatSite = readPerformance.prepareBoneSite(compiler, actor.body, "seat", actor.subject);
  const rest: IAutoMovieResolvedBones = readPerformance.restBones(compiler, actor.body, actor.subject);
  const measure = readPerformance.measure(compiler, actor.body, actor.subject);
  // The seat bears on whichever hangs lower, the ischia or the thighs' backs.
  const lift: number = Math.max(
    0,
    seatSite.at(rest).point.y -
      (rest[AutoMovieGeometryBoneIndex.leftUpperLeg]!.worldPosition.y - measure.thighRadius),
  );
  const duration = ride.interval.end - ride.interval.start;
  for (const share of RIDE_SHARES) {
    const at: number = ride.interval.start + share * duration;
    const bones: IAutoMovieResolvedBones = bonesAt(at);
    const siteAt: sceneAffordanceFrame.AtTime = vehicleAt(at);
    const support: sceneAffordanceFrame.IPlaced = siteAt(params.seat!);
    const seatPoint: IAutoMovieVector3 = seatSite.at(bones).point;
    const onSeat: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      AutoMovieGeometryQuaternion.inverse(support.pose.rotation),
      AutoMovieGeometryVector3.subtract(seatPoint, support.pose.translation),
    );
    assert(
      Math.abs(onSeat.y - lift) <= AutoMovieGeometryFilmToleranceOperations.FILM_BEARING,
      label + " seat height",
    );
    assert(
      onSeat.z <= 0 && onSeat.z >= -support.site.depth!,
      label + " seat depth",
    );
    for (const { side, foot } of sides) {
      if (foot !== undefined) {
        const ball: IAutoMovieVector3 = foot.sockets(bones).find(
          ({ socket }: Pick<IAutoMovieMotionHumanFoot.ISocket, "socket">): boolean =>
            socket === "ball",
        )!.point;
        const anchor: IAutoMovieVector3 = siteAt(foot.rest).pose.translation;
        assert(
          AutoMovieGeometryVector3.distance(ball, anchor) <= AutoMovieGeometryFilmToleranceOperations.FILM_BEARING,
          label + " " + foot.rest,
        );
      }
      const grip: string | undefined = params.hands?.[side];
      if (grip !== undefined) {
        const hand: AutoMovieHumanoidBone =
          side === "left" ? "leftHand" : "rightHand";
        const anchor: sceneAffordanceFrame.IPlaced = siteAt(grip);
        assert(
          handDistance(bones, hand, anchor.pose.translation) <=
            (anchor.site.aperture ?? 0) / 2 + GRIP,
          label + " " + grip,
        );
      }
    }
  }
}

/** Both wrists stay on the trolley's two handle rods through the push. */
function checkPush(
  compiler: AutoMovieCompiler,
  performance: IAutoMoviePerformanceReader,
  model: SceneArchetype.Model,
  subject: string,
  actor: IPlaygroundComposition.IPerformer,
  push: IAutoMoviePerformanceReader.IAction,
): void {
  const window = performance.contacts.find(
    ({ performer, action, part, kind }) =>
      performer === actor.subject && action === push.action && part === "leftHand" && kind === "grip",
  )!;
  const bonesAt = readPerformance.bones(performance, actor.subject);
  const cartAt = sceneAffordanceFrame.prepare(performance, model, subject);
  const handles = PUSH_HANDLES.map(({ id, socket: key }) => ({
    id,
    site: readPerformance.prepareBoneSite(compiler, actor.body, key, actor.subject),
  }));
  for (const fraction of PUSH_FRACTIONS) {
    const at: number = window.start + (window.end - window.start) * fraction;
    const bones: IAutoMovieResolvedBones = bonesAt(at);
    const siteAt: sceneAffordanceFrame.AtTime = cartAt(at);
    for (const { id, site } of handles) {
      const wrist: IAutoMovieVector3 = site.at(bones).point;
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
  performance: IAutoMoviePerformanceReader,
  subject: string,
  label: string,
): void {
  const propAt = readPerformance.prop(performance, subject);
  const start: IAutoMovieRigidTransform = propAt(0);
  const end = performance.interval.end;
  const stopped: IAutoMovieRigidTransform = propAt(end);
  assert(
    AutoMovieGeometryVector3.distance(start.position, stopped.position) > TRAVEL,
    label,
  );
  assert.deepEqual(
    propAt(end - STOPPED),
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
  performance: IAutoMoviePerformanceReader,
  object: IPlaygroundComposition.IObject,
  label: string,
): void {
  const state: (t: number) => Record<string, number> = readPerformance.state(
    performance,
    object.subject,
  );
  for (const [joint, keys] of Object.entries(object.joints ?? {})) {
    for (const { seconds, value } of keys)
      if (typeof seconds === "number")
        assert.equal(state(seconds)[joint], value, `${label} ${joint} at ${seconds} s`);
    assert.equal(
      state(performance.interval.end)[joint],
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
  const performance: IAutoMoviePerformanceReader = played.performance;
  for (const actor of played.composition.performers) {
    const motion = readPerformance.actions(performance, actor.subject, false);
    assert.equal(motion[0]?.program, "bikeTransfer", `${label} stopped mount`);
    assert.equal(motion.at(-1)?.program, "bikeTransfer", `${label} stopped dismount`);
    const ride = motion.find(({ program }) => program === "rideSeated");
    assert(ride !== undefined, `${label} ride`);
    checkBicycleClearance(played.compiler, played.composition, actor, ride, motion.at(-1)!);
  }
}

/** Bind compiler-owned bone collider shapes for point-distance checks on one bone. */
function prepareBoneDistance(
  compiler: AutoMovieCompiler,
  body: IPlaygroundComposition.Body,
  subject: string,
): (bones: IAutoMovieResolvedBones, bone: AutoMovieHumanoidBone, point: IAutoMovieVector3) => number {
  const probes = new Map(
    readPerformance.colliderSegments(compiler, body, subject).map(({ bone, shapes }) => [
      bone,
      shapes.map((shape) => AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance(shape)),
    ]),
  );
  return (bones, bone, point) => {
    const resolved = bones[AutoMovieGeometryBoneIndex[bone]];
    const readers = probes.get(bone);
    assert(resolved !== undefined && readers !== undefined && readers.length > 0, `${subject} has ${bone} colliders`);
    const frame: IAutoMovieRigidTransform = {
      position: resolved.worldPosition,
      rotation: resolved.worldRotation,
    };
    return Math.min(...readers.map((read) => read(frame)(point, point)));
  };
}
