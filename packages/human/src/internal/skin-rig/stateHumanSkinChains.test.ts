import {
  AutoMovieGeometryImplicitSkinning,
  AutoMovieGeometryMath,
  AutoMovieGeometryModelValidationOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieResolvedBone,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { createHumanTubeConstruction } from "../test/skin-rig/createHumanTubeConstruction";
import { stateHumanValues } from "../test/skin-rig/stateHumanValues";
import type { IHumanChannelMotion } from "./IHumanChannelMotion";
import type { IHumanHelper } from "./IHumanHelper";
import type { IHumanSkinChain } from "./IHumanSkinChain";
import { createHumanSkinInstance } from "./createHumanSkinInstance";

const RINGS = 15;
const SIDES = 8;
const HINGE: IHumanHelper["constraint"] = { flexion: { min: -60, max: 60 }, abduction: null, twist: null };
const FIXED: IHumanHelper["constraint"] = { flexion: null, abduction: null, twist: null };

/** Straight tubes that face outward, each from one place along another vector. */
function tubes(
  radius: number, ...lines: readonly (readonly [from: IAutoMovieVector3, along: IAutoMovieVector3])[]
): { positions: number[]; indices: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const [from, along] of lines) {
    const base: number = positions.length / 3;
    const way: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(along);
    const side: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(way, Math.abs(way.x) > 0.5 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 }));
    const over: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(way, side);
    for (let i = 0; i <= RINGS; ++i)
      for (let k = 0; k < SIDES; ++k) {
        const angle: number = (2 * Math.PI * k) / SIDES;
        const { x, y, z } = AutoMovieGeometryVector3.add(
          AutoMovieGeometryVector3.add(from, AutoMovieGeometryVector3.scale(along, i / RINGS)),
          AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.scale(side, radius * AutoMovieGeometryMath.cos(angle)), AutoMovieGeometryVector3.scale(over, radius * AutoMovieGeometryMath.sin(angle))),
        );
        positions.push(x, y, z);
        if (i === RINGS) continue;
        const [a, b] = [base + SIDES * i + k, base + SIDES * i + (k + 1) % SIDES];
        indices.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
      }
  }
  return { positions, indices };
}

const base: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(createHumanTubeConstruction(1, { contact: false }));

/** The rest of a link that lies along the axes of the skin at a place under a bone. */
function under(bone: string, at: IAutoMovieVector3): IAutoMovieTransform {
  const { worldPosition, worldRotation }: IAutoMovieResolvedBone = base.restBones.find((one) => one.bone === bone)!;
  const rotation = AutoMovieGeometryQuaternion.inverse(worldRotation);
  return { translation: AutoMovieGeometryQuaternion.rotateVector(rotation, AutoMovieGeometryVector3.subtract(at, worldPosition)), rotation, scale: { x: 1, y: 1, z: 1 } };
}

function onward(translation: IAutoMovieVector3): IAutoMovieTransform {
  return { translation, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
}

function bend(channel: string, joint: string, flexion: number): IHumanChannelMotion {
  return { channel, joint, flexion, abduction: 0, twist: 0 };
}

/** Greatest way of a run of vertices between two readings, metres. */
function moved(a: ArrayLike<number>, b: ArrayLike<number>, from: number, to: number): number {
  let most: number = 0;
  for (let v = 3 * from; v < 3 * to; v += 3)
    most = Math.max(most, AutoMovieGeometryMath.hypot(a[v]! - b[v]!, a[v + 1]! - b[v + 1]!, a[v + 2]! - b[v + 2]!));
  return most;
}

describe("a part of a chain, a surface and its actions", (): void => {
  test("compares direct and projected poses of a two-link tube on the same triangles", () => {
    const root = { x: 0.12, y: 1.56, z: 0 };
    // Flexion is about local X. Put the neutral axis down local Y.
    const step = { x: 0, y: -0.04, z: 0 };
    const end = AutoMovieGeometryVector3.scale(step, 2);
    const chain: IHumanSkinChain = {
      name: "tube",
      links: [
        { bone: "tubeBase", parent: "head", rest: under("head", root), constraint: FIXED },
        { bone: "tubeTip", parent: "tubeBase", rest: onward(step), constraint: HINGE },
      ],
      ends: { tubeTip: AutoMovieGeometryVector3.add(root, end) },
      motions: [bend("tubeLift", "tubeTip", 20)],
      thickness: 0.012,
    };
    const surface = tubes(chain.thickness / 2, [root, end]);
    const skin = AutoMovieHumanPreparedSkin.prepare(createHumanTubeConstruction(1, {
      contact: false, chains: [chain],
      pieces: [{ name: "tube", joint: "head", material: "human.skin", chain: "tube", ...surface }],
    }));
    const mesh = skin.mouthMeshes.find(({ name }) => name === "tube")!.mesh;
    assert.equal(mesh.skin!.strain!.maximum, 2);
    let builds: number = 0;
    let solves: number = 0;
    const placement = (): AutoMovieGeometryImplicitSkinning.IMeshPlacement => {
      ++builds;
      const held = AutoMovieGeometryImplicitSkinning.prepareMeshContact(mesh, skin.restBones).instantiatePositions();
      return {
        skin: held.skin,
        project(...args) {
          ++solves;
          return held.project(...args);
        },
      };
    };
    const direct = createHumanSkinInstance(skin, undefined);
    const projected = createHumanSkinInstance(skin, undefined, new Map([["tube", placement]]));
    const reference = skin.instantiate();
    const rest = Float64Array.from(surface.positions);
    const point = (positions: Float64Array, v: number): IAutoMovieVector3 =>
      ({ x: positions[3 * v]!, y: positions[3 * v + 1]!, z: positions[3 * v + 2]! });
    function check(positions: Float64Array): void {
      const centres = Array.from({ length: RINGS + 1 }, (_, row) =>
        AutoMovieGeometryVector3.mean(Array.from({ length: SIDES }, (_, k) => point(positions, row * SIDES + k))));
      let peak: number = 0;
      for (let t = 0; t < surface.indices.length; t += 3) {
        const a = surface.indices[t]!;
        const b = surface.indices[t + 1]!;
        const c = surface.indices[t + 2]!;
        const side = (p: Float64Array, i: number, j: number) => AutoMovieGeometryVector3.subtract(point(p, j), point(p, i));
        for (const [i, j] of [[a, b], [b, c], [c, a]] as const)
          peak = Math.max(peak, AutoMovieGeometryVector3.length(side(positions, i, j)) / AutoMovieGeometryVector3.length(side(rest, i, j)));
        const normal = AutoMovieGeometryVector3.cross(side(positions, a, b), side(positions, a, c));
        const outward = AutoMovieGeometryVector3.subtract(point(positions, a), centres[Math.floor(a / SIDES)]!);
        assert.ok(AutoMovieGeometryVector3.dot(normal, outward) > 0, `inverted triangle ${t / 3}`);
      }
      assert.ok(peak <= 2, `peak stretch ${peak}`);
    }
    try {
      assert.equal(builds, 0);
      for (const [i, tubeLift] of [0, 1, 0].entries()) {
        for (const instance of [direct, projected, reference]) {
          assert.ok(instance.applyPose({ root: null, values: stateHumanValues({ tubeLift }) }).success);
          const posed = instance.partPositions("tube");
          check(posed);
          assert.equal(instance.partPositions("tube"), posed);
          assert.deepEqual(instance.missed(), []);
          const travel = moved(posed, rest, RINGS * SIDES, (RINGS + 1) * SIDES);
          assert.ok(tubeLift ? travel > 0.005 : travel < 2e-7);
        }
        assert.deepEqual(reference.partPositions("tube"), projected.partPositions("tube"));
        assert.equal(builds, 1);
        assert.equal(solves, i + 1);
      }
    } finally {
      direct.dispose();
      projected.dispose();
      reference.dispose();
    }
  });

  test("a trunk under the head curls and lifts by data alone", (): void => {
    const root: IAutoMovieVector3 = { x: 0.13, y: 1.56, z: 0 };
    const step: IAutoMovieVector3 = { x: 0, y: -0.1, z: 0 };
    const trunk: IHumanSkinChain = {
      name: "trunk",
      links: [
        { bone: "trunkRoot", parent: "head", rest: under("head", root), constraint: HINGE },
        { bone: "trunkMiddle", parent: "trunkRoot", rest: onward(step), constraint: HINGE },
        { bone: "trunkTip", parent: "trunkMiddle", rest: onward(step), constraint: HINGE },
      ],
      ends: { trunkTip: AutoMovieGeometryVector3.add(root, AutoMovieGeometryVector3.scale(step, 3)) },
      motions: [
        bend("trunkLift", "trunkRoot", 40),
        bend("trunkCurl", "trunkMiddle", 45), bend("trunkCurl", "trunkTip", 45),
      ],
      thickness: 0.04,
    };
    const surface = tubes(0.02, [root, AutoMovieGeometryVector3.scale(step, 3)]);
    const skin: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(createHumanTubeConstruction(1, {
      contact: false,
      chains: [trunk],
      pieces: [{ name: "trunk", joint: "head", material: "human.skin", chain: "trunk", ...surface }],
    }));
    const [part] = skin.mouthMeshes;
    assert.deepEqual([part!.name, part!.bone, part!.material], ["trunk", "head", "human.skin"]);
    assert.deepEqual([...part!.mesh.skin!.joints].sort((a, b) => a < b ? -1 : 1), ["trunkMiddle", "trunkRoot", "trunkTip"]);
    const validation = AutoMovieGeometryModelValidationOperations.validateModel({ model: skin.model });
    assert.ok(validation.success, JSON.stringify(validation));

    const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
    const read = (values: Parameters<typeof stateHumanValues>[0]): Float64Array => {
      assert.ok(instance.applyPose({ root: null, values: stateHumanValues(values) }).success);
      return Float64Array.from(instance.partPositions("trunk"));
    };
    const count: number = surface.positions.length / 3;
    const rest: Float64Array = read({});
    assert.ok(moved(rest, surface.positions, 0, count) < 2e-7, "rest");
    const [lift, curl, half] = [read({ trunkLift: 1 }), read({ trunkCurl: 1 }), read({ trunkCurl: 0.5 })];
    // The root turns 40 degrees and takes 0.3 m of trunk with it: a chord of 0.2 m at the tip.
    assert.ok(Math.abs(moved(lift, rest, count - SIDES, count) - 0.6 * AutoMovieGeometryMath.sin(Math.PI / 9)) < 0.02, "lift");
    assert.ok(moved(curl, rest, count - SIDES, count) > 0.1, "curl");
    assert.ok(moved(curl, rest, 0, SIDES) < 0.02, "the root of a curled trunk stays at the head");
    const way: number = moved(half, rest, count - SIDES, count);
    assert.ok(way > 0 && way < moved(curl, rest, count - SIDES, count), "half of an action");
    // It goes with the head without a word.
    assert.ok(moved(read({ head: { flexion: 20 } }), rest, 0, count) > 0.02, "head");
    instance.dispose();
  });

  test("a wing of two branches on the back moves one of them alone", (): void => {
    const root: IAutoMovieVector3 = { x: -0.2, y: 1.25, z: 0 };
    const [fore, hind]: IAutoMovieVector3[] = [{ x: 0, y: 0, z: 0.05 }, { x: 0, y: 0, z: -0.05 }];
    const span: number = 6;
    const wing: IHumanSkinChain = {
      name: "wing",
      links: [
        { bone: "wingRoot", parent: "chest", rest: under("chest", root), constraint: FIXED },
        { bone: "wingFore", parent: "wingRoot", rest: onward(fore!), constraint: HINGE },
        { bone: "wingHind", parent: "wingRoot", rest: onward(hind!), constraint: HINGE },
      ],
      ends: { wingFore: AutoMovieGeometryVector3.add(root, AutoMovieGeometryVector3.scale(fore!, span)), wingHind: AutoMovieGeometryVector3.add(root, AutoMovieGeometryVector3.scale(hind!, span)) },
      motions: [
        { channel: "wingForeBeat", joint: "wingFore", flexion: 50, abduction: 0, twist: 0 },
        { channel: "wingHindBeat", joint: "wingHind", flexion: 50, abduction: 0, twist: 0 },
      ],
      thickness: 0.02,
    };
    const surface = tubes(0.01,
      [AutoMovieGeometryVector3.add(root, fore!), AutoMovieGeometryVector3.scale(fore!, span - 1)], [AutoMovieGeometryVector3.add(root, hind!), AutoMovieGeometryVector3.scale(hind!, span - 1)]);
    const skin: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(createHumanTubeConstruction(1, {
      contact: false,
      chains: [wing],
      pieces: [{ name: "wing", joint: "chest", material: "human.skin", chain: "wing", ...surface }],
    }));
    const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
    const rest: Float64Array = Float64Array.from(instance.partPositions("wing"));
    const middle: number = rest.length / 6;
    for (const [channel, own, other] of [["wingForeBeat", 0, middle], ["wingHindBeat", middle, 0]] as const) {
      assert.ok(instance.applyPose({ root: null, values: stateHumanValues({ [channel]: 1 }) }).success);
      const posed: Float64Array = instance.partPositions("wing");
      assert.ok(moved(posed, rest, own, own + middle) > 0.1, channel);
      assert.ok(moved(posed, rest, other, other + middle) < 1e-4, `${channel} moves the other wing`);
    }
    instance.dispose();
  });

  test("what hangs from the jaw slides with it, on a link or without one", (): void => {
    const root: IAutoMovieVector3 = { x: 0.1, y: 1.46, z: 0 };
    const down: IAutoMovieVector3 = { x: 0, y: -0.06, z: 0 };
    const surface = tubes(0.01, [root, down]);
    const skin: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(createHumanTubeConstruction(1, {
      contact: false,
      chains: [{
        name: "beard", motions: [bend("beardSway", "beardRoot", 20)], thickness: 0.02,
        links: [{ bone: "beardRoot", parent: "jaw", rest: under("jaw", root), constraint: HINGE }],
        ends: { beardRoot: AutoMovieGeometryVector3.add(root, down) },
      }],
      pieces: [
        { name: "beard", joint: "jaw", material: "human.skin", chain: "beard", ...surface },
        { name: "stiff", joint: "jaw", material: "human.skin", ...surface },
      ],
    }));
    const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
    const count: number = surface.positions.length / 3;
    const poses: Parameters<typeof stateHumanValues>[0][] =
      [{ jawForward: 1 }, { jawLeft: 1 }, { jawOpen: 0.6, jawRight: 0.4 }];
    for (const values of poses) {
      assert.ok(instance.applyPose({ root: null, values: stateHumanValues(values) }).success);
      const bent: Float64Array = instance.partPositions("beard");
      const stiff: Float64Array = instance.partPositions("stiff");
      assert.ok(moved(bent, stiff, 0, count) < 1e-4, JSON.stringify(values));
      assert.ok(moved(stiff, surface.positions, 0, count) > 1e-3, JSON.stringify(values));
    }
    instance.dispose();
  });

  test("a piece whose chain is not stated is drawn rigid and told", (): void => {
    const skin: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(createHumanTubeConstruction(1, {
      contact: false,
      pieces: [{
        name: "crest", joint: "head", material: "human.skin", chain: "none",
        ...tubes(0.01, [{ x: 0, y: 1.7, z: 0 }, { x: 0, y: 0.05, z: 0 }]),
      }],
    }));
    assert.deepEqual(skin.mouthMeshes[0]!.mesh.skin!.joints, ["head"]);
    assert.ok(skin.constructionDiagnostics.some(({ node }) => node === "crest"));
  });

  test("a chain that hangs from nothing is left out and told, and its piece is rigid", (): void => {
    const skin: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(createHumanTubeConstruction(1, {
      contact: false,
      chains: [{
        name: "fin", motions: [], thickness: 0.02,
        links: [{ bone: "finRoot", parent: "keel", rest: onward({ x: 0, y: 0, z: 0 }), constraint: FIXED }],
      }],
      pieces: [{
        name: "fin", joint: "chest", material: "human.skin", chain: "fin",
        ...tubes(0.01, [{ x: -0.2, y: 1.25, z: 0 }, { x: -0.1, y: 0, z: 0 }]),
      }],
    }));
    assert.deepEqual(skin.mouthMeshes[0]!.mesh.skin!.joints, ["chest"]);
    assert.ok(skin.constructionDiagnostics.some(({ detail }) => detail.includes("keel")));
    assert.ok(!skin.model.rig!.rig.links.some(({ id }) => id === "finRoot"));
  });

  test("a piece on a link that is not there is left out and told, a globe as any other", (): void => {
    const patch = { positions: [0.1, 1.6, 0, 0.1, 1.61, 0, 0.1, 1.6, 0.01], indices: [0, 1, 2] };
    const skin: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(createHumanTubeConstruction(1, {
      contact: false,
      // Data from outside may name an eye that the skin does not have.
      eyePieces: [{ name: "globe", joint: "thirdEye" as "leftEye", ...patch }],
      pieces: [
        { name: "keel", joint: "keel", material: "human.skin", ...patch },
        { name: "crest", joint: "head", material: "human.skin", ...patch },
      ],
    }));
    assert.deepEqual(skin.eyeMeshes, []);
    assert.deepEqual(skin.mouthMeshes.map(({ name, bone }) => [name, bone]), [["crest", "head"]]);
    for (const [name, joint] of [["globe", "thirdEye"], ["keel", "keel"]] as const)
      assert.equal(skin.constructionDiagnostics.filter(({ node, detail }) => node === name && detail.includes(joint)).length, 1);
    const validation = AutoMovieGeometryModelValidationOperations.validateModel({ model: skin.model });
    assert.ok(validation.success, JSON.stringify(validation));
  });
});
