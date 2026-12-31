import {
  AutoMovieGeometryLoftAssembly,
  AutoMovieGeometryMath,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_SKIN_ACCURACY } from "../skin-rig/HUMAN_SKIN_ACCURACY";
import { admitHumanSkinRows } from "../skin-rig/admitHumanSkinRows";
import { quantizeSkinWeightsU16 } from "../skin-rig/archive/quantizeSkinWeightsU16";
import { holdHumanSkinRows } from "../skin-rig/holdHumanSkinRows";
import { humanSurfaceOwners } from "../skin-rig/humanSurfaceOwners";
import { pairHumanSides } from "../skin-rig/pairHumanSides";
import { trimHumanSkin } from "../skin-rig/trimHumanSkin";
import type { IHumanSkinPivot } from "./IHumanSkinPivot";
import { bindHumanBodySkin } from "./bindHumanBodySkin";

const plane: AutoMovieGeometryLoftAssembly.IPlane = { point: [0, 0, 0], normal: [1, 0, 0] };
const still = { x: 0, y: 0, z: 0, w: 1 };
const rest = { translation: { x: 0, y: 0, z: 0 }, rotation: still, scale: { x: 1, y: 1, z: 1 } };

type Region = "shoulder" | "hand" | "foot";

/** Short round patches in the loft frame, millimetres left, up and forward. */
function patches(region: Region, shift: number): AutoMovieGeometryLoftAssembly.INode {
  const children: AutoMovieGeometryLoftAssembly.INode[] = [];
  function patch(name: string, x: number, radius: number, front: number): void {
    const { sin, cos } = AutoMovieGeometryMath;
    const z: number = front + shift;
    const places: number[] = Array.from({ length: 7 }, (_, i) => (i + 1) / 8);
    const sketch: AutoMovieGeometryLoftAssembly.ISketch = {
      detail: 1.5, places, start: [x, -radius, z], end: [x, radius, z],
      rows: places.map((t) => Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
        const r: number = radius * sin(Math.PI * t);
        return [x + r * cos(Math.PI * j / 8), -radius * cos(Math.PI * t), z + r * sin(Math.PI * j / 8)];
      })),
    };
    children.push({ type: "part", name, sketch });
    if (x > 0) children.push({
      type: "part", name: name + ".right", sketch, places: [AutoMovieGeometryLoftAssembly.reflection(plane)],
    });
  }
  if (region === "shoulder") {
    patch("trunk", 0, 18, 0);
    patch("arm", 23, 10, 0);
  } else {
    const digit: string = region === "hand" ? "pinky" : "littletoe";
    patch(digit, 35, 10, 0);
    patch(digit + "Nail", 35, 5, 12);
  }
  return { type: "union", radius: 1, children };
}

function skeleton(region: Region) {
  const point = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
  const links = [
    { bone: "hips", parent: null, at: point(0, -0.5, 0) },
    { bone: "chest", parent: "hips", at: point(0, -0.012, 0) },
  ];
  const ends = new Map<string, IAutoMovieVector3[]>();
  const pivots: IHumanSkinPivot[] = [];
  for (const side of ["left", "right"] as const) {
    const sign: number = side === "left" ? -1 : 1;
    const z: number = sign * 0.035;
    if (region === "shoulder") {
      const bone: string = side + "UpperArm";
      links.push({ bone, parent: "chest", at: point(0, 0.006, sign * 0.023) });
      ends.set(bone, [point(0, -0.04, sign * 0.023)]);
    } else {
      const parent: string = side + (region === "hand" ? "Hand" : "Foot");
      const bone: string = side + (region === "hand" ? "LittleProximal" : "Toes");
      links.push({ bone: parent, parent: "chest", at: point(-0.04, 0, z) });
      links.push({ bone, parent, at: point(0, 0, z) });
      if (region === "hand") ends.set(bone, [point(0.02, 0, z)]);
      else for (const toe of [4, 5]) {
        const lateral: number = toe === 4 ? 0.013 * sign : z;
        pivots.push({ bone: side + "Toe" + toe + "Proximal", parent, carrier: bone,
          path: [point(0, 0, lateral), point(0.02, 0, lateral)] });
      }
    }
  }
  return {
    palette: links.map(({ bone }) => bone),
    bones: links.map(({ bone, parent }) => ({ bone, parent, rest, constraint: null })),
    restBones: links.map(({ bone, at }) => ({ bone, localRotation: still, worldRotation: still, worldPosition: at })),
    jointPositions: new Map(links.map(({ bone, at }) => [bone, [at.x, at.y, at.z] as AutoMovieVector3Tuple])),
    ends, pivots, jointAxes: {}, restFrames: {}, helpers: [], given: new Map<string, string>(),
  };
}

for (const region of ["shoulder", "hand", "foot"] as const) {
  test(`binds the transferred ${region} to its own side and follows the target surface on edit and undo`, () => {
    const rig = skeleton(region);
    const { net, mesh } = AutoMovieGeometryLoftAssembly.prepareNet(patches(region, 0), plane);
    assert.ok(net.crossings.length > 0);
    const indices = mesh.indices.slice();
    const owners = humanSurfaceOwners(net.parts);
    function bind(shift: number) {
      const target = AutoMovieGeometryLoftAssembly.carry(net, patches(region, shift), plane);
      assert.equal(target.incompatible, null);
      assert.deepEqual(target.lost, []);
      assert.deepEqual(target.added, []);
      assert.equal(target.pressed.count, 0);
      assert.equal(target.turned.count, 0);
      assert.ok(target.residual.distance <= 1000 * HUMAN_SKIN_ACCURACY);
      assert.deepEqual(net.indices, indices);
      const positions = new Float64Array(target.positions.length);
      const coordinates = new Float64Array(positions.length);
      for (let v = 0; v < net.owners.length; ++v) {
        positions[3 * v] = target.positions[3 * v + 2]! / 1000;
        positions[3 * v + 1] = target.positions[3 * v + 1]! / 1000;
        positions[3 * v + 2] = -target.positions[3 * v]! / 1000;
        coordinates[3 * v] = net.owners[v]!;
        coordinates[3 * v + 1] = target.charts[2 * v]!;
        coordinates[3 * v + 2] = 2 * Math.PI * target.charts[2 * v + 1]!;
      }
      const skin = trimHumanSkin({ positions, coordinates, indices, owners });
      const locks = holdHumanSkinRows({ ...skin, head: -1 });
      const partners = pairHumanSides(skin.positions, skin.indices);
      const stages: string[] = [];
      const result = bindHumanBodySkin({ ...skin, ...rig, ...locks, partners }, {
        lap() {}, onSubStage(entry) { stages.push(entry.subStage); },
      });
      assert.deepEqual(stages, ["authored"]);
      assert.deepEqual(result.borrowed, []);
      const { boneIndices, pivots } = result;
      admitHumanSkinRows({ ...skin, weights: result.weights, boneIndices, joints: rig.palette.length });
      const weights: Float32Array = quantizeSkinWeightsU16(result.weights, 8);
      // Equal rotations make a dual-quaternion blend of translations linear.
      // Moving one carrier isolates every row that follows that carrier.
      const carrier: string = region === "shoulder" ? "leftUpperArm"
        : region === "hand" ? "leftLittleProximal" : "leftToes";
      const pose = AutoMovieGeometrySkinning.prepareSkinMeshInto({
        positions: skin.positions, indices: skin.indices, normals: null, uvs: null,
        skin: { method: "dual-quaternion", joints: rig.palette, influences: 8, weights, boneIndices },
      }, rig.restBones);
      const moved = new Float64Array(skin.positions.length);
      pose(rig.restBones.map((link) => link.bone === carrier
        ? { ...link, worldPosition: { ...link.worldPosition, x: link.worldPosition.x + 0.01 } }
        : link), moved);
      const observed = new Set<string>();
      for (let v = 0; v < partners.length; ++v) {
        const owner: string = owners[skin.coordinates[3 * v]!]!;
        const side: string = skin.positions[3 * v + 2]! < 0 ? "left" : "right";
        const nail: boolean = owner.endsWith(".nail");
        let total: number = 0;
        let moving: number = 0;
        for (let k = 8 * v; k < 8 * v + 8; ++k) {
          const weight: number = weights[k]!;
          if (weight === 0) continue;
          const bone: string = rig.palette[boneIndices[k]!]!;
          total += weight;
          if (bone.startsWith("left") || bone.startsWith("right")) assert.ok(bone.startsWith(side), bone);
          if (bone.endsWith("UpperArm") || bone.endsWith("LittleProximal") || bone.endsWith("Toes"))
            moving += weight;
          if (bone.endsWith("Toes"))
            assert.equal(rig.pivots[pivots[k]!]!.bone, side + "Toe5Proximal");
          else assert.equal(pivots[k], -1);
        }
        assert.ok(Math.abs(total - 1) < 1e-6);
        if (nail) assert.equal(moving, 1);
        const dx: number = moved[3 * v]! - skin.positions[3 * v]!;
        assert.ok(Math.abs(dx - (side === "left" ? 0.01 * moving / total : 0)) < 1e-12);
        if (nail || (region === "shoulder" && moving > 0 && moving < 1)) observed.add(side);
      }
      assert.deepEqual(observed, new Set(["left", "right"]));
      return { ...result, weights };
    }
    const original = bind(0);
    assert.notDeepEqual(bind(1).weights, original.weights);
    assert.deepEqual(bind(0), original);
  });
}
