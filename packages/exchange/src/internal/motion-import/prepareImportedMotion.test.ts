import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryQuaternion as Quaternion,
} from "@automovie/geometry";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import { nclose, vclose } from "@automovie/config";

import type {
  AutoMovieHumanoidBone,
  IAutoMovieImportedNodeBoneMapping,
  IAutoMovieMotion,
  IAutoMovieMotionImport,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieIngestMotion } from "../../motion/AutoMovieIngestMotion";
import {
  MOTION_FIXTURE_BONES,
  MOTION_FIXTURE_HIPS,
  MOTION_FIXTURE_TIMES,
  createMotionFixture,
  motionFixtureTurn,
  type IMotionFixture,
  type IMotionFixtureTrack,
} from "../test/ingest/createMotionFixture";
import { encodeMotionFixture } from "../test/ingest/encodeMotionFixture";

/** FLOAT samplers and clinical round trips leave at most this, in metres. */
const REACH: number = 1e-6;

/**
 * The farthest a joint may stand from its source between two keys, in metres:
 * the hips within 0.1 mm, and four turning bones at most 0.01 degree off each
 * above a hand that stays within a metre of all of them.
 */
const SUBFRAME: number = 1e-4 + (4 * 0.01 * Math.PI) / 180;

function turn(x: number, y: number, z: number, degrees: number): IAutoMovieQuaternion {
  return Quaternion.prepareAxisAngle({ x, y, z })(degrees);
}

/** Reads poses on the humanoid tables that clinical motion is written on. */
function resolver(
  skeleton: IAutoMovieMotionImport.IPrepared["source"],
): (pose: IAutoMoviePose) => readonly IAutoMovieResolvedBone[] {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const rig = compiler.motion.query.prepareRig({
      skeleton,
      jointAxes: AutoMovieGeometryHumanoidJointAxes,
      restFrames: AutoMovieHumanoidRestFrame,
    });
    assert.ok(rig.success);
    const reader = rig.value;
    return (pose: IAutoMoviePose): readonly IAutoMovieResolvedBone[] => {
      const sample = reader.read({ pose });
      assert.ok(sample.success);
      return sample.value.bones;
    };
  } finally {
    compiler.close();
  }
}

/** Read the imported clip on the same playback path as a recorded motion. */
function sampler(motion: IAutoMovieMotion): (time: number) => IAutoMoviePose {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const clip = compiler.motion.query.preparePlayback(motion);
    assert.ok(clip.success);
    const reader = clip.value;
    return (time: number): IAutoMoviePose => {
      const sample = reader.read(time);
      assert.ok(sample.success);
      return sample.value.pose;
    };
  } finally {
    compiler.close();
  }
}

function prepare(
  fixture: IMotionFixture,
  change: (source: IAutoMovieMotionImport) => void = (): void => {},
): IAutoMovieMotionImport.IPrepared {
  const source: IAutoMovieMotionImport = AutoMovieIngestMotion.readGltf(
    encodeMotionFixture(fixture),
  );
  change(source);
  return AutoMovieIngestMotion.prepare({
    source,
    take: "clip_0",
    mapping: source.mapping,
    skeleton: "source",
    motionId: "walk",
  });
}

/**
 * World joint positions of the performance at a fraction of the way from one
 * key to the next. Each bone turns about one axis, so a slerp between two keys
 * turns it by the angle in between.
 */
function expected(key: number, fraction: number): Map<AutoMovieHumanoidBone, IAutoMovieVector3> {
  const at: Map<AutoMovieHumanoidBone, IAutoMovieVector3> = new Map();
  const turns: Map<AutoMovieHumanoidBone, IAutoMovieQuaternion> = new Map();
  for (const [bone, parent, [x, y, z]] of MOTION_FIXTURE_BONES) {
    const local: IAutoMovieQuaternion = motionFixtureTurn(bone, key, fraction);
    if (parent === null) {
      const from: readonly number[] = MOTION_FIXTURE_HIPS[key]!;
      const to: readonly number[] = MOTION_FIXTURE_HIPS[key + 1] ?? from;
      const [hx, hy, hz]: number[] = from.map(
        (value: number, axis: number): number => value + (to[axis]! - value) * fraction,
      );
      at.set(bone, { x: hx!, y: hy!, z: hz! });
      turns.set(bone, local);
      continue;
    }
    const above: IAutoMovieQuaternion = turns.get(parent)!;
    const from: IAutoMovieVector3 = at.get(parent)!;
    const arm: IAutoMovieVector3 = Quaternion.rotateVector(above, { x, y, z });
    at.set(bone, { x: from.x + arm.x, y: from.y + arm.y, z: from.z + arm.z });
    turns.set(bone, Quaternion.multiply(above, local));
  }
  return at;
}

/** Requires every prepared joint to follow the performance at and between keys. */
function follows(prepared: IAutoMovieMotionImport.IPrepared): void {
  for (const [fraction, limit] of [[0, REACH], [0.1, SUBFRAME], [0.37, SUBFRAME], [0.5, SUBFRAME], [0.83, SUBFRAME]] as const) {
    const { distance, bone, key }: IDeviation = deviation(prepared, fraction);
    assert.ok(distance <= limit, `${bone} misses by ${distance} m ${fraction} past key ${key}`);
  }
}

interface IDeviation {
  distance: number;
  bone: AutoMovieHumanoidBone;
  key: number;
}

/**
 * The largest distance between a prepared joint and the performance, at one
 * fraction of every key interval.
 */
function deviation(
  { source, motion }: IAutoMovieMotionImport.IPrepared,
  fraction: number,
): IDeviation {
  const resolve: ReturnType<typeof resolver> = resolver(source);
  const sample: ReturnType<typeof sampler> = sampler(motion);
  let worst: IDeviation = { distance: 0, bone: "hips", key: 0 };
  for (const [key, time] of MOTION_FIXTURE_TIMES.entries()) {
    const next: number | undefined = MOTION_FIXTURE_TIMES[key + 1];
    if (next === undefined && fraction > 0) break;
    const wanted: Map<AutoMovieHumanoidBone, IAutoMovieVector3> = expected(key, fraction);
    const bones: readonly IAutoMovieResolvedBone[] = resolve(
      sample(time + ((next ?? time) - time) * fraction),
    );
    assert.equal(bones.length, wanted.size);
    for (const { bone, worldPosition: p } of bones) {
      const q: IAutoMovieVector3 = wanted.get(bone)!;
      const distance: number = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
      if (distance > worst.distance) worst = { distance, bone, key };
    }
  }
  return worst;
}

describe("prepareImportedMotion", (): void => {
  test("reproduces every world joint of a rig whose rests are unrotated", (): void => {
    const prepared: IAutoMovieMotionImport.IPrepared = prepare(createMotionFixture());
    follows(prepared);
    assert.deepEqual(prepared.omitted, []);
    for (const { rest } of prepared.source.bones)
      assert.deepEqual(rest.rotation, { x: 0, y: 0, z: 0, w: 1 });
  });

  test("gives the same motion whatever the joints' local axes and static nodes are", (): void => {
    const rolls: readonly IAutoMovieQuaternion[] = [
      turn(0, 0, 1, 90),
      turn(1, 0, 0, 180),
      turn(0.6, 0, 0.8, -125),
      turn(0, 1, 0, 37),
    ];
    const rolled: IMotionFixture = createMotionFixture({
      axes: (bone: AutoMovieHumanoidBone): IAutoMovieQuaternion =>
        rolls[
          MOTION_FIXTURE_BONES.findIndex(([name]): boolean => name === bone) %
            rolls.length
        ]!,
      helpers: {
        hips: turn(0, 1, 0, 90),
        leftLowerArm: turn(0, 0, 1, 90),
        rightFoot: turn(1, 0, 0, 180),
      },
    });
    follows(prepare(rolled));
    // Renaming moves no joint once the map is confirmed.
    for (const node of rolled.nodes) node.name = `joint ${node.name.length}`;
    const mapping: IAutoMovieImportedNodeBoneMapping[] = [...rolled.bones].map(
      ([bone, node]: [AutoMovieHumanoidBone, number]): IAutoMovieImportedNodeBoneMapping => ({
        bone,
        node: `node_${node}`,
      }),
    );
    follows(prepare(rolled, (source: IAutoMovieMotionImport): void => { source.mapping = mapping; }));
  });

  test("does not hide a roll the animation never compensated", (): void => {
    const rolled: IMotionFixture = createMotionFixture({
      axes: (bone: AutoMovieHumanoidBone): IAutoMovieQuaternion =>
        // About the arm's own axis no joint would move.
        bone === "leftUpperArm" ? turn(0, 0, 1, 90) : Quaternion.identity(),
    });
    rolled.tracks = createMotionFixture().tracks;
    assert.ok(deviation(prepare(rolled), 0).distance > 0.01);
  });

  test("carries a scaled and turned armature into the hips path", (): void => {
    const fixture: IMotionFixture = createMotionFixture();
    const armature: number = fixture.nodes.length;
    // Centimetres, Z up: the armature turns file Z to world Y.
    const up: IAutoMovieQuaternion = turn(1, 0, 0, -90);
    const down: IAutoMovieQuaternion = Quaternion.inverse(up);
    function local([x, y, z]: readonly number[]): number[] {
      const v: IAutoMovieVector3 = Quaternion.rotateVector(down, { x: x!, y: y!, z: z! });
      return [v.x * 100, v.y * 100, v.z * 100];
    }
    const hips: IMotionFixture["nodes"][number] = fixture.nodes[0]!;
    hips.translation = local(hips.translation) as [number, number, number];
    hips.rotation = [down.x, down.y, down.z, down.w];
    const path: IMotionFixtureTrack = fixture.tracks.at(-1)!;
    path.values = MOTION_FIXTURE_HIPS.flatMap(local);
    // The hips stand upright in the world, so offsets below them only scale.
    for (const node of fixture.nodes.slice(1))
      node.translation = node.translation.map((v: number): number => v * 100) as [number, number, number];
    // The hips never turn in this performance, so their keys equal their rest.
    fixture.tracks[0]!.values = MOTION_FIXTURE_TIMES.flatMap((): number[] => [...hips.rotation]);
    fixture.nodes.push({
      name: "Armature",
      translation: [0, 0, 0],
      rotation: [up.x, up.y, up.z, up.w],
      children: [0],
    });
    const source: IAutoMovieMotionImport = AutoMovieIngestMotion.readGltf(
      encodeMotionFixture(fixture),
    );
    source.nodes[armature]!.transform.scale = { x: 0.01, y: 0.01, z: 0.01 };
    follows(
      AutoMovieIngestMotion.prepare({
        source, take: "clip_0", mapping: source.mapping, skeleton: "source", motionId: "walk",
      }),
    );
  });

  test("moves spline tangents with their keys", (): void => {
    function spline(fixture: IMotionFixture): IMotionFixture {
      for (const track of fixture.tracks) {
        const width: number = track.path === "rotation" ? 4 : 3;
        const keys: number[][] = MOTION_FIXTURE_TIMES.map((_time, key): number[] =>
          track.values.slice(key * width, (key + 1) * width),
        );
        track.interpolation = "CUBICSPLINE";
        track.values = keys.flatMap((value: number[], key: number): number[] => {
          const before: number[] = keys[Math.max(0, key - 1)]!;
          const after: number[] = keys[Math.min(keys.length - 1, key + 1)]!;
          const tangent: number[] = value.map((_v, i): number => after[i]! - before[i]!);
          return [...tangent, ...value, ...tangent];
        });
      }
      return fixture;
    }
    const plain: IAutoMovieMotionImport.IPrepared = prepare(spline(createMotionFixture()));
    const rolled: IAutoMovieMotionImport.IPrepared = prepare(
      spline(createMotionFixture({
        axes: (): IAutoMovieQuaternion => turn(0.6, 0, 0.8, 75),
        helpers: { hips: turn(0, 1, 0, 90) },
      })),
    );
    assert.ok(plain.motion.keyframes.length > MOTION_FIXTURE_TIMES.length);
    const a: ReturnType<typeof resolver> = resolver(plain.source);
    const b: ReturnType<typeof resolver> = resolver(rolled.source);
    const times: number[] = plain.motion.keyframes.map(({ time }): number => time);
    let compared: number = 0;
    for (const { time, pose } of rolled.motion.keyframes) {
      const twin: number = times.indexOf(time);
      if (twin === -1) continue;
      ++compared;
      const reference: Map<string, IAutoMovieVector3> = new Map(
        a(plain.motion.keyframes[twin]!.pose).map(({ bone, worldPosition }) => [bone, worldPosition]),
      );
      for (const { bone, worldPosition } of b(pose))
        assert.ok(vclose(worldPosition, reference.get(bone)!, REACH), `${bone} at ${time}`);
    }
    assert.ok(compared > MOTION_FIXTURE_TIMES.length);
  });

  test("holds a stepped take's value until the next key on both sides of it", (): void => {
    const fixture: IMotionFixture = createMotionFixture();
    for (const track of fixture.tracks) track.interpolation = "STEP";
    const { source, motion }: IAutoMovieMotionImport.IPrepared = prepare(fixture);
    const resolve: ReturnType<typeof resolver> = resolver(source);
    const sample: ReturnType<typeof sampler> = sampler(motion);
    for (const [key, time] of MOTION_FIXTURE_TIMES.entries()) {
      const wanted: Map<AutoMovieHumanoidBone, IAutoMovieVector3> = expected(key, 0);
      const next: number | undefined = MOTION_FIXTURE_TIMES[key + 1];
      for (const at of next === undefined ? [time] : [time, (time + next) / 2, next - 1e-6])
        for (const { bone, worldPosition } of resolve(sample(at)))
          assert.ok(vclose(worldPosition, wanted.get(bone)!, REACH), `${bone} at ${at}`);
    }
  });

  test("names every track it leaves out and keeps unanimated bones at rest", (): void => {
    const fixture: IMotionFixture = createMotionFixture();
    const spine: number = fixture.bones.get("spine")!;
    const hand: number = fixture.bones.get("leftHand")!;
    fixture.nodes.push({ name: "tail", translation: [0, 0, 0], rotation: [0, 0, 0, 1], children: [] });
    const tail: number = fixture.nodes.length - 1;
    fixture.nodes[0]!.children.push(tail);
    fixture.tracks = fixture.tracks.filter(({ node }): boolean => node !== hand);
    fixture.tracks.push(
      { node: spine, path: "scale", times: [0, 1], values: [1, 1, 1, 1, 1, 1] },
      { node: spine, path: "translation", times: [0, 1], values: [0, 0.1, 0, 0, 0.1, 0] },
      { node: tail, path: "rotation", times: [0, 1], values: [0, 0, 0, 1, 0, 0, 0, 1] },
    );
    const prepared: IAutoMovieMotionImport.IPrepared = prepare(fixture);
    assert.deepEqual(prepared.omitted, [
      { node: `node_${spine}`, path: "scale", reason: "scale" },
      { node: `node_${spine}`, path: "translation", reason: "translation" },
      { node: `node_${tail}`, path: "rotation", reason: "unmapped" },
    ]);
    follows(prepared);
    assert.ok(prepared.motion.keyframes.every(({ pose }): boolean => pose.joints.every(({ bone }): boolean => bone !== "leftHand")));
  });

  test("moves hips that have a path but no turn", (): void => {
    const fixture: IMotionFixture = createMotionFixture({ helpers: { hips: turn(0, 1, 0, 90) } });
    const hips: number = fixture.bones.get("hips")!;
    fixture.tracks = fixture.tracks.filter(({ node, path }): boolean => node !== hips || path === "translation");
    const prepared: IAutoMovieMotionImport.IPrepared = prepare(fixture);
    follows(prepared);
    const half: IAutoMovieMotion["keyframes"][number] = prepared.motion.keyframes.find(
      ({ time }): boolean => time === 0.5,
    )!;
    assert.ok(nclose(half.pose.root!.translation.z, 0.3, REACH));
  });

  test("refuses a moving node above a bone, an unknown take and an invalid map", (): void => {
    const fixture: IMotionFixture = createMotionFixture({ helpers: { leftFoot: Quaternion.identity() } });
    const helper: number = fixture.bones.get("leftFoot")! - 1;
    const source: IAutoMovieMotionImport = AutoMovieIngestMotion.readGltf(
      encodeMotionFixture({
        ...fixture,
        tracks: [...fixture.tracks, { node: helper, path: "rotation", times: [0, 1], values: [0, 0, 0, 1, 0, 0, 0, 1] }],
      }),
    );
    function run(change: Partial<IAutoMovieMotionImport.ISelection>): () => unknown {
      return (): unknown => AutoMovieIngestMotion.prepare({
        source, take: "clip_0", mapping: source.mapping, skeleton: "source", motionId: "walk", ...change,
      });
    }
    assert.throws(run({}), {
      message: `Imported motion take "clip_0" animates node "node_${helper}", which has no mapped bone, above "leftFoot".`,
    });
    assert.throws(run({ take: "clip_9" }), /take "clip_9" is not present/u);
    const [first, second]: IAutoMovieImportedNodeBoneMapping[] = source.mapping;
    assert.throws(run({ mapping: [] }), /needs the bone "hips"/u);
    assert.throws(run({ mapping: [{ bone: "hips", node: "node_99" }] }), /node "node_99" is not present/u);
    assert.throws(run({ mapping: [first!, { ...second!, node: first!.node }] }), /repeats node/u);
    assert.throws(run({ mapping: [first!, { ...second!, bone: first!.bone }] }), /repeats bone/u);
    assert.throws(
      run({ mapping: [{ bone: "spine", node: first!.node }, { bone: "hips", node: second!.node }] }),
      /must (?:not )?lie below/u,
    );
  });
});

test("rejects a zero quaternion before normalizing imported rotations", (): void => {
  assert.throws(() => prepare(createMotionFixture(), (source) => {
    const rotation = source.takes[0]!.tracks.find((track) =>
      track.channel.kind === "node" && track.channel.path === "rotation");
    assert.ok(rotation);
    rotation.values.fill(0, 0, 4);
  }), /finite nonzero length/);
});
