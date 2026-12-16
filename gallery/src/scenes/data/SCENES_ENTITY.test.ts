import { qclose, vclose } from "@automovie/config";
import { AutoMovieCoreFilmTolerance, AutoMovieCoreRigidTransform, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";
import * as motions from "@automovie/motions";
import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { BakedTake } from "../../baked/BakedTake";
import { checkEntityTake } from "../../checks/checkEntityTake";
import { PlaygroundAddress } from "../../playground/PlaygroundAddress";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { TakeCompute } from "../../takes/package/TakeCompute";
import type { IComputeTakeRequest } from "../../takes/structures/ITakeRequest";
import type { ITakeResponse } from "../../takes/structures/ITakeResponse";
import type { ITake } from "../../takes/structures/ITake";
import { SCENES } from "../SCENES";
import { SceneArchetype } from "../package/SceneArchetype";
import { SceneTrack } from "../SceneTrack";
import { SCENES_ENTITY } from "./SCENES_ENTITY";
import { UNSTAGED_ENTITY_LAWS } from "./UNSTAGED_ENTITY_LAWS";

/** The scene catalog covers each public law with a playable composition or a reason. */
test("each public entity and legged law has a composition or a reason", (): void => {
  const staged: Set<string> = new Set();
  for (const scene of SCENES) {
    const motion = scene.composition?.entityMotion;
    for (const law of [...(motion?.laws ?? []), ...(motion?.groups ?? []), ...(motion?.water ?? [])])
      staged.add(law.name);
    if (motion?.cloth !== undefined) staged.add(motion.cloth.name);
    for (const object of scene.composition?.objects ?? []) {
      if (object.trajectory !== undefined)
        staged.add(ArchetypeRegistry.trajectoryExpression(object.producer));
      if (object.sheath !== undefined) staged.add("AutoMovieMotionProp.sheathe");
      if (object.worn !== undefined && "hip" in object.worn && object.worn.hip !== undefined)
        staged.add("AutoMovieMotionProp.hang");
    }
  }
  const entityOwners = Object.entries(motions).filter(([name]) =>
    name.startsWith("AutoMovieMotion") &&
    !name.startsWith("AutoMovieMotionHuman") &&
    name !== "AutoMovieMotionEntityVerdicts",
  );
  const publicLaws: Set<string> = new Set(entityOwners.flatMap(
    ([owner, namespace]) => Object.entries(namespace).flatMap(([member, value]) =>
      typeof value === "function" ? [`${owner}.${member}`] : [],
    ),
  ));
  assert.ok(publicLaws.size > 0, "the SDK exported no entity law");
  const declared: Set<string> = new Set([...staged].filter((name) => name.startsWith("AutoMovieMotion")));
  for (const [name, reason] of Object.entries(UNSTAGED_ENTITY_LAWS)) {
    assert.ok(reason.trim().length > 0, name);
    assert.ok(!declared.has(name), `${name} both plays and has an omission`);
    declared.add(name);
  }
  assert.deepEqual([...declared].sort(), [...publicLaws].sort());
});

/** The compositions survive the share-link format without losing law data. */
test("entity studies stay intact across the playground address", (): void => {
  assert.ok(SCENES_ENTITY.length > 0);
  for (const scene of SCENES_ENTITY) {
    const composition = scene.composition!;
    assert.deepEqual(PlaygroundAddress.decode(PlaygroundAddress.encode(composition)), composition, scene.id);
  }
});

test("a supported trouser bend must hold the waist and reach the declared angle", (): void => {
  const composition = SCENES_ENTITY.find(({ id }) => id === "entity-trouser-bend")!.composition!;
  const motion = composition.entityMotion!;
  const law = motion.cloth;
  assert.ok(law?.name === "AutoMovieMotionGarmentPose.prepare");
  const take = TakeCompute.take(composition, 12);
  assert.ok("track" in take);
  const cut = take.garment;
  assert.ok(cut?.motion.type === "bend");
  const check = (request: IPlaygroundComposition.IEntityMotion): void =>
    checkEntityTake(request, take, BakedTake.decode(BakedTake.encode(take)));
  check(motion);
  assert.throws(() => check({ ...motion, cloth: { ...law, bend: law.bend * 2 } }), /cuff angle|knee miter/);
  const height = Math.max(...cut.start.filter((_, i) => i % 3 === 1));
  const waist = cut.start.findIndex((y, i) => i % 3 === 1 && y === height && cut.start[i - 1]! > 0);
  assert.ok(waist > 0);
  cut.motion = { ...cut.motion, shin: [...cut.motion.shin, (waist - 1) / 3] };
  assert.throws(() => check(motion), /waist/);
});

/** The take response carries a positioned SDK refusal. */
test("a refused stock pose names the placed animal and authored key", (): void => {
  const scene = SCENES_ENTITY.find(({ id }) => id === "entity-quadruped-pose");
  const composition = scene?.composition;
  const motion = composition?.entityMotion;
  const law = motion?.laws[0];
  assert.ok(composition && motion && law?.name === "AutoMovieMotionLegged.pose");
  const dog = composition.objects?.find(({ subject }) => subject === law.subject);
  const first = law.params.keys[0];
  assert.ok(dog && first);
  const subject = "named-dog";
  const response = structuredClone(TakeCompute.answer({
    kind: "take",
    fps: 12,
    composition: {
      ...composition,
      objects: [{ ...dog, subject }],
      entityMotion: {
        ...motion,
        laws: [{ ...law, subject, params: { ...law.params, keys: [first, first] } }],
      },
    },
  }));
  assert.ok(response.kind === "refusal");
  assert.equal(response.refusal.performer, subject);
  assert.equal(response.refusal.axis, "keys[1].time");
  assert.equal(response.refusal.value, 0);
  assert.equal(response.refusal.fix, "Order the posture keys by strictly increasing film seconds.");
  assert.deepEqual(response.refusal.errors?.map(({ domain, kind, location, path }) =>
    ({ domain, kind, location, path }),
  ), [{
    domain: "motion",
    kind: "parameter",
    location: { subject, act: "pose" },
    path: "keys[1].time",
  }]);
});

/** Preserve independent route constraints during take computation. */
test("a malformed road names its car and both authored constraints", (): void => {
  const scene = SCENES_ENTITY.find(({ id }) => id === "entity-vehicle-drift");
  const composition = scene?.composition;
  const motion = composition?.entityMotion;
  const law = motion?.laws[0];
  assert.ok(composition && motion && law?.name === "AutoMovieMotionVehicle.drift");
  const response = TakeCompute.answer({
    kind: "take",
    fps: 12,
    composition: {
      ...composition,
      entityMotion: {
        ...motion,
        laws: [{
          ...law,
          params: {
            ...law.params,
            trajectory: { ...law.params.trajectory, legs: [], cruise: 0 },
          },
        }],
      },
    },
  });
  assert.ok(response.kind === "refusal");
  assert.equal(response.refusal.performer, law.subject);
  assert.equal(response.refusal.axis, "$input.trajectory.legs");
  assert.deepEqual(
    response.refusal.errors?.map(({ domain, path, value }) => [domain, path, value]),
    [
      ["constraint", "$input.trajectory.legs", 0],
      ["constraint", "$input.trajectory.cruise", 0],
    ],
  );
});

test("a missing model and subject preserve an independent road take", (): void => {
  const composition = SCENES_ENTITY.find(({ id }) => id === "entity-vehicle-drift")?.composition;
  const motion = composition?.entityMotion;
  const law = motion?.laws[0];
  const car = composition?.objects?.find(({ subject }) => subject === law?.subject);
  assert(composition && motion && car && law?.name === "AutoMovieMotionVehicle.drift");
  const broken = "missing-producer-prop";
  const absent = "absent-car";
  const original = TakeCompute.answer({ kind: "take", fps: 12, composition });
  assert(original.kind === "take");
  const request: IComputeTakeRequest = {
    kind: "take",
    fps: 12,
    composition: {
      ...composition,
      objects: [car, { ...car, subject: broken, producer: "unpublished-vehicle-producer" }],
      entityMotion: { ...motion, laws: [law, { ...law, subject: broken }, { ...law, subject: absent }] },
    },
  };
  const strict = TakeCompute.answer(request);
  const preview = TakeCompute.answer({ ...request, preview: true });
  assert(strict.kind === "refusal" && strict.value === null);
  assert(preview.kind === "refusal" && preview.value !== null);
  assert.deepEqual(preview.refusal, strict.refusal);
  assert.deepEqual(preview.refusal.errors?.map(({ path, location }) => [path, location?.subject]), [
    ["producer", broken],
    ["entityMotion.laws[2].subject", absent],
  ]);
  assert.deepEqual(preview.value.props, [car.subject]);
  assert.deepEqual(SceneTrack.sample(preview.value.track, 1)[0], SceneTrack.sample(original.take.track, 1)[0]);
  assert.deepEqual(preview.value.timeline, original.take.timeline);
});

/** Authoring still draws the certified first flight leg and reports its stop. */
test("a refused aircraft course plays its reachable prefix only in preview", (): void => {
  const composition = SCENES_ENTITY.find(({ id }) => id === "entity-aircraft-climb")?.composition;
  const law = composition?.entityMotion?.laws[0];
  assert(composition && law?.name === "AutoMovieMotionAircraft.flight");
  const request: IComputeTakeRequest = {
    kind: "take",
    fps: 12,
    composition: {
      ...composition,
      entityMotion: {
        end: 3,
        laws: [{
          ...law,
          params: {
            ...law.params,
            course: {
              start: { time: 0, position: { x: 0, y: 2, z: 0 }, heading: 0, climb: 0, speed: 4 },
              legs: [
                { type: "climb", length: 8, angle: 0, speed: 4 },
                { type: "climb", length: 1, angle: 0, speed: 100 },
              ],
              acceleration: 2,
              deceleration: 2,
            },
          },
        }],
      },
    },
  };
  const strict = TakeCompute.answer(request);
  const preview = TakeCompute.answer({ ...request, preview: true });
  assert(strict.kind === "refusal" && strict.value === null);
  assert(preview.kind === "refusal" && preview.value !== null);
  assert.deepEqual(preview.refusal, strict.refusal);
  const [finding] = preview.refusal.errors ?? [];
  assert.equal(finding?.path, "$input.course.legs[1].speed");
  assert.deepEqual(finding?.location?.point, { x: 0, y: 2, z: 8 });
  const track = preview.value.track;
  assert.equal(SceneTrack.sample(track, 1)[0]![0]!.position.z, 4);
  assert.equal(SceneTrack.sample(track, 2.5)[0]![0]!.position.z, 8);
});

test("a position beyond the track's storage range trims the displayed take", (): void => {
  const composition = SCENES_ENTITY.find(({ id }) => id === "entity-aircraft-climb")?.composition;
  const law = composition?.entityMotion?.laws[0];
  assert(composition && law?.name === "AutoMovieMotionAircraft.flight");
  const startZ = 2_147_483;
  const request: IComputeTakeRequest = {
    kind: "take",
    fps: 12,
    composition: {
      ...composition,
      entityMotion: {
        end: 2,
        laws: [{
          ...law,
          params: {
            ...law.params,
            course: {
              start: { time: 0, position: { x: 0, y: 2, z: startZ }, heading: 0, climb: 0, speed: 4 },
              legs: [{ type: "climb", length: 8, angle: 0, speed: 4 }],
              acceleration: 2,
              deceleration: 2,
            },
          },
        }],
      },
    },
  };
  const strict = TakeCompute.answer(request);
  const preview = TakeCompute.answer({ ...request, preview: true });
  assert(strict.kind === "refusal" && strict.value === null);
  assert(preview.kind === "refusal" && preview.value !== null);
  assert.deepEqual(preview.refusal, strict.refusal);
  const [finding] = preview.refusal.errors ?? [];
  assert.equal(finding?.path, "track.frames[2].groups[0].frame.position.z");
  assert.equal(finding?.location?.subject, law.subject);
  assert.equal(finding?.location?.filmTime, 2 / 12);
  const { duration, track, timeline } = preview.value;
  assert.equal(duration, 1 / 12);
  assert.equal(timeline.duration, duration);
  assert.equal(timeline.tracks[0]?.spans[0]?.to, duration);
  assert.equal(track.duration, duration);
  assert.equal(track.frames, 2);
  assert.equal(SceneTrack.sample(track, duration)[0]?.[0]?.position.z, startZ + 0.333);
});

/** A wake follows its own hull even when the pool precedes that hull in the packed track. */
test("a recorded wake follows the same path in either prop order", (): void => {
  const composition = SCENES_ENTITY.find(({ id }) => id === "entity-sailing-wake")?.composition;
  assert(composition?.objects && composition.entityMotion);
  const forward = TakeCompute.take(composition, 4);
  const reversed = TakeCompute.take({ ...composition, objects: [...composition.objects].reverse() }, 4);
  assert("track" in forward && "track" in reversed);
  assert.notEqual(forward.props.indexOf("dinghy"), reversed.props.indexOf("dinghy"));
  checkEntityTake(composition.entityMotion, forward, BakedTake.decode(BakedTake.encode(forward)));
  assert.equal(reversed.water?.[0]?.surfaces.length, reversed.track.frames);
  assert.equal(JSON.stringify(reversed.water), JSON.stringify(forward.water));
});

/** Only the ox can walk when the cart has no hitch to follow. */
test("removing the yoke preserves the ox stride in a preview and refuses the cart", (): void => {
  const composition: IPlaygroundComposition | null | undefined =
    SCENES_ENTITY.find(({ id }) => id === "entity-ox-cart")?.composition;
  assert.ok(composition?.objects);
  const request: IComputeTakeRequest = {
    kind: "take",
    fps: 12,
    composition: {
      ...composition,
      objects: composition.objects.map((object) => object.subject === "ox"
        ? { ...object, params: { mass: 300 } }
        : object),
    },
  };
  const strict: ITakeResponse = TakeCompute.answer(request);
  const preview: ITakeResponse = TakeCompute.answer({ ...request, preview: true });
  assert.ok(strict.kind === "refusal" && strict.value === null);
  assert.ok(preview.kind === "refusal" && preview.value !== null);
  assert.deepEqual(preview.refusal, strict.refusal);
  assert.equal(preview.refusal.errors?.[0]?.path, "$input.cart.site");
  assert.equal(preview.refusal.errors?.[0]?.location?.subject, "cart");
  assert.deepEqual(preview.value.timeline.tracks.map(({ subject }) => subject), ["ox"]);
  const { track, props } = preview.value;
  const start: SceneTrack.IPlacement[][] = SceneTrack.sample(track, 0);
  const end: SceneTrack.IPlacement[][] = SceneTrack.sample(track, preview.value.duration);
  const ox: number = props.indexOf("ox");
  const cart: number = props.indexOf("cart");
  // Catavitello et al. (2018), Table 1. The walk lasts four seconds at 0.71 m/s.
  assert.ok(Math.abs(end[ox]![0]!.position.z - start[ox]![0]!.position.z - 2.84) <= 1 / SceneTrack.POSITION_SCALE);
  assert.ok(vclose(start[cart]![0]!.position, end[cart]![0]!.position, 1 / SceneTrack.POSITION_SCALE));
});

/** Compare the hook on the displayed yoke with the cart's coupling in world metres. */
function checkOxCart(take: ITake): void {
  const objects: readonly IPlaygroundComposition.IObject[] =
    SCENES_ENTITY.find(({ id }) => id === "entity-ox-cart")!.composition!.objects!;
  const ox: SceneArchetype.Model = SceneArchetype.model(objects.find(({ subject }) => subject === "ox")!);
  const cart: SceneArchetype.Model = SceneArchetype.model(objects.find(({ subject }) => subject === "cart")!);
  const base: string = "yoke-hitch-base";
  const rest: IAutoMovieTransform | null | undefined = ox.parts.find(({ id }) => id === base)?.transform;
  assert.ok(rest);
  const hook: IAutoMovieVector3 = AutoMovieCoreRigidTransform.prepareLocalPoint({
    position: rest.translation, rotation: rest.rotation,
  })(ox.affordance("hitch").frame.translation);
  const coupling: IAutoMovieVector3 = cart.affordance("coupling").frame.translation;
  const oxIndex: number = take.props.indexOf("ox");
  const cartIndex: number = take.props.indexOf("cart");
  const entry: number = take.track.orders[oxIndex]!.indexOf(SceneTrack.PROP_PART + base);
  assert.ok(entry > 0);
  const reader: SceneTrack.IPrepared = SceneTrack.prepare(take.track);
  const first: SceneTrack.IPlacement = reader.sample(0)[oxIndex]![entry]!;
  for (let frame: number = 0; frame < take.track.frames; ++frame) {
    const time: number = Math.min(frame / take.track.fps, take.duration);
    const poses: SceneTrack.IPlacement[][] = reader.sample(time);
    const animal: SceneTrack.IPlacement[] = poses[oxIndex]!;
    // OX_GAIT_TABLE holds the neck at rest. The yoke moves with the animal
    // but must neither slide nor rotate on it during this straight walk.
    const yoke: SceneTrack.IPlacement = animal[entry]!;
    assert.ok(vclose(yoke.position, first.position, 1 / SceneTrack.POSITION_SCALE));
    assert.ok(qclose(yoke.rotation, first.rotation, 8 / SceneTrack.ROTATION_SCALE ** 2));
    assert.ok(Math.abs(animal[0]!.position.z - 0.71 * time) <= 1 / SceneTrack.POSITION_SCALE);
    const local: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint(yoke)(hook);
    const hitch: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint(animal[0]!)(local);
    const shaft: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint(poses[cartIndex]![0]!)(coupling);
    const gap: number = AutoMovieCoreVector3.distance(hitch, shaft);
    assert.ok(gap <= AutoMovieCoreFilmTolerance.SITE, `Cart misses yoke by ${gap} m at ${time} s`);
  }
}

/** Parts the viewer must see move relative to the prop, even when its root moves too. */
const ARTICULATIONS: Readonly<Record<string, readonly string[]>> = {
  "entity-aircraft-climb": ["upper-blade", "lower-blade"],
  "entity-aircraft-bank": ["upper-blade", "lower-blade"],
  "entity-helicopter-autorotation": ["left-rotor-blade", "right-rotor-blade"],
  "entity-bird-flight": ["left-arm-wing", "right-arm-wing", "left-hand-wing", "right-hand-wing"],
  "entity-bird-wing-binding": ["left-arm-wing", "right-arm-wing", "left-hand-wing", "right-hand-wing"],
  "entity-bird-walk": ["left-toes", "right-toes"],
  "entity-fish-tail": ["caudal-fin"],
  "entity-snake-serpentine": ["segment-1", "segment-2"],
  "entity-insect-wings": ["left-forewing", "left-hindwing", "right-forewing", "right-hindwing"],
  "entity-flower-wind": ["stem"],
  "entity-shrub-wind": ["stem-0", "stem-1", "stem-2"],
  "entity-quadruped-pose": ["head"],
  "entity-quadruped-sit": ["leftHindFemur", "rightHindFemur"],
  "entity-quadruped-stand": ["leftHindFemur", "rightHindFemur"],
  "entity-quadruped-attend": ["head"],
  "entity-quadruped-shake": ["head"],
};

/** Read local transforms so that translating the whole model cannot fake a stride. */
function checkArticulation(take: ITake, subject: string, parts: readonly string[]): void {
  const group: number = take.props.indexOf(subject);
  assert.ok(group >= 0, subject);
  const track: SceneTrack.ITrack = take.track;
  const reader: SceneTrack.IReader = SceneTrack.prepare(track);
  // Two rounded positions can differ by one unit per coordinate. Normalizing
  // four rounded quaternion components gives at most two units of error per
  // rotation, hence a dot deficit of half the squared four-unit distance.
  const positionError: number = 1 / SceneTrack.POSITION_SCALE;
  const dotError: number = 8 / SceneTrack.ROTATION_SCALE ** 2;
  const rest: SceneTrack.ITransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const current: SceneTrack.ITransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  for (const part of parts) {
    const entry: number = track.orders[group]!.indexOf(SceneTrack.PROP_PART + part);
    assert.ok(entry > 0, `${subject} lost its ${part} placement`);
    const offset: number = reader.offsets[group]! + entry * SceneTrack.STRIDE;
    reader.seek(0);
    reader.read(offset, rest);
    let moves: boolean = false;
    for (let frame: number = 1; frame < track.frames && !moves; ++frame) {
      reader.seek(Math.min(frame / track.fps, take.duration));
      reader.read(offset, current);
      moves = !qclose(current.rotation, rest.rotation, dotError) ||
        !vclose(current.position, rest.position, positionError);
    }
    assert.ok(moves, `${subject} keeps ${part} fixed relative to its root`);
  }
}

/** Sample the baked studies, including both the walking leader and the rolling cart. */
test("the stock entity studies produce moving prop tracks", (): void => {
  const failures: string[] = [];
  for (const scene of SCENES_ENTITY) {
    const composition = scene.composition!;
    try {
      const motion = composition.entityMotion;
      assert.ok(motion, "the study declares its entity motion");
      const take = TakeCompute.take(composition, 12);
      if (!("track" in take)) {
        failures.push(`${scene.id}: ${JSON.stringify(take)}`);
        continue;
      }
      assert.equal(take.track.fps, 12);
      const baked = BakedTake.decode(BakedTake.encode(take));
      assert.deepEqual(baked.figures, [], "an entity take has no human figure group");
      checkEntityTake(motion, take, baked);
      const parts: readonly string[] | undefined = ARTICULATIONS[scene.id];
      if (parts !== undefined) checkArticulation(baked, "model", parts);
      if (scene.id === "entity-ox-cart" || scene.id === "entity-horse-cart") {
        const ox: boolean = scene.id === "entity-ox-cart";
        checkArticulation(baked, ox ? "ox" : "horse", [
          "leftForeCannon", "rightForeCannon", "leftHindCannon", "rightHindCannon",
        ]);
        checkArticulation(baked, "cart", ["wheel-left", "wheel-right"]);
        if (ox) checkOxCart(baked);
      }
    } catch (error: unknown) {
      failures.push(`${scene.id}: ${String(error)}`);
    }
  }
  assert.deepEqual(failures, []);
}, 60_000);
