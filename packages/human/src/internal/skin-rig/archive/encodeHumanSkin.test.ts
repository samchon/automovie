import { AutoMovieGeometryArrayArchiveOperations } from "@automovie/geometry";
import type {
  IAutoMovieGeometry,
  IAutoMovieHumanMaterialCoordinate,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieHumanSkinInstance,
  IAutoMovieHumanSkinPoint,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkinCorrectives,
} from "@automovie/interface";
import { deflateSync } from "fflate/browser";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { inflateRawSync } from "node:zlib";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieHumanPreparedSkin } from "../../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { verifyHumanArchive } from "../../model/verifyHumanArchive";
import { prepareHumanSelfContact } from "../../self-contact/prepareHumanSelfContact";
import { indexHumanRims } from "../../skin-net/indexHumanRims";
import { createHumanSkinTubeFace } from "../../test/skin-rig/createHumanSkinTubeFace";
import { createHumanTubeConstruction } from "../../test/skin-rig/createHumanTubeConstruction";
import { stateHumanValues } from "../../test/skin-rig/stateHumanValues";
import type { IHumanStoredSkin } from "./IHumanStoredSkin";
import { admitStoredHumanJaw } from "./admitStoredHumanJaw";
import { restoreHumanSurfaceNet } from "./restoreHumanSurfaceNet";
import { skinArchiveMetadata } from "./skinArchiveMetadata";

/** What an archive holds, before the skin is made of it. */
function open(bytes: Uint8Array, identity: string): IHumanStoredSkin {
  return AutoMovieGeometryArrayArchiveOperations.readArrayArchive({
    bytes,
    metadata: skinArchiveMetadata(identity),
    maximumArrayBytes: 1_073_741_824,
    inflate: (array) => inflateRawSync(array),
  }).document as IHumanStoredSkin;
}

describe("prepared skin archive", (): void => {
  const face: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
  const { tip, tipTop, molars, dorsum }: typeof face.mouth.tongue = face.mouth.tongue;
  const options: AutoMovieHumanPreparedSkin.IPrepareOptions = {
    ...face,
    // A meridian of each globe, from the pupil to the posterior pole.
    eyePieces: [
      {
        name: "eye.globe",
        joint: "rightEye",
        iris: { side: "right" },
        positions: [0.092, 1.58, 0.032, 0.08, 1.592, 0.032, 0.068, 1.58, 0.032],
        indices: [0, 1, 2],
      },
      {
        name: "eye.globe.mirror",
        joint: "leftEye",
        iris: { side: "left" },
        positions: [0.092, 1.58, -0.032, 0.08, 1.592, -0.032, 0.068, 1.58, -0.032],
        indices: [0, 1, 2],
      },
    ],
    mouthPieces: [
      {
        name: "mouth.teeth.lower",
        joint: "jaw",
        material: "human.enamel",
        positions: [0.09, 1.52, 0.01, 0.1, 1.52, 0, 0.09, 1.53, -0.01],
        indices: [0, 1, 2],
      },
      {
        name: "mouth.tongue",
        joint: "jaw",
        material: "human.tongue",
        chain: "tongue",
        positions: [
          tip / 1000, tipTop / 1000, 0,
          molars / 1000, dorsum / 1000, -0.002,
          molars / 1000, dorsum / 1000, 0.002,
        ],
        indices: [0, 1, 2],
      },
    ],
    diagnostics: [
      {
        node: "ear.canal",
        contract: "simple rail",
        detail: "station 4 of 9, rail 0.31 mm below the 0.5 mm reach",
      },
    ],
    pieceDiagnostics: {
      "mouth.tongue": ["tip radius under the floor clearance"],
    },
  };
  const maximumBytes: number = 64 * 1024 * 1024;
  const construction: AutoMovieHumanPreparedSkin.IConstruction = createHumanTubeConstruction(1, { ...options, contact: false });
  const identity: string = AutoMovieHumanPreparedSkin.identity(construction);
  let prepared: IAutoMovieHumanPreparedSkin;
  let bytes: Uint8Array<ArrayBuffer>;
  beforeAll((): void => {
    // Keep the unwatched baseline. Contact takes most of a preparation, and only
    // the case that restores the skin reads it, so that case prepares its own.
    const start = performance.now();
    prepared = AutoMovieHumanPreparedSkin.prepare(construction);
    const ready = performance.now();
    bytes = AutoMovieHumanPreparedSkin.encode(prepared, identity, maximumBytes);
    const stored = performance.now();
    console.log("Tube archive preparation", JSON.stringify({
      prepareMs: ready - start, encodeMs: stored - ready, stages: prepared.stages,
      inputVertices: construction.mesh.positions.length / 3,
      vertices: prepared.bodyMesh.positions.length / 3, indices: prepared.bodyMesh.indices!.length,
      targets: prepared.bodyMesh.targets?.length,
      meshes: prepared.model.parts.length, bytes: bytes.length,
    }));
  });

  test("restores directed child intervals even without material charts", () => {
    const surfaceNet = {
      rims: { lip: [Int32Array.of(0, 1, 2), Int32Array.of(0, 3, 2)] as const },
      splits: [Int32Array.of(1, 4, 0), Int32Array.of(4, 5, 0)],
      cuts: [{ owner: 0, occurrence: { stock: [2, 0], cutter: [2, 1, 0] }, edges: Int32Array.of(5, 0, 4, 5) }],
    };
    const skin = { ...prepared, surfaceNet };
    const write = () => AutoMovieHumanPreparedSkin.encode(skin, identity, maximumBytes, { includeCoordinates: false });
    const archive = write();
    assert.deepEqual(write(), archive);
    const copy: IAutoMovieHumanPreparedSkin & { surfaceNet?: typeof surfaceNet } =
      AutoMovieHumanPreparedSkin.decode(archive, identity, maximumBytes);
    assert.equal(copy.coordinates.length, 0);
    assert.ok(copy.surfaceNet);
    assert.deepEqual(copy.surfaceNet, surfaceNet);
    assert.equal(indexHumanRims(copy.surfaceNet, copy.bodyMesh.positions.length / 3).get(5)![0]!.fraction, 0.25);
    surfaceNet.splits[0]![1] = prepared.bodyMesh.positions.length / 3;
    assert.throws(() => AutoMovieHumanPreparedSkin.decode(write(), identity, maximumBytes), /Missing physical subdivision row/u);
  });

  test("only a surviving cut edge can carry one attachment site through restoration and contact", () => {
    // Split 1 -> 0 at 4, then split 0 -> 4 at 5, in reverse parent order.
    const paths = Int32Array.of(3, 1, 4, 0, 3, 0, 5, 4);
    const cut = {
      owner: 0, occurrence: { stock: [0], cutter: [1] }, edges: Int32Array.of(4, 5),
    };
    const other = { ...cut, occurrence: { stock: [0], cutter: [2] }, edges: Int32Array.of(5, 4) };
    const read = (cuts: typeof cut[], history = paths) =>
      restoreHumanSurfaceNet({ paths: history, rims: {}, cuts }, 8, 1);
    const net = read([cut]);
    assert.deepEqual(net.cuts, [cut]);
    assert.throws(() => read([cut, other]), /multiply owned physical cut edge/u);
    assert.throws(() => read([{ ...cut, edges: Int32Array.of(4, 0) }]), /Superseded/u);
    assert.throws(() => read([], Int32Array.of(...paths, 3, 5, 4, 7)), /subdivision child/u);
    assert.throws(() => read([], Int32Array.of(...paths, 3, 0, 7, 1)), /subdivision path/u);
    assert.throws(() => read([], Int32Array.of(4, 0, 1, 0, 2)), /subdivision path/u);
    const ambiguous = { ...prepared, surfaceNet: { ...net, cuts: [cut, other] } };
    assert.throws(() => prepareHumanSelfContact(ambiguous), /Multiply owned physical cut edge/u);
    const live = (claim: typeof cut) =>
      prepareHumanSelfContact({ ...prepared, surfaceNet: { ...net, cuts: [claim] } });
    assert.throws(() => live({ ...cut, edges: Int32Array.of(4, 0) }), /Superseded/u);
    assert.throws(() => live({ ...cut, owner: prepared.owners.length }), /physical cut boundary/u);
    assert.throws(() => live({ ...cut, edges: Int32Array.of(5, 5) }), /physical cut edge/u);
    const wrong = { ...cut, occurrence: { stock: [1, 0], cutter: [2, 1] } };
    assert.throws(() => read([wrong]), /ordered cut occurrence/u);
    assert.throws(() => live(wrong), /ordered cut occurrence/u);
  });

  test("the storage verifier rejects stale identities and damaged envelopes", (): void => {
    assert.ok(verifyHumanArchive({ identity }, bytes));
    assert.equal(verifyHumanArchive({ identity: "sha256:" + "0".repeat(64) }, bytes), false);
    const damaged: Uint8Array = bytes.slice();
    damaged[damaged.length - 1] = damaged[damaged.length - 1]! ^ 1;
    assert.equal(verifyHumanArchive({ identity }, damaged), false);
    assert.equal(verifyHumanArchive({ identity }, bytes.subarray(0, 7)), false);
  });

  test("refuses a pose from a distinct preparation with the same revision and vertex count", (): void => {
    const copy: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.decode(bytes, identity, maximumBytes);
    const instance: IAutoMovieHumanSkinInstance = copy.instantiate();
    try {
      assert.throws(
        (): Float64Array => prepareHumanSelfContact(prepared).place(instance),
        /different prepared skin/u,
      );
    } finally {
      instance.dispose();
    }
  });

  test("keeps the reach of the jaw, keys it, and refuses one out of range", (): void => {
    const input: AutoMovieHumanPreparedSkin.IPrepareOptions = {
      ...construction.options,
      jaw: { mouthOpening: 48, mandibularLaterotrusion: 9, mandibularProtrusion: 6, mandibularWidth: 98 },
    };
    const nameOf = (change: AutoMovieHumanPreparedSkin.IPrepareOptions): string => AutoMovieHumanPreparedSkin.identity({ ...construction, options: change });
    const key: string = nameOf(input);
    assert.notEqual(key, identity);
    assert.notEqual(key, nameOf({ ...input, jaw: { ...input.jaw!, mouthOpening: 47 } }));
    const cold: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare({ ...construction, options: input });
    assert.ok(Math.abs(cold.jaw.maximum - 48) < 1e-9);
    assert.deepEqual([cold.jaw.lateral, cold.jaw.protrusion], [9, 6]);
    const payload: Uint8Array = AutoMovieHumanPreparedSkin.encode(cold, key, maximumBytes);
    assert.deepEqual(AutoMovieHumanPreparedSkin.decode(payload, key, maximumBytes).jaw, cold.jaw);
    for (const change of [{ reach: 0 }, { flexionLimit: 120 }, { phase: 1e999 }, { diameter: -1 }])
      assert.throws(() => admitStoredHumanJaw({ ...cold.jaw, ...change }), /jaw measurement/u);
  });

  test("restores the same skin, contact and pose independently of the input storage", (): void => {
    const touching: AutoMovieHumanPreparedSkin.IConstruction = { ...construction, options };
    const identity: string = AutoMovieHumanPreparedSkin.identity(touching);
    const prepared: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(touching);
    const bytes: Uint8Array<ArrayBuffer> = AutoMovieHumanPreparedSkin.encode(prepared, identity, maximumBytes);
    const backing: Uint8Array = new Uint8Array(bytes.length + 1);
    backing.set(bytes, 1);
    const copy: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.decode(backing.subarray(1), identity, bytes.length);
    backing.fill(0);
    assert.deepEqual(copy.stages, []);
    // The comparison below must exercise both the rest contact fields and
    // the stored single-joint corrections on an articulated skin.
    assert.ok((prepared.bodyMesh.contact?.pairs.length ?? 0) > 0);
    assert.ok(prepared.bodyMesh.targets?.some(
      (target: IAutoMovieMeshMorphTarget): boolean => target.name.startsWith("contact."),
    ));
    assert.deepEqual(copy.model, prepared.model);
    assert.deepEqual(copy.coordinates, prepared.coordinates);
    assert.deepEqual(copy.stationSpans, prepared.stationSpans);
    assert.notEqual(copy.stationSpans, prepared.stationSpans);
    assert.deepEqual(copy.restBones, prepared.restBones);
    assert.deepEqual(copy.jaw, prepared.jaw);
    assert.deepEqual(copy.tongueMotions, prepared.tongueMotions);
    assert.deepEqual(copy.mouth, prepared.mouth);
    assert.deepEqual(copy.constructionDiagnostics, prepared.constructionDiagnostics);
    assert.deepEqual(copy.pieceDiagnostics, prepared.pieceDiagnostics);
    assert.ok(prepared.constructionDiagnostics.length > 0);
    assert.ok(Object.keys(prepared.pieceDiagnostics).length > 0);
    const geometry: IAutoMovieGeometry = copy.model.parts[0]!.geometry;
    assert.ok(geometry.type === "mesh");
    assert.equal(geometry.mesh, copy.bodyMesh);
    const point: IAutoMovieHumanSkinPoint = prepared.locate(prepared.coordinate(1));
    assert.deepEqual(copy.locate(copy.coordinate(1)), point);
    const attachment: IAutoMovieHumanMaterialCoordinate = {
      ...prepared.coordinate(1),
      station: 0.37,
      phase: Math.PI / 11,
    };
    const offset: IAutoMovieHumanSkinPoint = prepared.locate(attachment);
    assert.deepEqual(copy.locate(attachment), offset);
    const a: IAutoMovieHumanSkinInstance = prepared.instantiate();
    const b: IAutoMovieHumanSkinInstance = copy.instantiate();
    for (const instance of [a, b])
      assert.ok(instance.patch({
        values: stateHumanValues({ leftLowerArm: { flexion: 80 }, jawOpen: 0.5, tongueOut: 1 }),
      }).success);
    assert.deepEqual(b.positions(), a.positions());
    assert.deepEqual(b.partPositions("eye.globe"), a.partPositions("eye.globe"));
    assert.deepEqual(b.partPositions("eye.globe.mirror"), a.partPositions("eye.globe.mirror"));
    assert.deepEqual(b.partPositions("mouth.teeth.lower"), a.partPositions("mouth.teeth.lower"));
    assert.deepEqual(b.partPositions("mouth.tongue"), a.partPositions("mouth.tongue"));
    assert.deepEqual(b.skinPoint(point), a.skinPoint(point));
    assert.deepEqual(b.skinPoint(offset), a.skinPoint(offset));
    a.dispose();
    b.dispose();
    assert.deepEqual(AutoMovieHumanPreparedSkin.encode(copy, identity, bytes.length), bytes);
  });

  test("refuses excess size, another identity and broken integrity", (): void => {
    for (const limit of [39, 40, bytes.length - 1])
      assert.throws(() => AutoMovieHumanPreparedSkin.encode(prepared, identity, limit), new RegExp(`more than ${limit} bytes`, "u"));
    assert.throws(() => AutoMovieHumanPreparedSkin.decode(bytes, identity, bytes.length - 1), /budget/u);
    assert.throws(() => AutoMovieHumanPreparedSkin.decode(bytes, "sha256:" + "0".repeat(64), maximumBytes), /identity/u);
    const changed: Uint8Array = bytes.slice();
    changed[changed.length - 1] = changed[changed.length - 1]! ^ 1;
    assert.throws(() => AutoMovieHumanPreparedSkin.decode(changed, identity, maximumBytes), /damaged/u);
  });

  test("restores the folds of the skin and refuses damaged influences", (): void => {
    const correctives: IAutoMovieMeshSkinCorrectives =
      prepared.bodyMesh.skin!.correctives!;
    const copy: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.decode(bytes, identity, maximumBytes);
    assert.deepEqual(copy.bodyMesh.skin!.correctives, correctives);
    const document: IHumanStoredSkin = open(bytes, identity);
    document.bodyMesh.skin!.rowLengths.fill(0, 0, 2);
    const damaged: Uint8Array = AutoMovieGeometryArrayArchiveOperations.writeArrayArchive({
      document,
      metadata: skinArchiveMetadata(identity),
      maximumBytes,
    });
    assert.throws(() => AutoMovieHumanPreparedSkin.decode(damaged, identity, maximumBytes), /influences do not match/u);
  });

  test("stores the tongue screening radii in palette order", (): void => {
    const tongue: IAutoMovieHumanPreparedSkinMouthPart = prepared.mouthMeshes.find(
      (part: IAutoMovieHumanPreparedSkinMouthPart): boolean => part.name === "mouth.tongue",
    )!;
    const radii: ArrayLike<number> = open(bytes, identity).mouthMeshes.find(
      ({ name }) => name === "mouth.tongue",
    )!.mesh.skin!.strain!.radii;
    assert.ok(radii instanceof Float64Array);
    assert.equal(radii.length, tongue.mesh.skin!.joints.length);
    const wavelength: number = (dorsum - face.mouth.tongue.floor) / 1000;
    const frequency: number = (2 * Math.PI) / wavelength;
    for (const radius of radii) {
      assert.ok(radius > 0);
      const response: number = 1 / (1 + (frequency * radius) * (frequency * radius));
      assert.ok(Math.abs(response - 0.5) <= Number.EPSILON, String(response));
    }
  });

  test("stores the same bytes whether or not the work is watched", (): void => {
    const seen: AutoMovieHumanPreparedSkin.ISubStageProfile[] = [];
    const onSubStage = (entry: AutoMovieHumanPreparedSkin.ISubStageProfile): void => { seen.push(entry); };
    const watched: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare({
      ...construction, options: { ...construction.options, onSubStage },
    });
    assert.deepEqual(AutoMovieHumanPreparedSkin.encode(watched, identity, maximumBytes, { onSubStage }), bytes);
    const vertices = prepared.bodyMesh.positions.length / 3;
    const indices = prepared.bodyMesh.indices!.length;
    assert.deepEqual(seen.filter(({ stage }) => stage === "bodyWeights")
      .map(({ counts }) => counts?.vertices), [vertices]);
    assert.deepEqual(seen.filter(({ subStage }) => subStage === "targetShapeFan")
      .map(({ counts }) => [counts?.fanVertices, counts?.fanIndices]), [[vertices, indices]]);
    assert.deepEqual(seen.filter(({ stage }) => stage === "encode").map(({ subStage, counts }) => [subStage, counts]), [
      ["store", { meshes: 1 + watched.eyeMeshes.length + watched.mouthMeshes.length }],
      ["write", { bytes: bytes.length }],
    ]);
  });

  test("keys the skeleton, the bind, the mesh, the frames and the options by content", (): void => {
    const { skeleton, bind, mesh, frames, leftFrames }: AutoMovieHumanPreparedSkin.IConstruction = construction;
    const nameOf = (change: Partial<AutoMovieHumanPreparedSkin.IConstruction>): string => AutoMovieHumanPreparedSkin.identity({ ...construction, ...change });
    assert.equal(nameOf({
      frames: new Map([...frames].reverse()),
      leftFrames: new Map([...leftFrames].reverse()),
      options: {
        contact: false,
        mouthPieces: options.mouthPieces,
        faceLandmarks: options.faceLandmarks,
        eyePieces: options.eyePieces,
        mouth: options.mouth,
        diagnostics: options.diagnostics,
        pieceDiagnostics: options.pieceDiagnostics,
        onStage: (): void => assert.fail("Hashing must not prepare the skin"),
        onContactProgress: (): void => assert.fail("Hashing must not bake contact"),
        onSubStage: (): void => assert.fail("Hashing must not bind the skin"),
      },
    }), identity);
    assert.notEqual(nameOf({ skeleton: { ...skeleton, bones: skeleton.bones.slice(1) } }), identity);
    assert.notEqual(nameOf({ bind: bind.slice(1) }), identity);
    for (const key of ["positions", "coordinates", "indices"] as const) {
      const values: number[] = Array.from(mesh[key]);
      values[0] = values[0]! + 1;
      assert.notEqual(nameOf({ mesh: { ...mesh, [key]: values } }), identity);
    }
    const owners: string[] = mesh.owners.slice();
    owners[0] += ".mirror";
    assert.notEqual(nameOf({ mesh: { ...mesh, owners } }), identity);
    for (const side of ["frames", "leftFrames"] as const) {
      const moved: AutoMovieHumanPreparedSkin.IConstruction["frames"] = structuredClone(construction[side]);
      moved.get("eye")!.origin[0] += 1;
      assert.notEqual(nameOf({ [side]: moved }), identity);
    }
    for (const change of [
      { revision: "changed" },
      { skeletonId: "another" },
      { contact: true },
      { mouth: { ...options.mouth, width: options.mouth.width + 1 } },
      {
        mouth: {
          ...options.mouth,
          tongue: { ...options.mouth.tongue, floor: options.mouth.tongue.floor - 1 },
        },
      },
      { faceLandmarks: createHumanSkinTubeFace(2).faceLandmarks },
      { mouthPieces: [] },
      { mouthPieces: [options.mouthPieces![0]!, { ...options.mouthPieces![1]!, joint: "head" }] },
      { eyePieces: [] },
      {
        mouthPieces: [
          { ...options.mouthPieces![0]!, indices: [1, 2, 0] },
          options.mouthPieces![1]!,
        ],
      },
    ]) assert.notEqual(nameOf({ options: { ...construction.options, ...change } }), identity);
  });

  test("prepares weights that sum to one, and stores what is known of the numbers in fewer bytes", (): void => {
    // Every vertex's U16 weights sum to 65535 exactly, keeping float32 sums
    // within 1e-6 of one.
    const skin = prepared.bodyMesh.skin!;
    const stride: number = skin.influences ?? 4;
    for (let base: number = 0; base < skin.weights.length; base += stride) {
      let qSum: number = 0;
      let fSum: number = 0;
      for (let k: number = 0; k < stride; ++k) {
        qSum += Math.round(skin.weights[base + k]! * 65535);
        fSum += skin.weights[base + k]!;
      }
      assert.equal(qSum, 65535);
      assert.ok(Math.abs(fSum - 1) < 1e-6);
    }
    // Without the known forms the same document takes more bytes.
    const plain: Uint8Array = AutoMovieGeometryArrayArchiveOperations.writeArrayArchive({
      document: open(bytes, identity),
      metadata: skinArchiveMetadata(identity),
      maximumBytes,
      deflate: (array) => deflateSync(array, { level: 1 }),
    });
    assert.ok(bytes.length < plain.length, `${bytes.length} against ${plain.length}`);
  });

  test("omits F64 material coordinates when encoded for draw-only archives", (): void => {
    const drawOnlyBytes: Uint8Array<ArrayBuffer> = AutoMovieHumanPreparedSkin.encode(
      prepared,
      identity,
      maximumBytes,
      { includeCoordinates: false },
    );
    assert.ok(
      drawOnlyBytes.byteLength < bytes.byteLength,
      `draw-only archive (${drawOnlyBytes.byteLength}) should be smaller than full (${bytes.byteLength})`,
    );
    const drawOnly: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.decode(
      drawOnlyBytes,
      identity,
      drawOnlyBytes.byteLength,
    );
    assert.equal(drawOnly.coordinates.length, 0);
    assert.deepEqual(drawOnly.stationSpans, prepared.stationSpans);
    assert.throws(() => prepareHumanSelfContact(drawOnly), /material coordinates/u);
    assert.deepEqual(drawOnly.model, prepared.model);
    const fullInstance: IAutoMovieHumanSkinInstance = prepared.instantiate();
    const drawInstance: IAutoMovieHumanSkinInstance = drawOnly.instantiate();
    try {
      for (const instance of [fullInstance, drawInstance])
        assert.ok(
          instance.patch({
            values: stateHumanValues({ leftLowerArm: { flexion: 60 }, jawOpen: 0.4 }),
          }).success,
        );
      assert.deepEqual(drawInstance.positions(), fullInstance.positions());
    } finally {
      fullInstance.dispose();
      drawInstance.dispose();
    }
    assert.throws(
      (): IAutoMovieHumanMaterialCoordinate => drawOnly.coordinate(0),
      /omitted material coordinates/u,
    );
    assert.throws(
      (): IAutoMovieHumanSkinPoint => drawOnly.locate(prepared.coordinate(0)),
      /omitted material coordinates/u,
    );
  });

  test("matches default archive bytes and decode when supplied a native SHA-256 digest hook", (): void => {
    let encodeDigestCalls: number = 0;
    let decodeDigestCalls: number = 0;
    let encodeHashedBytes: number = 0;
    let decodeHashedBytes: number = 0;
    const customBytes: Uint8Array<ArrayBuffer> = AutoMovieHumanPreparedSkin.encode(
      prepared,
      identity,
      maximumBytes,
      {
        digest: (payload: Uint8Array): Uint8Array => {
          ++encodeDigestCalls;
          encodeHashedBytes = payload.byteLength;
          return createHash("sha256").update(payload).digest();
        },
      },
    );
    assert.deepEqual(customBytes, bytes);
    assert.equal(encodeDigestCalls, 1);
    assert.equal(encodeHashedBytes, customBytes.byteLength - 32);
    const decoded: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.decode(
      customBytes,
      identity,
      maximumBytes,
      {
        digest: (payload: Uint8Array): Uint8Array => {
          ++decodeDigestCalls;
          decodeHashedBytes = payload.byteLength;
          return createHash("sha256").update(payload).digest();
        },
      },
    );
    assert.equal(decodeDigestCalls, 1);
    assert.equal(decodeHashedBytes, customBytes.byteLength - 32);
    assert.deepEqual(decoded.model, prepared.model);
    assert.throws(
      (): Uint8Array<ArrayBuffer> =>
        AutoMovieHumanPreparedSkin.encode(prepared, identity, maximumBytes, {
          digest: (): Uint8Array => new Uint8Array(16),
        }),
      /in place of 32/u,
    );
    assert.throws(
      (): IAutoMovieHumanPreparedSkin =>
        AutoMovieHumanPreparedSkin.decode(customBytes, identity, maximumBytes, {
          digest: (): Uint8Array => new Uint8Array(16),
        }),
      /in place of 32/u,
    );
  });
});
