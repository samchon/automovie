import assert from "node:assert/strict";

import { nclose } from "@automovie/config";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSkinInstance,
} from "@automovie/interface";
import { test } from "vitest";

import type { IPrepareHumanSkinOptions } from "../skin-rig/IPrepareHumanSkinOptions";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "../test/skin-rig/createHumanSkinTubeMesh";
import type { IHumanAnatomicalBuild } from "./IHumanAnatomicalBuild";
import type { IHumanAnatomicalDatum } from "./IHumanAnatomicalDatum";
import type { IHumanAnatomicalPoint } from "./IHumanAnatomicalPoint";
import type { IHumanAnatomicalRequest } from "./IHumanAnatomicalRequest";
import type { IHumanAnatomicalRow } from "./IHumanAnatomicalRow";
import type { IHumanAnatomicalSkin } from "./IHumanAnatomicalSkin";
import type { IHumanAnatomicalSource } from "./IHumanAnatomicalSource";
import { prepareHumanAnatomicalSkin } from "./prepareHumanAnatomicalSkin";
import { prepareHumanAnatomicalSources } from "./prepareHumanAnatomicalSources";

/** Frame transforms on metre-sized fixtures accumulate below 1e-12 mm. */
function checkPoint(actual: AutoMovieVector3Tuple, expected: AutoMovieVector3Tuple): void {
  for (let i: number = 0; i < 3; ++i)
    assert.ok(nclose(actual[i]!, expected[i]!, 1e-12));
}

const symmetry: ReadonlyMap<string, "right"> = new Map<string, "right">([["index.proximal", "right"]]);

/** One attached arm, its opposite index and an independently placed dental edge. */
function declarations(): IHumanAnatomicalDatum[] {
  return [
    {
      label: "wall",
      segment: "humerus",
      parent: null,
      slot: 0,
      side: "right",
      mirror: false,
      joint: "rightUpperArm",
      domain: { type: "loft", station: [0, 60], phase: [0, 2 * Math.PI], orientation: 1 },
    },
    {
      label: "wall",
      segment: "index.proximal",
      parent: null,
      slot: 1,
      side: "left",
      mirror: true,
      joint: "leftIndexProximal",
      domain: { type: "loft", station: [0, 80], phase: [0.2, -0.5], orientation: -1 },
    },
    {
      label: "edge",
      segment: "head",
      parent: null,
      slot: 2,
      side: "midline",
      mirror: false,
      joint: "jaw",
      domain: { type: "landmark", local: [80, -50, 0] },
    },
  ];
}

test("clinical occurrences keep their axes, ancestry and own rest generation without a mesh", (): void => {
  const frames: Map<string, IAutoMovieHumanSegmentFrame> = createHumanSkinTubeFrames();
  const input: IHumanAnatomicalDatum[] = declarations();
  const admitted: ReturnType<typeof prepareHumanAnatomicalSources> = prepareHumanAnatomicalSources(input, frames, symmetry);
  assert.ok(admitted.success);
  const index: IHumanAnatomicalSource = admitted.value[1]!;
  checkPoint(index.figure([0, 0, 0]), [185, 925, -440]);
  checkPoint(index.figure([1, 2, 3]), [186, 927, -437]);
  const local: AutoMovieVector3Tuple = [12, 25, -30];
  const shoulder: IHumanAnatomicalSource = admitted.value[0]!;
  const restored: AutoMovieVector3Tuple = shoulder.local(shoulder.figure(local));
  checkPoint(restored, local);
  frames.get("index.proximal")!.origin[2] += 15;
  const other: ReturnType<typeof prepareHumanAnatomicalSources> = prepareHumanAnatomicalSources(input, frames, symmetry);
  assert.ok(other.success);
  assert.notEqual(index, other.value[1]);
  checkPoint(other.value[1]!.figure([0, 0, 0]), [185, 925, -455]);
  checkPoint(index.figure([0, 0, 0]), [185, 925, -440]);
  assert.ok(Object.isFrozen(index.domain));
  const duplicate: ReturnType<typeof prepareHumanAnatomicalSources> = prepareHumanAnatomicalSources([input[0]!, input[0]!], frames);
  assert.equal(duplicate.success, false);
  const missing: ReturnType<typeof prepareHumanAnatomicalSources> = prepareHumanAnatomicalSources([{ ...input[0]!, parent: 0 }], frames);
  assert.equal(missing.success, false);
  assert.equal(prepareHumanAnatomicalSources(input, frames).success, false);
  const wrong: IHumanAnatomicalDatum = { ...input[1]!, side: "right" as const };
  assert.equal(prepareHumanAnatomicalSources([wrong], frames, symmetry).success, false);
  frames.delete("head");
  const absent: ReturnType<typeof prepareHumanAnatomicalSources> = prepareHumanAnatomicalSources(input, frames, symmetry);
  assert.equal(absent.success, false);
  assert.equal(absent.errors[0]!.path, "sources[2]");
});

test("remaps joined shoulder, mirrored finger and independent jaw edge into the posed skin", (): void => {
  const frames: Map<string, IAutoMovieHumanSegmentFrame> = createHumanSkinTubeFrames();
  const input: IHumanAnatomicalDatum[] = declarations();
  // Two declarations of the same wall share a mesh owner after assembly.
  input.push({ ...input[0]!, slot: 3 });
  const definition: ReturnType<typeof prepareHumanAnatomicalSources> = prepareHumanAnatomicalSources(input, frames, symmetry);
  assert.ok(definition.success);
  const sources: readonly IHumanAnatomicalSource[] = definition.value;
  const mesh: ReturnType<typeof createHumanSkinTubeMesh> = createHumanSkinTubeMesh();
  // Prepend an unreferenced raw row so every real vertex is compacted.
  mesh.positions.unshift(0, 0, 0);
  mesh.coordinates.unshift(mesh.owners.indexOf("root.arm"), 0, 0);
  mesh.indices = mesh.indices.map((index: number): number => index + 1);
  const shoulder: number = mesh.owners.indexOf("root.arm");
  const finger: number = mesh.owners.indexOf("finger.index.mirror");
  const generation: symbol = Symbol();
  const positions: number[] = [0.08, 1.5, 0, 0.09, 1.5, 0, 0.08, 1.51, 0];
  const options: IPrepareHumanSkinOptions = {
    ...createHumanSkinTubeFace(),
    contact: false,
    mouthPieces: [{
      name: "mouth.teeth.lower",
      indices: [0, 1, 2],
      positions,
    }],
  };
  const piece: NonNullable<IPrepareHumanSkinOptions["mouthPieces"]>[number] = options.mouthPieces![0]!;
  const neighbor: number = last(shoulder) - 1;
  assert.equal(mesh.coordinates[3 * neighbor], shoulder);
  const points: Map<number, IHumanAnatomicalPoint> = new Map([0, last(shoulder), neighbor, last(finger)].map((raw: number): readonly [number, IHumanAnatomicalPoint] => {
    const start: number = 3 * raw;
    const owner: number = mesh.coordinates[start]!;
    return [raw, {
      owner,
      source: sources[raw === neighbor ? 3 : owner === finger ? 1 : 0]!,
      chart: [mesh.coordinates[start + 1]!, mesh.coordinates[start + 2]!] as const,
      position: [mesh.positions[start]!, mesh.positions[start + 1]!, mesh.positions[start + 2]!] as const,
    }] as const;
  }));
  const build: IHumanAnatomicalBuild = {
    mesh, generation, sources, points,
    mouth: new Map([[sources[2]!, { owner: 0, piece, raw: 0 }]]),
  };
  function last(owner: number): number {
    for (let i: number = mesh.coordinates.length - 3; i >= 0; i -= 3)
      if (mesh.coordinates[i] === owner) return i / 3;
    throw new Error("Missing synthetic owner");
  }
  const ordinals: number[] = [last(shoulder), last(finger), 0, neighbor];
  const requests: IHumanAnatomicalRequest[] = sources.map(
    (source: IHumanAnatomicalSource, index: number): IHumanAnatomicalRequest => ({
      source, generation, consumer: "pose",
      raw: ordinals[index]!,
    }),
  );
  const foreign: ReturnType<typeof prepareHumanAnatomicalSources> = prepareHumanAnatomicalSources(declarations(), frames, symmetry);
  assert.ok(foreign.success);
  for (const request of [
    { ...requests[0]!, source: foreign.value[0]! },
    { ...requests[0]!, generation: Symbol() },
    { ...requests[0]!, raw: neighbor },
    { ...requests[0]!, raw: last(finger) },
    { ...requests[0]!, raw: mesh.positions.length },
    { ...requests[2]!, raw: 1 },
  ])
    assert.equal(prepareHumanAnatomicalSkin(build, frames, options, [request]).success, false);

  const replaced: IPrepareHumanSkinOptions = { ...options, mouthPieces: [{ ...piece }] };
  assert.equal(prepareHumanAnatomicalSkin(build, frames, replaced, requests).success, false);
  positions[0] = 0.081;
  assert.equal(prepareHumanAnatomicalSkin(build, frames, options, requests).success, false);
  positions[0] = 0.08;
  const site: number = requests[1]!.raw;
  const initial: IHumanAnatomicalPoint = points.get(site)!;
  for (const changed of [{ source: sources[0]! }, { owner: shoulder }]) {
    points.set(site, { ...initial, ...changed });
    const invalid: ReturnType<typeof prepareHumanAnatomicalSkin> = prepareHumanAnatomicalSkin(build, frames, options, requests);
    assert.equal(invalid.success, false);
    assert.equal(invalid.errors[0]!.reason, "Missing chart owner.");
  }
  points.set(site, { ...initial, position: [0, 0, 0] });
  assert.equal(prepareHumanAnatomicalSkin(build, frames, options, requests).success, false);
  points.set(site, initial);
  const reversed: IHumanAnatomicalDatum[] = declarations();
  const fingerWall: IHumanAnatomicalDatum = reversed[1]!;
  assert.equal(fingerWall.domain.type, "loft");
  reversed[1] = { ...fingerWall, domain: { ...fingerWall.domain, orientation: 1 } };
  const reverse: ReturnType<typeof prepareHumanAnatomicalSources> = prepareHumanAnatomicalSources(reversed, frames, symmetry);
  assert.ok(reverse.success);
  const alternate: IHumanAnatomicalBuild = {
    ...build, sources: reverse.value,
    points: new Map([[site, { ...initial, source: reverse.value[1]! }]]),
  };
  const beyond: ReturnType<typeof prepareHumanAnatomicalSkin> = prepareHumanAnatomicalSkin(alternate, frames, options, [
    { ...requests[1]!, source: reverse.value[1]! },
  ]);
  assert.equal(beyond.success, false);
  assert.equal(beyond.errors[0]!.path, "requests[0]");
  assert.equal(beyond.errors[0]!.reason, "Point outside its chart.");

  const changed: Map<string, IAutoMovieHumanSegmentFrame> = createHumanSkinTubeFrames();
  changed.get("humerus")!.origin[1] += 1;
  assert.equal(prepareHumanAnatomicalSkin(build, changed, options, requests).success, false);
  const removed: ReturnType<typeof prepareHumanAnatomicalSkin> = prepareHumanAnatomicalSkin(
    build, frames, options, [{ ...requests[0]!, raw: 0 }],
  );
  assert.equal(removed.success, false);
  assert.equal(removed.errors[0]!.path, "requests[0]");
  const result: ReturnType<typeof prepareHumanAnatomicalSkin> = prepareHumanAnatomicalSkin(build, frames, options, requests);
  assert.ok(result.success);
  const reader: IHumanAnatomicalSkin = result.value;
  const instance: IAutoMovieHumanSkinInstance = reader.skin.instantiate();
  const independent: IAutoMovieHumanSkinInstance = reader.skin.instantiate();
  try {
    const rest: AutoMovieVector3Tuple[] = [];
    for (let i: number = 0; i < requests.length; ++i) {
      const sample: ReturnType<IHumanAnatomicalSkin["position"]> = reader.position(instance, i);
      assert.ok(sample.success);
      rest.push(sample.value);
      const row: IHumanAnatomicalRow = reader.rows[i]!;
      if (row.part === null) {
        assert.equal(row.vertex, row.raw - 1);
        assert.equal(row.chart![0], mesh.coordinates[3 * row.raw + 1]);
        assert.equal(row.chart![1], mesh.coordinates[3 * row.raw + 2]);
        assert.equal(reader.skin.coordinates[3 * row.vertex + 1], 1);
        // The prepared archive stores positions as binary32. Require the
        // exact rounded source vertex, then compare its neutral pose exactly.
        for (let k: number = 0; k < 3; ++k) {
          const expected: number = Math.fround(mesh.positions[3 * row.raw + k]!);
          assert.equal(reader.skin.bodyMesh.positions[3 * row.vertex + k], expected);
          assert.equal(sample.value[k], expected);
        }
      }
    }
    const jaw: IHumanAnatomicalSource = sources[2]!;
    assert.equal(jaw.domain.type, "landmark");
    const edge: AutoMovieVector3Tuple = jaw.figure([...jaw.domain.local]);
    for (let k: number = 0; k < 3; ++k)
      assert.equal(Math.fround(edge[k]! / 1000), rest[2]![k]);
    assert.ok(instance.patch({
      joints: [
        { bone: "rightUpperArm", flexion: 60, abduction: 30, twist: 0 },
        { bone: "leftIndexProximal", flexion: 70, abduction: 0, twist: 0 },
      ],
      expressionWeights: { jawOpen: 1 },
    }).success);
    // The arm adopts the shoulder's last ring with distinct chart coordinates.
    const shoulderRow: number = reader.rows[0]!.vertex;
    const armOwner: number = mesh.owners.indexOf("arm");
    const armRow: number = reader.skin.coordinates.findIndex(
      (value: number, i: number): boolean =>
        i % 3 === 0 && value === armOwner &&
        reader.skin.coordinates[i + 1] === 0 &&
        reader.skin.coordinates[i + 2] === reader.rows[0]!.chart![1],
    ) / 3;
    assert.ok(armRow >= 0 && armRow !== shoulderRow);
    const posed: Float64Array = instance.positions();
    assert.deepEqual(
      posed.subarray(3 * shoulderRow, 3 * shoulderRow + 3),
      posed.subarray(3 * armRow, 3 * armRow + 3),
    );
    for (let i: number = 0; i < requests.length; ++i) {
      const moved: ReturnType<IHumanAnatomicalSkin["position"]> = reader.position(instance, i);
      const fixed: ReturnType<IHumanAnatomicalSkin["position"]> = reader.position(independent, i);
      assert.ok(moved.success && fixed.success);
      assert.deepEqual(fixed.value, rest[i]);
      assert.notDeepEqual(moved.value, rest[i]);
    }
  } finally {
    instance.dispose();
    independent.dispose();
  }
  assert.equal(reader.position(instance, 0).success, false);
});
