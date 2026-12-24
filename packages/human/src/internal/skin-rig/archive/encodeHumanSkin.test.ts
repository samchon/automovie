import { AutoMovieGeometryArrayArchiveOperations } from "@automovie/geometry";
import type {
  IAutoMovieConstructionRealization,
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
import { describe, test } from "vitest";

import { AutoMovieHumanPreparedSkin as Skin } from "../../../skeleton/skin/AutoMovieHumanPreparedSkin";
import type { IAutoMovieHumanSegmentFrame } from "../../../typings/IAutoMovieHumanSegmentFrame";
import { verifyHumanArchive } from "../../model/verifyHumanArchive";
import { prepareHumanSelfContact } from "../../self-contact/prepareHumanSelfContact";
import { createHumanSkinTubeFace } from "../../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../../test/skin-rig/createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "../../test/skin-rig/createHumanSkinTubeMesh";
import type { IHumanStoredSkin } from "./IHumanStoredSkin";
import { admitStoredHumanJaw } from "./admitStoredHumanJaw";
import { skinArchiveMetadata } from "./skinArchiveMetadata";

/** What an archive holds, before the skin is made of it. */
function open(bytes: Uint8Array, identity: string): IHumanStoredSkin {
  return AutoMovieGeometryArrayArchiveOperations.readArrayArchive({
    bytes,
    metadata: skinArchiveMetadata(identity),
    maximumArrayBytes: 2 ** 30,
    inflate: (array) => inflateRawSync(array),
  }).document as IHumanStoredSkin;
}

describe("prepared skin archive", (): void => {
  const mesh: IAutoMovieConstructionRealization.IMesh = createHumanSkinTubeMesh();
  const frames: Map<string, IAutoMovieHumanSegmentFrame> = createHumanSkinTubeFrames();
  const face: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
  const { tip, tipTop, molars, dorsum }: typeof face.mouth.tongue = face.mouth.tongue;
  const options: Skin.IPrepareOptions = {
    ...face,
    // A meridian of each globe, from the pupil to the posterior pole.
    eyePieces: [
      {
        name: "eye.globe",
        positions: [0.092, 1.58, 0.032, 0.08, 1.592, 0.032, 0.068, 1.58, 0.032],
        indices: [0, 1, 2],
      },
      {
        name: "eye.globe.mirror",
        positions: [0.092, 1.58, -0.032, 0.08, 1.592, -0.032, 0.068, 1.58, -0.032],
        indices: [0, 1, 2],
      },
    ],
    mouthPieces: [
      {
        name: "mouth.teeth.lower",
        positions: [0.09, 1.52, 0.01, 0.1, 1.52, 0, 0.09, 1.53, -0.01],
        indices: [0, 1, 2],
      },
      {
        name: "mouth.tongue",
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
  const maximumBytes: number = 64 * 1024 ** 2;
  const identity: string = Skin.identity(mesh, frames, options);
  const prepared: IAutoMovieHumanPreparedSkin = Skin.prepare(mesh, frames, options);
  const bytes: Uint8Array = Skin.encode(prepared, identity, maximumBytes);

  test("the storage verifier rejects stale identities and damaged envelopes", (): void => {
    assert.ok(verifyHumanArchive({ identity }, bytes));
    assert.equal(verifyHumanArchive({ identity: "sha256:" + "0".repeat(64) }, bytes), false);
    const damaged: Uint8Array = bytes.slice();
    damaged[damaged.length - 1] = damaged[damaged.length - 1]! ^ 1;
    assert.equal(verifyHumanArchive({ identity }, damaged), false);
    assert.equal(verifyHumanArchive({ identity }, bytes.subarray(0, 7)), false);
  });

  test("refuses a pose from a distinct preparation with the same revision and vertex count", (): void => {
    const copy: IAutoMovieHumanPreparedSkin = Skin.decode(bytes, identity, maximumBytes);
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
    const input: Skin.IPrepareOptions = {
      ...options,
      contact: false,
      jaw: { mouthOpening: 48, mandibularLaterotrusion: 9, mandibularProtrusion: 6, mandibularWidth: 98 },
    };
    const key: string = Skin.identity(mesh, frames, input);
    assert.notEqual(key, Skin.identity(mesh, frames, { ...options, contact: false }));
    assert.notEqual(key, Skin.identity(mesh, frames, { ...input, jaw: { ...input.jaw!, mouthOpening: 47 } }));
    const cold: IAutoMovieHumanPreparedSkin = Skin.prepare(mesh, frames, input);
    assert.ok(Math.abs(cold.jaw.maximum - 48) < 1e-9);
    assert.deepEqual([cold.jaw.lateral, cold.jaw.protrusion], [9, 6]);
    const payload: Uint8Array = Skin.encode(cold, key, maximumBytes);
    assert.deepEqual(Skin.decode(payload, key, maximumBytes).jaw, cold.jaw);
    for (const change of [{ reach: 0 }, { flexionLimit: 120 }, { phase: 1e999 }, { diameter: -1 }])
      assert.throws(() => admitStoredHumanJaw({ ...cold.jaw, ...change }), /jaw measurement/u);
  });

  test("restores the same skin and pose independently of the input storage", (): void => {
    const backing: Uint8Array = new Uint8Array(bytes.length + 1);
    backing.set(bytes, 1);
    const copy: IAutoMovieHumanPreparedSkin = Skin.decode(backing.subarray(1), identity, bytes.length);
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
    assert.equal(copy.skeleton, copy.model.skeleton);
    assert.deepEqual(copy.jointAxes, prepared.jointAxes);
    assert.deepEqual(copy.restFrames, prepared.restFrames);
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
        joints: [{ bone: "leftLowerArm", flexion: 80, abduction: 0, twist: 0 }],
        expressionWeights: { jawOpen: 0.5, tongueOut: 1 },
      }).success);
    assert.deepEqual(b.positions(), a.positions());
    assert.deepEqual(b.partPositions("eye.globe"), a.partPositions("eye.globe"));
    assert.deepEqual(b.partPositions("eye.globe.mirror"), a.partPositions("eye.globe.mirror"));
    assert.deepEqual(b.partPositions("mouth.teeth.lower"), a.partPositions("mouth.teeth.lower"));
    assert.deepEqual(b.partPositions("mouth.tongue"), a.partPositions("mouth.tongue"));
    assert.deepEqual(b.skinPoint(point), a.skinPoint(point));
    assert.deepEqual(b.skinPoint(offset), a.skinPoint(offset));
    assert.equal(b.stats.bindPreparations, 0);
    assert.equal(b.stats.anatomyGenerations, 0);
    a.dispose();
    b.dispose();
    assert.deepEqual(Skin.encode(copy, identity, bytes.length), bytes);
  });

  test("refuses excess size, another identity, broken integrity and another version", (): void => {
    for (const limit of [39, 40, bytes.length - 1])
      assert.throws(() => Skin.encode(prepared, identity, limit), new RegExp(`more than ${limit} bytes`, "u"));
    assert.throws(() => Skin.decode(bytes, identity, bytes.length - 1), /budget/u);
    assert.throws(() => Skin.decode(bytes, "sha256:" + "0".repeat(64), maximumBytes), /identity/u);
    const changed: Uint8Array = bytes.slice();
    changed[changed.length - 1] = changed[changed.length - 1]! ^ 1;
    assert.throws(() => Skin.decode(changed, identity, maximumBytes), /damaged/u);
    const marker: string = '"version":"';
    const at: number = Buffer.from(changed.buffer).indexOf(marker);
    assert.ok(at > 0);
    Buffer.from(changed.buffer).write(String(Skin.version - 1), at + marker.length);
    changed.set(createHash("sha256").update(changed.subarray(0, -32)).digest(), changed.length - 32);
    assert.throws(() => Skin.decode(changed, identity, maximumBytes), /version/u);
  });

  test("restores the folds of the skin and refuses damaged influences", (): void => {
    const correctives: IAutoMovieMeshSkinCorrectives =
      prepared.bodyMesh.skin!.correctives!;
    const copy: IAutoMovieHumanPreparedSkin = Skin.decode(bytes, identity, maximumBytes);
    assert.deepEqual(copy.bodyMesh.skin!.correctives, correctives);
    const document: IHumanStoredSkin = open(bytes, identity);
    document.bodyMesh.skin!.rowLengths.fill(0, 0, 2);
    const damaged: Uint8Array = AutoMovieGeometryArrayArchiveOperations.writeArrayArchive({
      document,
      metadata: skinArchiveMetadata(identity),
      maximumBytes,
    });
    assert.throws(() => Skin.decode(damaged, identity, maximumBytes), /influences do not match/u);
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
      const response: number = 1 / (1 + (frequency * radius) ** 2);
      assert.ok(Math.abs(response - 0.5) <= Number.EPSILON, String(response));
    }
  });

  test("keys the realized mesh, named frames and options by content", (): void => {
    assert.equal(Skin.identity(mesh, new Map([...frames].reverse()), {
      mouthPieces: options.mouthPieces,
      faceLandmarks: options.faceLandmarks,
      eyePieces: options.eyePieces,
      mouth: options.mouth,
      diagnostics: options.diagnostics,
      pieceDiagnostics: options.pieceDiagnostics,
      onStage: (): void => assert.fail("Hashing must not prepare the skin"),
      onContactProgress: (): void => assert.fail("Hashing must not bake contact"),
    }), identity);
    for (const key of ["positions", "coordinates", "indices"] as const) {
      const values: number[] = mesh[key].slice();
      values[0] = values[0]! + 1;
      assert.notEqual(Skin.identity({ ...mesh, [key]: values }, frames, options), identity);
    }
    const owners: string[] = mesh.owners.slice();
    owners[0] += ".mirror";
    assert.notEqual(Skin.identity({ ...mesh, owners }, frames, options), identity);
    const moved: Map<string, IAutoMovieHumanSegmentFrame> = createHumanSkinTubeFrames();
    moved.get("eye")!.origin[0] += 1;
    assert.notEqual(Skin.identity(mesh, moved, options), identity);
    for (const change of [
      { revision: "changed" },
      { skeletonId: "another" },
      { contact: false },
      { mouth: { ...options.mouth, width: options.mouth.width + 1 } },
      {
        mouth: {
          ...options.mouth,
          tongue: { ...options.mouth.tongue, floor: options.mouth.tongue.floor - 1 },
        },
      },
      { faceLandmarks: createHumanSkinTubeFace(2).faceLandmarks },
      { mouthPieces: [] },
      { eyePieces: [] },
      {
        mouthPieces: [
          { ...options.mouthPieces![0]!, indices: [1, 2, 0] },
          options.mouthPieces![1]!,
        ],
      },
    ]) assert.notEqual(Skin.identity(mesh, frames, { ...options, ...change }), identity);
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
    const drawOnlyBytes: Uint8Array<ArrayBuffer> = Skin.encode(
      prepared,
      identity,
      maximumBytes,
      { includeCoordinates: false },
    );
    assert.ok(
      drawOnlyBytes.byteLength < bytes.byteLength,
      `draw-only archive (${drawOnlyBytes.byteLength}) should be smaller than full (${bytes.byteLength})`,
    );
    const drawOnly: IAutoMovieHumanPreparedSkin = Skin.decode(
      drawOnlyBytes,
      identity,
      drawOnlyBytes.byteLength,
    );
    assert.equal(drawOnly.coordinates.length, 0);
    assert.throws(() => prepareHumanSelfContact(drawOnly), /material coordinates/u);
    assert.deepEqual(drawOnly.model, prepared.model);
    const fullInstance: IAutoMovieHumanSkinInstance = prepared.instantiate();
    const drawInstance: IAutoMovieHumanSkinInstance = drawOnly.instantiate();
    try {
      for (const instance of [fullInstance, drawInstance])
        assert.ok(
          instance.patch({
            joints: [{ bone: "leftLowerArm", flexion: 60, abduction: 0, twist: 0 }],
            expressionWeights: { jawOpen: 0.4 },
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
    const customBytes: Uint8Array<ArrayBuffer> = Skin.encode(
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
    const decoded: IAutoMovieHumanPreparedSkin = Skin.decode(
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
        Skin.encode(prepared, identity, maximumBytes, {
          digest: (): Uint8Array => new Uint8Array(16),
        }),
      /in place of 32/u,
    );
    assert.throws(
      (): IAutoMovieHumanPreparedSkin =>
        Skin.decode(customBytes, identity, maximumBytes, {
          digest: (): Uint8Array => new Uint8Array(16),
        }),
      /in place of 32/u,
    );
  });
});
