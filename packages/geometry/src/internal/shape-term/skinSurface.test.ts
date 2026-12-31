import type {
  IAutoMovieMesh,
  IAutoMovieModelElement,
  IAutoMoviePartCage,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometrySkinning } from "../../skinning/AutoMovieGeometrySkinning";
import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { createMeshWindingQuery } from "../mesh-winding/createMeshWindingQuery";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { prepareAxisAngle } from "../rotation/quaternion";
import { assembleTestModel } from "../test/model/assembleTestModel";
import { prepareCage } from "./prepareCage";

const radius = 0.05;
const step = 0.25;
const sides = 32;
const along = (i: number) => ({ x: 0, y: 0, z: step * i });
const turn = prepareAxisAngle({ x: 0, y: 0, z: 1 });

function sleeve(names: string[]): IAutoMovieMesh {
  const section = { across: radius, along: radius };
  const bars: IAutoMovieModelElement[] = names.map((id, i) => ({
    id, shape: { type: "strut", radius: 0.005,
      from: { part: null, offset: along(i) }, to: { part: null, offset: along(i + 1) } },
  }));
  const record = assembleTestModel({
    id: "sample", family: "animal", name: "sample", stands: false, dimensions: {},
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    parts: [...bars, { id: "coat", shape: { type: "skin", tubes: [{
      type: "chain", sides, bars: names.map((part) => ({ part, ...section })),
      joints: names.slice(1).map(() => ({ ...section, reach: step / 4, steps: 2 })),
    }] } }],
    connections: [], sites: [], joints: [], materials: [], images: [], fragments: [], lines: [],
    physics: { mass: 1, material: "wood" },
  });
  const part = record.scene.parts.find(({ id }) => id === "coat");
  assert.ok(part?.geometry.type === "mesh");
  return part.geometry.mesh;
}

function cage(names: string[]): IAutoMovieMesh {
  const vertices: Record<string, readonly [number, number, number]> = {};
  const faces: Record<string, string[]> = {};
  const sharp: Record<string, [string, string]> = {};
  const ring = (i: number) => Array.from({ length: sides }, (_, k) => {
    const angle = 2 * Math.PI * k / sides;
    const id = i + "/" + k;
    vertices[id] = [radius * Math.cos(angle), radius * Math.sin(angle), i * step];
    sharp[id] = [id, i + "/" + (k + 1) % sides];
    return id;
  });
  let row = ring(0);
  faces.base = [...row].reverse();
  for (const [i, name] of names.entries()) {
    const next = ring(i + 1);
    for (const [j, id] of row.entries()) {
      const k = (j + 1) % sides;
      faces[name + "/" + j] = [id, row[k]!, next[k]!, next[j]!];
      sharp["side/" + id] = [id, next[j]!];
    }
    row = next;
  }
  faces.tip = row;
  const input: IAutoMoviePartCage = { vertices, faces, sharp, deviation: 0.00025 };
  const issues = new ModelIssues();
  const mesh = prepareCage()(input, issues, ["cages", "coat"]);
  assert.ok(mesh?.indices && mesh.faceRanges, JSON.stringify(issues.errors));
  assert.ok(names.every((name) => mesh.faceRanges!.some(({ face }) => face === name + "/0")));
  for (const face of ["base", "tip"]) {
    const corners: (number | null)[] = mesh.faceRanges.filter((range) => range.face === face).map((range) => range.corner);
    assert.deepEqual(corners, Array.from({ length: sides }, (_, i) => i));
  }
  const topology = inspectMeshTopology(mesh);
  assert.ok(topology.watertight && topology.volume > 0 && topology.degenerate === 0);
  assert.ok(topology.triangles <= sides * (4 + 8 * names.length));
  return mesh;
}

function pose(names: string[], degrees: number): IAutoMovieResolvedBone[] {
  return names.map((bone, i) => ({
    bone, parent: names[i - 1] ?? null, worldPosition: along(i),
    localRotation: turn(i ? degrees : 0), worldRotation: turn(i * degrees),
  }));
}

test("measures the radius left by a twist", () => {
  for (const names of [["arm", "forearm"], ["base", "middle", "tip", "end"]]) {
    const joints = names.length - 1;
    const coat = sleeve(names);
    assert.deepEqual(coat.skin?.joints, names);
    const target = cage(names);
    const winding = createMeshWindingQuery(target, true);
    const links = names.map((id, i) => ({ id, from: along(i), to: along(i + 1) }));
    const external = { id: "external", from: { ...along(0), x: 0.06 }, to: { ...along(1), x: 0.06 } };
    const outside = [...links, external].filter(({ from, to }) => [from, to].every(({ x, y, z }) => {
      const result = winding([x, y, z]);
      return !result.inside && !result.surface;
    }));
    assert.deepEqual(outside.map(({ id }) => id), ["external"]);

    // Measure the same joint rings on the chain and on the named cage.
    for (const mesh of [coat, target]) {
      const rings = names.slice(1).map(() => [] as number[]);
      for (let i = 0; i < mesh.positions.length; i += 3) {
        const z = mesh.positions[i + 2]!;
        if (Math.abs(Math.hypot(mesh.positions[i]!, mesh.positions[i + 1]!) - radius) < 1e-12)
          rings[z / step - 1]?.push(i / 3);
      }
      for (const [j, ring] of rings.entries()) {
        assert.ok(ring.length >= sides);
        if (mesh.skin) for (const v of ring) {
          const { influences = 4, weights, boneIndices }: NonNullable<IAutoMovieMesh["skin"]> = mesh.skin;
          const first: number = v * influences;
          assert.deepEqual(Array.from(boneIndices.slice(first, first + 2)), [j, j + 1]);
          assert.deepEqual(Array.from(weights.slice(first, first + 2)), [0.5, 0.5]);
        }
      }
      const rest = pose(names, 0);
      const held = new Map<number, Map<number, number>>();
      for (let i = 0; i < mesh.positions.length; i += 3) {
        const j = mesh.positions[i + 2]! / step;
        if (Number.isInteger(j) && j > 0 && j <= joints)
          held.set(i / 3, new Map([[j - 1, 0.5], [j, 0.5]]));
      }
      let solves = 0;
      const keys = held.keys.bind(held);
      held.keys = () => { ++solves; return keys(); };
      const prepare = () => {
        const heat = AutoMovieGeometrySkinning.weighBones({ positions: mesh.positions, indices: mesh.indices! },
          links.map(({ from, to }) => [[from, to]]), held);
        assert.deepEqual(heat.blind, []);
        const weights: number[] = [];
        const boneIndices: number[] = [];
        for (let v = 0; v < mesh.positions.length / 3; ++v)
          for (const [i, column] of heat.weights.entries()) {
            weights.push(column[v]!);
            boneIndices.push(i);
          }
        const bound = { ...mesh, skin: { method: "linear" as const, influences: names.length,
          joints: names, weights, boneIndices } };
        return AutoMovieGeometrySkinning.prepareSkinMesh(bound, rest);
      };
      for (const n of [4, 8]) {
        solves = 0;
        const draw = prepare();
        const frames = Array.from({ length: n }, (_, i) => pose(names, i % 2 ? 90 / joints : 0));
        const hot = frames.map((frame) => draw(frame));
        assert.equal(solves, 1);
        solves = 0;
        for (const [i, frame] of frames.entries()) {
          const positions = hot[i]!;
          assert.deepEqual(positions, prepare()(frame));
          const expected = i % 2 ? radius * Math.cos(Math.PI / (4 * joints)) : radius;
          for (const ring of rings) for (const v of ring) {
            const measured = Math.hypot(positions[3 * v]!, positions[3 * v + 1]!);
            assert.ok(Math.abs(measured - expected) < 1e-12);
            assert.equal(measured < 0.045, i % 2 === 1 && joints === 1);
          }
        }
        assert.equal(solves, n);
      }
    }
  }
});
