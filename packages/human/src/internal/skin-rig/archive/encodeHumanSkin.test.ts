import type {
  IAutoMovieConstructionRealization,
  IAutoMovieGeometry,
  IAutoMovieHumanMaterialCoordinate,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinJaw,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSkinInstance,
  IAutoMovieHumanSkinInstanceUpdateResult,
  IAutoMovieHumanSkinPoint,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, test } from "vitest";

import { AutoMovieHumanPreparedSkin as Skin } from "../../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { verifyHumanArchive } from "../../model/verifyHumanArchive";
import { prepareHumanSelfContact } from "../../self-contact/prepareHumanSelfContact";
import { createHumanSkinTubeFace } from "../../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../../test/skin-rig/createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "../../test/skin-rig/createHumanSkinTubeMesh";
import type { IHumanSkinHeader } from "./IHumanSkinHeader";
import type { IHumanSkinTensor } from "./IHumanSkinTensor";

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

  test("preserves a registered jaw, keyed independently of the chord calibration", (): void => {
    const input: Skin.IPrepareOptions = {
      ...options,
      contact: false,
      jaw: {
        type: "central-edge-ruler-v2",
        head: { mouthOpening: 48, mandibularLaterotrusion: 9 },
        leftCondyle: [0, 1513, -31],
        rightCondyle: [0, 1567, 41],
        occlusalForward: [1, 0, 0],
        opening: { observation: "trial", source: "measured", separation: 48, slide: [8, -4] },
      },
    };
    const key: string = Skin.identity(mesh, frames, input);
    assert.notEqual(key, Skin.identity(mesh, frames, { ...options, contact: false }));
    const jaw: NonNullable<Skin.IPrepareOptions["jaw"]> = input.jaw!;
    assert.notEqual(key, Skin.identity(mesh, frames, {
      ...input,
      jaw: { ...jaw, opening: { ...jaw.opening, observation: "repeated" } },
    }));
    assert.notEqual(key, Skin.identity(mesh, frames, {
      ...input,
      jaw: { ...jaw, opening: { ...jaw.opening, slide: [8, -3] } },
    }));
    assert.notEqual(key, Skin.identity(mesh, frames, {
      ...input,
      jaw: { ...jaw, opening: { ...jaw.opening, source: "estimated" } },
    }));
    const cold: IAutoMovieHumanPreparedSkin = Skin.prepare(mesh, frames, input);
    assert.equal(cold.jaw.type, "central-edge-ruler-v2");
    const pivot: IAutoMovieVector3 = cold.restBones.find(
      (bone: IAutoMovieResolvedBone): boolean => bone.bone === "jaw",
    )!.worldPosition;
    assert.ok(Math.abs(pivot.z) > 1e-6);
    assert.ok(Math.abs(cold.mouth.jaw[0] - 1000 * pivot.x) < 1e-10);
    assert.ok(Math.abs(cold.mouth.jaw[1] - 1000 * (pivot.y - 0.75 * pivot.z)) < 1e-10);
    const payload: Uint8Array = Skin.encode(cold, key, maximumBytes);
    const copy: IAutoMovieHumanPreparedSkin = Skin.decode(payload, key, maximumBytes);
    assert.deepEqual(copy.jaw, cold.jaw);
    assert.deepEqual(Skin.encode(copy, key, maximumBytes), payload);
    const altered: Buffer = Buffer.from(payload);
    const protocol: number = altered.indexOf("central-edge-ruler-v2");
    assert.ok(protocol >= 8);
    altered.write("central-edge-ruler-v1", protocol);
    createHash("sha256").update(altered.subarray(0, -32)).digest().copy(altered, altered.length - 32);
    assert.throws(() => Skin.decode(altered, key, maximumBytes), /jaw measurement protocol/u);
    const admitted: string[] = [];
    for (const field of ["phase", "minimumDistance", "diameter", "reach", "flexionLimit"]) {
      const damaged: Buffer = Buffer.from(payload);
      const end: number = 8 + Number(damaged.readBigUInt64LE(0));
      const header: IHumanSkinHeader = JSON.parse(damaged.toString("utf8", 8, end));
      const skin: string = header.__metadata__.skin!;
      const offset: number = skin.indexOf('"jaw":{"type":"central-edge-ruler-v2"');
      assert.ok(offset >= 0);
      const marker: string = '"' + field + '":';
      const value: number = skin.indexOf(marker, offset) + marker.length;
      assert.ok(value > offset);
      const length: number = skin.slice(value).search(/[,}]/u);
      assert.ok(length >= 5);
      header.__metadata__.skin = skin.slice(0, value) + "1e999" + skin.slice(value + length);
      damaged.fill(32, 8, end);
      damaged.write(JSON.stringify(header), 8);
      createHash("sha256").update(damaged.subarray(0, -32)).digest().copy(damaged, damaged.length - 32);
      try {
        Skin.decode(damaged, key, maximumBytes);
        admitted.push(field);
      } catch (error) {
        assert.match(String(error), /jaw measurement/u);
      }
    }
    assert.deepEqual(admitted, []);
    const a: IAutoMovieHumanSkinInstance = cold.instantiate();
    const b: IAutoMovieHumanSkinInstance = copy.instantiate();
    try {
      for (const instance of [a, b]) {
        for (const name of ["jawLeft", "jawRight", "jawForward"]) {
          const rest: Float64Array = instance.positions().slice();
          const result: IAutoMovieHumanSkinInstanceUpdateResult =
            instance.patch({ expressionWeights: { [name]: 1 } });
          assert.ok(result.success);
          assert.deepEqual(result.warnings?.map(({ path, severity }) => [path, severity]),
            [["$input.expressionWeights", "warning"]]);
          assert.match(result.warnings![0]!.reason, new RegExp(`no measured motion for "${name}"`, "u"));
          assert.deepEqual(instance.positions(), rest);
          assert.equal(instance.patch({ expressionWeights: { [name]: 0 } }).warnings, undefined);
        }
        // The joint and the expression open the jaw together no further than its end.
        const limit: number = (cold.jaw as IAutoMovieHumanPreparedSkinJaw.IInterincisal).flexionLimit;
        assert.equal(instance.patch({ expressionWeights: { jawOpen: 1 } }).warnings, undefined);
        const conflict: IAutoMovieHumanSkinInstanceUpdateResult = instance.patch({
          joints: [{ bone: "jaw", flexion: limit / 2, abduction: 0, twist: 0 }],
        });
        assert.ok(conflict.success);
        assert.match(conflict.warnings![0]!.reason, /combined.*50 percent/u);
        assert.equal(instance.snapshot().expressionWeights.jawOpen, 1);
        const turn = (): number => {
          const { x, y, z } = instance.resolvedBones().find(({ bone }) => bone === "jaw")!.worldRotation;
          return Math.hypot(x, y, z);
        };
        const shared: number = turn();
        assert.equal(instance.patch({ joints: [{ bone: "jaw", flexion: 0, abduction: 0, twist: 0 }] }).warnings, undefined);
        assert.ok(Math.abs(turn() - shared) < 1e-9);
        // A mixture between the observed ends is reached.
        const mixed: IAutoMovieHumanSkinInstanceUpdateResult = instance.patch({
          joints: [{ bone: "jaw", flexion: limit / 4, abduction: 0, twist: 0 }],
          expressionWeights: { jawOpen: 0.75 },
        });
        assert.ok(mixed.success);
        assert.equal(mixed.warnings, undefined);
      }
      assert.deepEqual(a.partPositions("mouth.teeth.lower"), b.partPositions("mouth.teeth.lower"));
      assert.deepEqual(a.partPositions("mouth.tongue"), b.partPositions("mouth.tongue"));
    } finally {
      a.dispose();
      b.dispose();
    }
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
    assert.throws(() => Skin.encode(prepared, identity, 39), /budget/u);
    assert.throws(() => Skin.encode(prepared, identity, 40), /budget/u);
    assert.throws(() => Skin.encode(prepared, identity, bytes.length - 1), /budget/u);
    assert.throws(() => Skin.decode(bytes, identity, bytes.length - 1), /budget/u);
    assert.throws(() => Skin.decode(bytes, "sha256:" + "0".repeat(64), maximumBytes), /identity/u);
    const changed: Uint8Array = bytes.slice();
    changed[changed.length - 1] = changed[changed.length - 1]! ^ 1;
    assert.throws(() => Skin.decode(changed, identity, maximumBytes), /trailer/u);
    const marker: string = '"version":"';
    const at: number = Buffer.from(changed.buffer).indexOf(marker);
    assert.ok(at > 0);
    Buffer.from(changed.buffer).write(String(Skin.version - 1), at + marker.length);
    changed.set(createHash("sha256").update(changed.subarray(0, -32)).digest(), changed.length - 32);
    assert.throws(() => Skin.decode(changed, identity, maximumBytes), /version/u);
  });

  test("writes consecutive typed fields and refuses signed bad references and spans", (): void => {
    const raw: Buffer = Buffer.from(bytes);
    const start: number = 8 + Number(raw.readBigUInt64LE(0));
    assert.equal(start % 8, 0);
    assert.deepEqual(raw.subarray(-32), createHash("sha256").update(raw.subarray(0, -32)).digest());
    const text: string = raw.toString("utf8", 8, start);
    const header: IHumanSkinHeader = JSON.parse(text);
    const name: `coordinates.${number}` = Object.keys(header).find(
      (key: string): key is `coordinates.${number}` => /^coordinates\.\d+$/u.test(key),
    )!;
    const chart: IHumanSkinTensor = header[name]!;
    assert.equal(chart.dtype, "F64");
    assert.deepEqual(chart.shape, [prepared.coordinates.length]);
    const begin: number = chart.data_offsets[0]!;
    assert.equal(chart.data_offsets[1], begin + 8 * prepared.coordinates.length);
    assert.equal(raw.readDoubleLE(start + begin + 8 * 5), prepared.coordinates[5]);
    const reference: number = raw.indexOf(name, 8);
    assert.ok(reference > 8 && reference < start);
    raw[reference] = "x".charCodeAt(0);
    createHash("sha256").update(raw.subarray(0, -32)).digest().copy(raw, raw.length - 32);
    assert.throws(() => Skin.decode(raw, identity, maximumBytes), /tensor reference/u);
    chart.shape[0] = 0;
    raw.fill(32, 8, start);
    raw.write(JSON.stringify(header), 8);
    createHash("sha256").update(raw.subarray(0, -32)).digest().copy(raw, raw.length - 32);
    assert.throws(() => Skin.decode(raw, identity, maximumBytes), /bounds/u);
    assert.equal(verifyHumanArchive({ identity }, raw), false);
  });

  test("restores the corrective network's binding and refuses a damaged one", (): void => {
    const correctives: IAutoMovieMeshSkinCorrectives =
      prepared.bodyMesh.skin!.correctives!;
    const copy: IAutoMovieHumanPreparedSkin = Skin.decode(bytes, identity, maximumBytes);
    assert.deepEqual(copy.bodyMesh.skin!.correctives, correctives);
    // The network stays with the package and is restored from the template rather than copied into the archive.
    assert.deepEqual(copy.bodyMesh.skin!.correctives!.network, correctives.network);
    const start: number = 8 + Number(Buffer.from(bytes).readBigUInt64LE(0));
    const header: IHumanSkinHeader = JSON.parse(
      Buffer.from(bytes).toString("utf8", 8, start),
    );
    for (const [field, value, message] of [
      ["movedBits", 0, /do not match the body/u],
      ["followedVertices", 0xffff, /leave the template/u],
      ["followedShares", 0, /leave the template/u],
      ["rowLengths", 0, /influences do not match/u],
    ] as const) {
      const [key]: string[] = Object.keys(header).filter(
        (name: string): boolean => name.startsWith(`${field}.`),
      );
      const damaged: Buffer = Buffer.from(bytes);
      const tensor: IHumanSkinTensor = header[key as `${string}.${number}`]!;
      const at: number = start + tensor.data_offsets[0]!;
      const size: number = tensor.dtype === "U8" ? 1 : 2;
      for (let i: number = 0; i < 2; ++i)
        damaged.writeUIntLE(value, at + size * i, size);
      createHash("sha256").update(damaged.subarray(0, -32)).digest().copy(damaged, damaged.length - 32);
      assert.throws(() => Skin.decode(damaged, identity, maximumBytes), message);
    }
  });

  test("stores the tongue screening radii in palette order", (): void => {
    const tongue: IAutoMovieHumanPreparedSkinMouthPart = prepared.mouthMeshes.find(
      (part: IAutoMovieHumanPreparedSkinMouthPart): boolean => part.name === "mouth.tongue",
    )!;
    const raw: Buffer = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length);
    const start: number = 8 + Number(raw.readBigUInt64LE(0));
    const header: IHumanSkinHeader = JSON.parse(raw.toString("utf8", 8, start));
    const names: `radii.${number}`[] = Object.keys(header).filter(
      (key: string): key is `radii.${number}` => /^radii\.\d+$/u.test(key),
    );
    assert.equal(names.length, 1);
    const tensor: IHumanSkinTensor = header[names[0]!]!;
    const count: number = tongue.mesh.skin!.joints.length;
    assert.equal(tensor.dtype, "F64");
    assert.deepEqual(tensor.shape, [count]);
    const begin: number = tensor.data_offsets[0]!;
    assert.equal(tensor.data_offsets[1], begin + 8 * count);
    const wavelength: number = (dorsum - face.mouth.tongue.floor) / 1000;
    const frequency: number = (2 * Math.PI) / wavelength;
    for (let i: number = 0; i < count; ++i) {
      const radius: number = raw.readDoubleLE(start + begin + 8 * i);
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

  test("stores compact normalized weights, narrow indices, octahedral normals and compact colours", (): void => {
    const raw: Buffer = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length);
    const start: number = 8 + Number(raw.readBigUInt64LE(0));
    const header: IHumanSkinHeader = JSON.parse(raw.toString("utf8", 8, start));
    const entries: [string, IHumanSkinTensor][] = Object.entries(header).filter(
      ([key]: [string, unknown]): boolean => key !== "__metadata__",
    ) as [string, IHumanSkinTensor][];
    const weights: [string, IHumanSkinTensor][] = entries.filter(
      ([key]: [string, IHumanSkinTensor]): boolean => key.startsWith("weights."),
    );
    const boneIndices: [string, IHumanSkinTensor][] = entries.filter(
      ([key]: [string, IHumanSkinTensor]): boolean => key.startsWith("boneIndices."),
    );
    const indices: [string, IHumanSkinTensor][] = entries.filter(
      ([key]: [string, IHumanSkinTensor]): boolean => key.startsWith("indices."),
    );
    const normals: [string, IHumanSkinTensor][] = entries.filter(
      ([key]: [string, IHumanSkinTensor]): boolean => key.startsWith("normals."),
    );
    assert.ok(weights.length > 0);
    assert.ok(weights.every(([, t]: [string, IHumanSkinTensor]): boolean => t.dtype === "U16"));
    assert.ok(boneIndices.length > 0);
    assert.ok(boneIndices.every(([, t]: [string, IHumanSkinTensor]): boolean => t.dtype === "U8"));
    assert.ok(indices.length > 0);
    assert.ok(indices.every(([, t]: [string, IHumanSkinTensor]): boolean => t.dtype === "U16"));
    assert.ok(normals.length > 0);
    // Rest normals and short shapes keep 16-bit fields. Longer shapes go in whole steps.
    const steps: Set<string> = new Set(
      [...header.__metadata__.skin!.matchAll(/"tensor":"([^"]+)","encoding":"step-planes"/gu)].map(
        ([, name]: RegExpMatchArray): string => name!,
      ),
    );
    for (const [name, t] of normals)
      assert.equal(t.dtype, steps.has(name) ? "U8" : "I16", name);
    assert.ok(normals.some(([, t]: [string, IHumanSkinTensor]): boolean => t.dtype === "I16"));
    for (const key of ["positions.", "normals."])
      assert.ok([...steps].some((name: string): boolean => name.startsWith(key)), key);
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
    // Sparse non-white colours pack to far less than dense U8 or F32 while
    // round-tripping bit-identically.
    const tinted: IAutoMovieHumanPreparedSkin = {
      ...prepared,
      bodyMesh: {
        ...prepared.bodyMesh,
        colors: Array.from(
          { length: prepared.bodyMesh.positions.length },
          (_: unknown, i: number): number =>
            i < 3 ? Math.fround(Math.round(0.5 * 255) / 255) : 1,
        ),
      },
    };
    const tintedBytes: Uint8Array = Skin.encode(tinted, identity, maximumBytes);
    const tintedStart: number =
      8 + Number(Buffer.from(tintedBytes).readBigUInt64LE(0));
    const tintedHeader: IHumanSkinHeader = JSON.parse(
      Buffer.from(tintedBytes).toString("utf8", 8, tintedStart),
    );
    const colorKey: `colors.${number}` = Object.keys(tintedHeader).find(
      (key: string): key is `colors.${number}` => /^colors\.\d+$/u.test(key),
    )!;
    assert.equal(tintedHeader[colorKey]!.dtype, "U8");
    assert.equal(tintedHeader[colorKey]!.shape[0], 8);
    const restoredTinted: IAutoMovieHumanPreparedSkin = Skin.decode(
      tintedBytes,
      identity,
      tintedBytes.length,
    );
    assert.deepEqual(restoredTinted.bodyMesh.colors, tinted.bodyMesh.colors);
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
      /expected 32/u,
    );
    assert.throws(
      (): IAutoMovieHumanPreparedSkin =>
        Skin.decode(customBytes, identity, maximumBytes, {
          digest: (): Uint8Array => new Uint8Array(16),
        }),
      /expected 32/u,
    );
  });
});
