import assert from "node:assert/strict";
import { test } from "vitest";

import { nclose } from "@automovie/config";
import { AutoMovieGeometryConstruction } from "@automovie/geometry";
import type {
  IAutoMovieConstructionRealization as Realization,
  IAutoMovieConstructionSource,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanCaptureSkinFallback } from "../../executable/capture/IHumanCaptureSkinFallback";
import { loadHumanCaptureSkin } from "../../executable/capture/loadHumanCaptureSkin";
import type { IHumanContactSource } from "../self-contact/IHumanContactSource";
import { createSyntheticHumanConstructionParams } from "../test/skin-rig/createSyntheticHumanConstructionParams";
import { AutoMovieHumanPreparedSkin as Skin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import type { IHumanContactInspection } from "../self-contact/IHumanContactInspection";
import type { IHumanContactTrace } from "../self-contact/IHumanContactTrace";
import type { IHumanSelfContact } from "../self-contact/IHumanSelfContact";
import { prepareHumanSelfContact } from "../self-contact/prepareHumanSelfContact";
import { readHumanContactWitness } from "../self-contact/readHumanContactWitness";
import { makeCylinderPart } from "../test/geometry/makeCylinderPart";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import { digestSkinArgument } from "../skin-rig/archive/digestSkinArgument";
import { prepareHumanSkinInspection } from "./prepareHumanSkinInspection";

const options: Skin.IPrepareOptions = {
  ...createHumanSkinTubeFace(), contact: false,
};

test("the directed skin corners recover the actual source declaration only in the live invocation", async (): Promise<void> => {
  const part: IAutoMovieViewPart = makeCylinderPart(
    // The outer arc meets the tube skeleton's registered flank at z = 125 mm.
    "trunk", [0, 950, 100], [0, 1040, 100], [1, 0, 0], 25, [0, 40, 90],
  );
  const root: IAutoMovieConstructionSource = { type: "source", name: part.name, source: "shell" };
  let reads: number = 0;
  const frames: ReturnType<typeof createHumanSkinTubeFrames> = createHumanSkinTubeFrames();
  const sources: IHumanContactSource[] = [];
  const skin: IAutoMovieHumanPreparedSkin = await loadHumanCaptureSkin({
    revision: "cylinder", chord: 0.001, piecesChord: 0.001,
    specimenDigest: digestSkinArgument(part),
    construction: createSyntheticHumanConstructionParams(),
  }, {
    entry: "unused",
    inspect: (source: IHumanContactSource): void => { sources.push(source); },
    fallback: (captured: Skin.IPrepareSpec, onMesh?: Realization.IProps["onMesh"]): IHumanCaptureSkinFallback => {
      const real: Realization.IRealization = AutoMovieGeometryConstruction.realize({ name: "shell", root }, {
        sources: new Map([["shell", part]]), chord: captured.chord,
        onMesh: (mesh: Realization.IMesh, read: Realization.ITriangleReader): void =>
          onMesh?.(mesh, (ordinal: number): ReturnType<Realization.ITriangleReader> => {
            ++reads;
            return read(ordinal);
          }),
      });
      return { mesh: real.mesh, frames, options };
    },
  });
  assert.equal(sources.length, 1);
  const source: IHumanContactSource = sources[0]!;
  assert.equal(source.prepared, skin);
  const query: IHumanSelfContact = prepareHumanSelfContact(skin, source);
  const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
  try {
    const result: ReturnType<IHumanSelfContact["inspect"]> = query.inspect(instance);
    assert.equal(result.kind, "placed");
    assert.equal(reads, 0);
    const face: IHumanContactTrace = result.trace(0);
    assert.equal(reads, 1);
    assert.equal(face.producer.kind, "bound");
    for (const [i, row] of face.producer.rows.entries()) {
      assert.equal(row.declaration, root);
      assert.equal(face.corners[i]!.material!.owner, "trunk");
      // A 25 mm circular cylinder has constant radial distance in XZ.
      // Direct metre conversion at binary64 with no sampled interpolation.
      assert.ok(nclose(Math.hypot(row.position[0], row.position[2] - 0.1), 0.025, 1e-12));
      assert.equal(face.corners[i]!.material!.phase, row.chart[1]);
    }
    source.release();
    assert.equal(result.trace(0).producer.kind, "unknown");
  } finally {
    instance.dispose();
    source.release();
  }
  assert.equal(reads, 1);
});

/** A tetrahedron, two seam-split neighbours and a transverse non-neighbour pair. */
function diagnosticMesh(): Realization.IMesh {
  // Put each island on the registered right flank. The fan's outer vertex
  // and the two inclined crossing faces must each have an outward match
  // for weight transfer. Dyadic coordinates keep the seams exact.
  const positions: number[] = [
    -6,0,29, -4,0,29, -6,2,29, -6,0,31,
    -1,0,31, 1,0,31, -1,2,31, 1,0,31, -1,0,31, 0,-1,31,
    6,0,31, 10,0,31, 6,4,31, 7,3,30, 7,-1,32, 12,-1,32,
  ].map((x: number, i: number): number => x / 256 + (i % 3 === 1 ? 1 : 0));
  const coordinates: number[] = [];
  for (let i: number = 0; i < positions.length / 3; ++i)
    coordinates.push(0, i, 0);
  return {
    owners: ["trunk"], positions, coordinates,
    indices: [0,2,1, 0,1,3, 1,2,3, 2,0,3, 4,5,6, 7,8,9, 10,11,12, 13,14,15],
  };
}

test("archive preserves the closed fan, welded edge, crossing, normal edit and pose identity", (): void => {
  const mesh: Realization.IMesh = diagnosticMesh();
  const frames: ReturnType<typeof createHumanSkinTubeFrames> = createHumanSkinTubeFrames();
  const key: string = Skin.identity(mesh, frames, options);
  const cold: IAutoMovieHumanPreparedSkin = Skin.prepare(mesh, frames, options);
  const bytes: Uint8Array = Skin.encode(cold, key, 64 * 1024 * 1024);
  const decoded: IAutoMovieHumanPreparedSkin = Skin.decode(bytes, key, bytes.length);
  function inspect(skin: IAutoMovieHumanPreparedSkin): IHumanContactInspection {
    const query: IHumanSelfContact = prepareHumanSelfContact(skin);
    const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
    try {
      const rest: ReturnType<IHumanSelfContact["inspect"]> = query.inspect(instance);
      assert.equal(rest.kind, "placed");
      assert.equal(rest.measurement.pairs.length, 1);
      const pair: IHumanContactInspection["measurement"]["pairs"][number] = rest.measurement.pairs[0]!;
      assert.equal(pair.crossings, 1);
      assert.deepEqual(pair.witness, { kind: "piercing", triangle: 6, other: 7 });
      assert.deepEqual(readHumanContactWitness(rest, pair).paths, ["body"]);
      for (const t of [3, 0, 2, 1]) {
        assert.deepEqual(rest.trace(t).topology, {
          openEdges: 0, invalidEdges: 0, folds: 0, collapsed: false,
        });
      }
      for (const t of [4, 5]) assert.equal(rest.trace(t).topology.openEdges, 2);
      assert.equal(rest.trace(6).topology.openEdges, 3);
      assert.equal(rest.trace(6).producer.kind, "unknown");
      const edit: number[] = skin.bodyMesh.normals!.slice();
      assert.equal(rest.trace(6, edit).normalOnly, false);
      for (let i: number = 30; i < 33; ++i) edit[i] = -edit[i]!;
      assert.equal(rest.trace(6, edit).normalOnly, true);
      assert.equal(rest.trace(7, edit).normalOnly, false);
      assert.ok(instance.patch({ root: {
        translation: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      } }).success);
      const moved: ReturnType<IHumanSelfContact["inspect"]> = query.inspect(instance);
      assert.equal(moved.kind, "placed");
      assert.notEqual(rest.model.pose, moved.model.pose);
      assert.equal(moved.trace(6, edit).normalOnly, null);
      const point: IHumanContactTrace["corners"][number] = moved.trace(6).corners[0]!;
      // The unit translation is exact up to rigid skinning roundoff in metres.
      assert.ok(nclose(point.posed[0] - point.rest[0], 1, 1e-12));
      assert.equal(rest.trace(6, edit).normalOnly, true);
      return rest;
    } finally {
      instance.dispose();
    }
  }
  const reference: IHumanContactInspection = inspect(cold);
  const replay: IHumanContactInspection = inspect(decoded);
  assert.deepEqual(reference.model, replay.model);
  // Exact representation parity is part of the prepared archive contract.
  assert.deepEqual(reference.measurement.pairs, replay.measurement.pairs);
  for (const triangle of [7, 5, 0, 6, 1, 4, 2, 3])
    assert.deepEqual(reference.trace(triangle), replay.trace(triangle));
  const replacement: Realization.IMesh = diagnosticMesh();
  replacement.indices.splice(0, 6, 0, 1, 3, 0, 2, 1);
  const different: IAutoMovieHumanSkinInstance = Skin.prepare(replacement, frames, options).instantiate();
  try {
    assert.deepEqual(prepareHumanSelfContact(cold).inspect(different), { kind: "unknown" });
  } finally {
    different.dispose();
  }
});

test("dropped rows preserve directed occurrences and reject borrowed names or wrong corners", (): void => {
  const mesh: Realization.IMesh = diagnosticMesh();
  // One orphan precedes the retained vertices, including the split seam.
  mesh.coordinates.unshift(0, -20, 0);
  mesh.positions.unshift(0, 0, 0);
  mesh.indices = mesh.indices.map((index: number): number => index + 1);
  const generation: symbol = Symbol();
  const other: symbol = Symbol();
  const source: IAutoMovieConstructionSource = { type: "source", name: "trunk", source: "chart" };
  const read: Realization.ITriangleReader = (triangle: number): ReturnType<Realization.ITriangleReader> => {
    const corner: (offset: number) => Realization.IVertex = (offset: number): Realization.IVertex => {
      const raw: number = mesh.indices[3 * triangle + offset]!;
      const at: number = 3 * raw;
      return {
        generation: triangle === 1 && offset === 0 ? other : generation,
        raw, face: 0, owner: 0, orientation: 1,
        declaration: triangle === 2 && offset === 1 ? { ...source } : source,
        position: [mesh.positions[at]!, mesh.positions[at + 1]!, mesh.positions[at + 2]!],
        chart: [mesh.coordinates[at + 1]!, mesh.coordinates[at + 2]!],
      };
    };
    return {
      success: true,
      value: [corner(0), corner(triangle === 3 ? 2 : 1), corner(2)],
    };
  };
  const sourceLookup: IHumanContactSource = prepareHumanSkinInspection(
    mesh, read, createHumanSkinTubeFrames(), options,
  );
  const skin: IAutoMovieHumanPreparedSkin = sourceLookup.prepared;
  const contact: IHumanSelfContact = prepareHumanSelfContact(skin, sourceLookup);
  const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
  try {
    const placed: ReturnType<IHumanSelfContact["inspect"]> = contact.inspect(instance);
    assert.equal(placed.kind, "placed");
    const face: IHumanContactTrace = placed.trace(0);
    assert.equal(face.producer.kind, "bound");
    assert.deepEqual(face.producer.rows.map((row: Realization.IVertex): number => row.raw), [1, 3, 2]);
    assert.deepEqual(face.corners.map((corner): number => corner.vertex), [0, 2, 1]);
    assert.equal(placed.trace(1).producer.kind, "unknown");
    assert.equal(placed.trace(2).producer.kind, "ambiguous");
    assert.equal(placed.trace(3).producer.kind, "unknown");
  } finally {
    instance.dispose();
    sourceLookup.release();
  }
});
