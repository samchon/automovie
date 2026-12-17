import assert from "node:assert/strict";

import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieLoftSectionFrame,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieViewAxis,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieHumanParametricShape } from "../../skeleton/body/AutoMovieHumanParametricShape";
import { humanSegmentFrameMirror } from "../kinematics/segment-frame/humanSegmentFrameMirror";
import { humanNativeScaleProfileCreate } from "../shape-curves/native-scale-profile/humanNativeScaleProfileCreate";
import { attachPreparedMeshBuffers } from "../skin-rig/archive/attachPreparedMeshBuffers";
import { deriveHumanJawRig } from "../skin-rig/deriveHumanJawRig";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import type { IHumanModeAOwnerSpec } from "./IHumanModeAOwnerSpec";
import type { IHumanModeBBasis } from "./IHumanModeBBasis";
import type { IHumanParametricShapeDiagnostics } from "./IHumanParametricShapeDiagnostics";
import type { IHumanParametricShapeEvaluator } from "./IHumanParametricShapeEvaluator";
import type { IHumanParametricShapeFrame } from "./IHumanParametricShapeFrame";
import type { IHumanParametricShapePrepareDiagnostics } from "./IHumanParametricShapePrepareDiagnostics";
import { computeHumanAreaWeightedNormals } from "./computeHumanAreaWeightedNormals";

test("live bilateral edits keep each measured forearm and recover the neutral bind", () => {
  const baseFrames = createHumanSkinTubeFrames();
  const baseLeftFrames = new Map(
    [...baseFrames].map(([key, frame]) => [key, humanSegmentFrameMirror(frame)] as const),
  );
  baseLeftFrames.set("hand", { ...baseLeftFrames.get("hand")!, origin: [110, 940, -400] });
  const jaw = deriveHumanJawRig(baseFrames.get("eye")!.origin, createHumanSkinTubeFace().mouth);
  const session = AutoMovieHumanParametricShape.prepare({
    master: buildThreeZoneTube(),
    skeleton: { baseFrames, baseLeftFrames, jaw },
  });
  const neutral = session.evaluate({});
  const leftFrames = new Map(baseLeftFrames);
  leftFrames.set("hand", { ...leftFrames.get("hand")!, origin: [150, 920, -410] });
  const edited = session.evaluate({ leftFrames });
  assert.equal(edited.identity, false);
  assert.deepEqual(edited.restTransforms!.rightHand, neutral.restTransforms!.rightHand);
  assert.notDeepEqual(edited.restFrames!.leftLowerArm, neutral.restFrames!.leftLowerArm);
  const span = (state: IHumanParametricShapeFrame): number => {
    const { x, y, z } = state.restTransforms!.leftHand!.translation;
    return 1000 * Math.hypot(x, y, z);
  };
  assert.ok(Math.abs(span(neutral) - Math.hypot(110, 160, 110)) < 1e-10);
  assert.ok(Math.abs(span(edited) - Math.hypot(150, 180, 120)) < 1e-10);
  const standalone = AutoMovieHumanParametricShape.syncSkeleton(
    baseFrames, jaw, baseFrames, undefined, leftFrames,
  );
  assert.deepEqual(standalone.restTransforms, edited.restTransforms);
  const right = new Map(baseFrames);
  right.set("hand", { ...right.get("hand")!, origin: [145, 920, 408] });
  const independent = session.evaluate({ skeletonFrames: right });
  assert.notDeepEqual(independent.restTransforms!.rightHand, neutral.restTransforms!.rightHand);
  assert.equal(span(independent), span(neutral));
  const restored = session.evaluate({ leftFrames: baseLeftFrames });
  assert.equal(restored.identity, true);
  assert.equal(restored.restTransforms, neutral.restTransforms);
  assert.deepEqual(session.evaluate({ leftFrames }).restTransforms, edited.restTransforms);
});

/** Straight vertical synthetic axis along +Y in millimetres. */
function verticalAxis(originMm: readonly [number, number, number]): IAutoMovieViewAxis.IAxis {
  return {
    at: (station: number): IAutoMovieLoftSectionFrame => ({
      origin: [originMm[0], originMm[1] + station, originMm[2]],
      u: [1, 0, 0],
      v: [0, 0, 1],
    }),
  };
}

/**
 * Build a synthetic three-zone closed tube (wall-lower -> port-band -> wall-upper)
 * sharing boundary rings so Mode A serves both walls and the C2 quintic Hermite
 * port-band blender bridges the middle zone smoothly.
 */
function buildThreeZoneTube(): {
  positions: Float64Array;
  normals: Float64Array;
  indices: Uint32Array;
  coordinates: Float64Array;
  owners: readonly string[];
  lowerAxis: IAutoMovieViewAxis.IAxis;
  upperAxis: IAutoMovieViewAxis.IAxis;
} {
  const sides: number = 8;
  const rings: number = 9; // rings 0..2 wall-lower, 3..5 port-band, 6..8 wall-upper
  const radiusMm: number = 80;
  const stepMm: number = 50;
  const lowerAxis: IAutoMovieViewAxis.IAxis = verticalAxis([0, 0, 0]);
  const upperAxis: IAutoMovieViewAxis.IAxis = verticalAxis([0, 300, 0]);

  const positions: Float64Array = new Float64Array(rings * sides * 3);
  const coordinates: Float64Array = new Float64Array(rings * sides * 3);
  for (let r: number = 0; r < rings; ++r) {
    const owner: number = r <= 2 ? 0 : r <= 5 ? 1 : 2;
    const normalized: number =
      owner === 0 ? r / 2 : owner === 1 ? (r - 3) / 2 : (r - 6) / 2;
    const yMm: number = r * stepMm;
    for (let s: number = 0; s < sides; ++s) {
      const phi: number = (2 * Math.PI * s) / sides;
      const v: number = r * sides + s;
      positions[3 * v] = (radiusMm * Math.cos(phi)) / 1000;
      positions[3 * v + 1] = yMm / 1000;
      positions[3 * v + 2] = (radiusMm * Math.sin(phi)) / 1000;
      coordinates[3 * v] = owner;
      coordinates[3 * v + 1] = normalized;
      coordinates[3 * v + 2] = phi;
    }
  }
  const idx: number[] = [];
  for (let r: number = 0; r + 1 < rings; ++r) {
    for (let s: number = 0; s < sides; ++s) {
      const a: number = r * sides + s;
      const b: number = r * sides + ((s + 1) % sides);
      const c: number = a + sides;
      const d: number = b + sides;
      idx.push(a, c, b, b, c, d);
    }
  }
  const indices: Uint32Array = new Uint32Array(idx);
  const normals: Float64Array = new Float64Array(positions.length);
  computeHumanAreaWeightedNormals(positions, indices, normals);
  return {
    positions,
    normals,
    indices,
    coordinates,
    owners: ["wall-lower", "port-band", "wall-upper"],
    lowerAxis,
    upperAxis,
  };
}

describe("AutoMovieHumanParametricShape unified evaluator (#5154)", () => {
  test("preserves exact neutral identity, bridges port bands with C2 Hermite smoothness and transports morphs", () => {
    const tube = buildThreeZoneTube();
    const modeAOwners: Map<string, IHumanModeAOwnerSpec> = new Map([
      [
        "wall-lower",
        { reference: tube.lowerAxis, domain: { minimum: 0, maximum: 100 } },
      ],
      [
        "wall-upper",
        { reference: tube.upperAxis, domain: { minimum: 0, maximum: 100 } },
      ],
    ]);
    const modeBBasis: IHumanModeBBasis = {
      vertexCount: tube.positions.length / 3,
      entries: [
        {
          name: "crestBulge",
          indices: new Uint32Array([0, 1, 2, 3, 4, 5, 6, 7]),
          deltas: new Float32Array(
            Array.from({ length: 8 }, (_: unknown, s: number): number[] => {
              const phi: number = (2 * Math.PI * s) / 8;
              return [0.01 * Math.cos(phi), 0, 0.01 * Math.sin(phi)];
            }).flat(),
          ),
        },
      ],
    };

    const targetIndices: number[] = [56, 57, 58, 59, 60, 61, 62, 63]; // ring 7 on wall-upper
    const targetDeltas: number[] = targetIndices.flatMap((v: number): number[] => [
      0.005 * tube.normals[3 * v]!,
      0.002,
      0.005 * tube.normals[3 * v + 2]!,
    ]);

    const session: IHumanParametricShapeEvaluator =
      AutoMovieHumanParametricShape.prepare({
        master: {
          positions: tube.positions,
          normals: tube.normals,
          indices: tube.indices,
          coordinates: tube.coordinates,
          owners: tube.owners,
          targets: [
            {
              name: "smile",
              indices: targetIndices,
              positions: targetDeltas,
              normals: null,
            },
          ],
        },
        modeAOwners,
        modeBBasis,
      });

    // 1. Empty request triggers bit-exact zero-field identity.
    const neutral: IHumanParametricShapeFrame = session.evaluate({});
    assert.equal(neutral.identity, true);
    for (let i: number = 0; i < tube.positions.length; ++i) {
      assert.equal(Object.is(neutral.positions[i], tube.positions[i]), true);
      assert.equal(Object.is(neutral.normals[i], tube.normals[i]), true);
    }
    assert.ok(neutral.morphDeltas !== undefined);
    assert.equal(neutral.morphDeltas.length, 1);

    // 2. Mode A lifts wall-upper by +0.06 m and scales its radius by 1.25x,
    //    while wall-lower stays fixed: port-band rings 3, 4, 5 must interpolate
    //    strictly monotonically between 0 and +0.06 m with zero seam jump.
    const liftedUpper: IAutoMovieViewAxis.IAxis = verticalAxis([0, 360, 0]);
    const unity = humanNativeScaleProfileCreate([[0, [1, 1]]]);
    const widened = humanNativeScaleProfileCreate([[0, [1.25, 1.25]]]);

    const edited: IHumanParametricShapeFrame = session.evaluate({
      modeA: {
        owners: new Map([
          ["wall-lower", { axis: tube.lowerAxis, scale: unity }],
          ["wall-upper", { axis: liftedUpper, scale: widened }],
        ]),
      },
      modeB: { crestBulge: 0.5 },
    });
    assert.equal(edited.identity, false);

    // Ring 0 received Mode B bulge (+0.005 m radially).
    assert.ok(Math.abs(edited.positions[0]! - 0.085) < 1e-6);
    // Ring 6 (first ring of wall-upper) lifted by +0.06 m and widened to 0.10 m.
    const ring6: number = 6 * 8;
    assert.ok(Math.abs(edited.positions[3 * ring6]! - 0.1) < 1e-6);
    assert.ok(Math.abs(edited.positions[3 * ring6 + 1]! - 0.36) < 1e-6);
    // Port-band rings 3, 4, 5 transition strictly monotonically in Y shift.
    const dy3: number =
      edited.positions[3 * (3 * 8) + 1]! - tube.positions[3 * (3 * 8) + 1]!;
    const dy4: number =
      edited.positions[3 * (4 * 8) + 1]! - tube.positions[3 * (4 * 8) + 1]!;
    const dy5: number =
      edited.positions[3 * (5 * 8) + 1]! - tube.positions[3 * (5 * 8) + 1]!;
    assert.ok(dy3 > 0 && dy3 < dy4 && dy4 < dy5 && dy5 < 0.06);
    // Mid-band ring 4 sits equidistant between rings 2 and 6 -> exact 0.5 weight -> +0.03 m shift.
    assert.ok(Math.abs(dy4 - 0.03) < 1e-6);

    // Transported morph deltas on widened ring 7 scale tangentially/radially with wall-upper.
    const smileDelta = edited.morphDeltas![0]!;
    assert.ok(smileDelta.positions[0]! > targetDeltas[0]! * 1.05);

    // 3. Repeated interactive slider calls reuse exact typed-array buffers (zero steady-state allocs).
    const firstPositionsRef: Float64Array = edited.positions;
    const firstNormalsRef: Float64Array = edited.normals;
    const firstDeltaRef: Float32Array = smileDelta.positions;
    const saved: Float64Array = edited.positions.slice();
    assert.throws(() => session.evaluate({ modeB: { missing: 1 } }), /missing/);
    assert.deepEqual(edited.positions, saved);
    const savedNormals: Float64Array = edited.normals.slice();
    const savedMorph: Float32Array = firstDeltaRef.slice();
    for (const modeB of [{ crestBulge: NaN }, new Map([["crestBulge", Infinity]])])
      assert.throws(() => session.evaluate({ modeB }), /finite/);
    assert.throws(() => session.evaluate({
      onDiagnostics(): never { throw new Error("rejected frame"); },
    }), /rejected frame/);
    assert.deepEqual(edited.positions, saved);
    assert.deepEqual(edited.normals, savedNormals);
    assert.deepEqual(firstDeltaRef, savedMorph);
    assert.equal(session.evaluate({}).identity, true);
    assert.deepEqual(edited.positions, Float64Array.from(tube.positions));
    for (let step: number = 0; step < 100; ++step) {
      const f: IHumanParametricShapeFrame = session.evaluate({
        modeB: { crestBulge: step / 100 },
      });
      assert.strictEqual(f.positions, firstPositionsRef);
      assert.strictEqual(f.normals, firstNormalsRef);
      assert.strictEqual(f.morphDeltas![0]!.positions, firstDeltaRef);
    }
  });

  test("refuses unconfigured modes cleanly", () => {
    const tube = buildThreeZoneTube();
    const bare: IHumanParametricShapeEvaluator =
      AutoMovieHumanParametricShape.prepare({
        master: {
          positions: tube.positions,
          normals: tube.normals,
          indices: tube.indices,
          coordinates: tube.coordinates,
          owners: tube.owners,
        },
      });
    assert.throws(
      () => bare.evaluate({ modeA: { owners: new Map() } }),
      /no Mode-A/,
    );
    assert.throws(() => bare.evaluate({ modeB: {} }), /no Mode-B/);
  });

  test("masterFromPreparedSkin reads attached typed buffers without triggering lazy-boxing getters", () => {
    const tube = buildThreeZoneTube();
    const posF32: Float32Array = Float32Array.from(tube.positions);
    const normF32: Float32Array = Float32Array.from(tube.normals);
    const idxU16: Uint16Array = Uint16Array.from(tube.indices);

    let getterCalls: number = 0;
    const mesh: IAutoMovieMesh = {
      positions: [],
      normals: [],
      uvs: null,
      indices: [],
      skin: null,
    };
    Object.defineProperties(mesh, {
      positions: {
        enumerable: true,
        get(): number[] {
          getterCalls += 1;
          throw new Error("positions lazy-boxing getter must not fire");
        },
      },
      normals: {
        enumerable: true,
        get(): number[] {
          getterCalls += 1;
          throw new Error("normals lazy-boxing getter must not fire");
        },
      },
      indices: {
        enumerable: true,
        get(): number[] {
          getterCalls += 1;
          throw new Error("indices lazy-boxing getter must not fire");
        },
      },
    });
    attachPreparedMeshBuffers(mesh, {
      positions: posF32,
      normals: normF32,
      indices: idxU16,
    });

    const fakeSkin = {
      bodyMesh: mesh,
      coordinates: tube.coordinates,
      owners: tube.owners,
    } as unknown as IAutoMovieHumanPreparedSkin;

    const master = AutoMovieHumanParametricShape.masterFromPreparedSkin(fakeSkin);
    assert.equal(getterCalls, 0);
    assert.strictEqual(master.positions, posF32);
    assert.strictEqual(master.normals, normF32);
    assert.strictEqual(master.indices, idxU16);

    const session: IHumanParametricShapeEvaluator =
      AutoMovieHumanParametricShape.prepare({ master });
    assert.equal(getterCalls, 0);
    assert.equal(session.vertexCount, tube.positions.length / 3);
    const neutral: IHumanParametricShapeFrame = session.evaluate({});
    assert.equal(neutral.identity, true);
  });

  test("preserves disjoint sparse morph position/normal supports under anisotropic edit and restores bit-exact neutral return", () => {
    const tube = buildThreeZoneTube();
    const modeAOwners: Map<string, IHumanModeAOwnerSpec> = new Map([
      [
        "wall-lower",
        { reference: tube.lowerAxis, domain: { minimum: 0, maximum: 100 } },
      ],
      [
        "wall-upper",
        { reference: tube.upperAxis, domain: { minimum: 0, maximum: 100 } },
      ],
    ]);
    // Vertex 56 carries position-only support; vertex 57 carries normal-only support.
    const posOnlyVertex: number = 56;
    const normOnlyVertex: number = 57;
    const neutralTargetPos: number[] = [
      0.008 * tube.normals[3 * posOnlyVertex]!,
      0.003,
      0.008 * tube.normals[3 * posOnlyVertex + 2]!,
      0,
      0,
      0,
    ];
    const neutralTargetNorm: number[] = [
      0,
      0,
      0,
      0.12 * tube.normals[3 * normOnlyVertex + 2]!,
      0.15,
      -0.12 * tube.normals[3 * normOnlyVertex]!,
    ];

    const session: IHumanParametricShapeEvaluator =
      AutoMovieHumanParametricShape.prepare({
        master: {
          positions: tube.positions,
          normals: tube.normals,
          indices: tube.indices,
          coordinates: tube.coordinates,
          owners: tube.owners,
          targets: [
            {
              name: "disjointSupport",
              indices: [posOnlyVertex, normOnlyVertex],
              positions: neutralTargetPos,
              normals: neutralTargetNorm,
            },
          ],
        },
        modeAOwners,
      });

    const liftedUpper: IAutoMovieViewAxis.IAxis = verticalAxis([0, 350, 0]);
    const unity = humanNativeScaleProfileCreate([[0, [1, 1]]]);
    const anisotropic = humanNativeScaleProfileCreate([[0, [1.4, 0.85]]]);

    const edited: IHumanParametricShapeFrame = session.evaluate({
      modeA: {
        owners: new Map([
          ["wall-lower", { axis: tube.lowerAxis, scale: unity }],
          ["wall-upper", { axis: liftedUpper, scale: anisotropic }],
        ]),
      },
    });
    assert.equal(edited.identity, false);
    const delta = edited.morphDeltas![0]!;
    assert.ok(delta.normals !== null);
    // Position-only vertex stays strictly zero in normals; normal-only vertex stays strictly zero in positions.
    assert.equal(delta.normals[0], 0);
    assert.equal(delta.normals[1], 0);
    assert.equal(delta.normals[2], 0);
    assert.equal(delta.positions[3], 0);
    assert.equal(delta.positions[4], 0);
    assert.equal(delta.positions[5], 0);
    // Active channels transported with nonzero deformation.
    assert.ok(
      Math.hypot(delta.positions[0]!, delta.positions[1]!, delta.positions[2]!) >
        0,
    );
    assert.ok(
      Math.hypot(delta.normals[3]!, delta.normals[4]!, delta.normals[5]!) > 0,
    );

    // Returning to neutral after an edited frame restores bit-exact master buffers.
    const restored: IHumanParametricShapeFrame = session.evaluate({});
    assert.equal(restored.identity, true);
    for (let i: number = 0; i < tube.positions.length; ++i) {
      assert.equal(Object.is(restored.positions[i], tube.positions[i]), true);
      assert.equal(Object.is(restored.normals[i], tube.normals[i]), true);
    }
    const restoredDelta = restored.morphDeltas![0]!;
    assert.ok(restoredDelta.normals !== null);
    for (let i: number = 0; i < neutralTargetPos.length; ++i) {
      assert.equal(
        Object.is(restoredDelta.positions[i], Math.fround(neutralTargetPos[i]!)),
        true,
      );
      assert.equal(
        Object.is(restoredDelta.normals[i], Math.fround(neutralTargetNorm[i]!)),
        true,
      );
    }
  });

  test("emits deterministic prepare and evaluate work counters across neutral, partial-verbatim Mode-A, Mode-B and neutral-return frames", (): void => {
    const tube: ReturnType<typeof buildThreeZoneTube> = buildThreeZoneTube();
    const modeAOwners: Map<string, IHumanModeAOwnerSpec> = new Map([
      [
        "wall-lower",
        { reference: tube.lowerAxis, domain: { minimum: 0, maximum: 100 } },
      ],
      [
        "wall-upper",
        {
          reference: tube.upperAxis,
          searchDomain: { minimum: -50, maximum: 150 },
        },
      ],
    ]);
    const modeBBasis: IHumanModeBBasis = {
      vertexCount: tube.positions.length / 3,
      entries: [
        {
          name: "compA",
          indices: new Uint32Array([0, 1]),
          deltas: new Float32Array([0.004, 0, 0, -0.004, 0, 0]),
        },
        {
          name: "compB",
          indices: new Uint32Array([8, 9]),
          deltas: new Float32Array([0, 0.005, 0, 0, -0.005, 0]),
        },
      ],
    };

    const prepareEvents: IHumanParametricShapePrepareDiagnostics[] = [];
    const session: IHumanParametricShapeEvaluator =
      AutoMovieHumanParametricShape.prepare({
        master: {
          positions: tube.positions,
          normals: tube.normals,
          indices: tube.indices,
          coordinates: tube.coordinates,
          owners: tube.owners,
          targets: [
            {
              name: "browRaise",
              indices: [56, 60],
              positions: [0, 0.01, 0, 0, 0.01, 0],
              normals: null,
            },
          ],
        },
        modeAOwners,
        modeBBasis,
        onPrepareDiagnostics: (
          d: IHumanParametricShapePrepareDiagnostics,
        ): void => {
          prepareEvents.push(d);
        },
      });

    assert.equal(prepareEvents.length, 1);
    const prep: IHumanParametricShapePrepareDiagnostics = prepareEvents[0]!;
    assert.equal(prep.vertexCount, 72);
    assert.equal(prep.triangleCount, 128);
    assert.equal(prep.modeAOwnerCount, 2);
    assert.equal(prep.modeACoveredVertices, 48);
    assert.equal(prep.modeAUniqueStations, 6);
    assert.equal(prep.modeARecoveredDomains, 1);
    assert.equal(prep.portBandBridgedVertices, 24);
    assert.equal(prep.modeBComponentCount, 2);
    assert.equal(prep.morphTargetCount, 1);
    assert.equal(prep.morphActiveVertices, 2);
    assert.equal(prep.morphTotalEntries, 2);

    const frameEvents: IHumanParametricShapeDiagnostics[] = [];
    const collect: (d: IHumanParametricShapeDiagnostics) => void = (
      d: IHumanParametricShapeDiagnostics,
    ): void => {
      frameEvents.push(d);
    };

    // 1. Neutral identity frame performs zero active Mode-A, port-band, Mode-B, normal or morph work.
    session.evaluate({ onDiagnostics: collect });
    const neutralDiag: IHumanParametricShapeDiagnostics = frameEvents[0]!;
    assert.equal(neutralDiag.identity, true);
    assert.equal(neutralDiag.shapeChanged, false);
    assert.equal(neutralDiag.skeletonChanged, false);
    assert.equal(neutralDiag.nativeAdapted, false);
    assert.equal(neutralDiag.modeAOwnersEvaluated, 0);
    assert.equal(neutralDiag.modeAOwnersVerbatim, 0);
    assert.equal(neutralDiag.modeAStationsEvaluated, 0);
    assert.equal(neutralDiag.modeAVerticesWritten, 0);
    assert.equal(neutralDiag.portBandVerticesBlended, 0);
    assert.equal(neutralDiag.modeBComponentsActive, 0);
    assert.equal(neutralDiag.normalTrianglesAccumulated, 0);
    assert.equal(neutralDiag.normalVerticesNormalized, 0);
    assert.equal(neutralDiag.morphActiveVerticesEvaluated, 0);
    assert.equal(neutralDiag.morphTargetsReconstructed, 0);
    assert.equal(neutralDiag.morphEntriesReconstructed, 0);
    assert.equal(neutralDiag.skeletonResynced, false);

    // 2. Partial-verbatim Mode-A edit + 1 active Mode-B component reports exact stage counters.
    const liftedUpper: IAutoMovieViewAxis.IAxis = verticalAxis([0, 340, 0]);
    const unity: ReturnType<typeof humanNativeScaleProfileCreate> =
      humanNativeScaleProfileCreate([[0, [1, 1]]]);
    const widened: ReturnType<typeof humanNativeScaleProfileCreate> =
      humanNativeScaleProfileCreate([[0, [1.25, 1.1]]]);
    session.evaluate({
      modeA: {
        owners: new Map([
          ["wall-lower", { axis: tube.lowerAxis, scale: unity }],
          ["wall-upper", { axis: liftedUpper, scale: widened }],
        ]),
      },
      modeB: { compA: 0.5, compB: 0 },
      onDiagnostics: collect,
    });
    const editedDiag: IHumanParametricShapeDiagnostics = frameEvents[1]!;
    assert.equal(editedDiag.identity, false);
    assert.equal(editedDiag.shapeChanged, true);
    assert.equal(editedDiag.skeletonChanged, false);
    assert.equal(editedDiag.modeAOwnersEvaluated, 1);
    assert.equal(editedDiag.modeAOwnersVerbatim, 1);
    assert.equal(editedDiag.modeAStationsEvaluated, 3);
    assert.equal(editedDiag.modeAVerticesWritten, 24);
    assert.equal(editedDiag.portBandVerticesBlended, 24);
    assert.equal(editedDiag.modeBComponentsActive, 1);
    assert.equal(editedDiag.normalTrianglesAccumulated, 128);
    assert.equal(editedDiag.normalVerticesNormalized, 72);
    assert.equal(editedDiag.morphActiveVerticesEvaluated, 2);
    assert.equal(editedDiag.morphTargetsReconstructed, 1);
    assert.equal(editedDiag.morphEntriesReconstructed, 2);
    assert.equal(editedDiag.skeletonResynced, false);

    // 3. Returning to neutral restores zero active work counters.
    session.evaluate({ onDiagnostics: collect });
    const returnedDiag: IHumanParametricShapeDiagnostics = frameEvents[2]!;
    assert.equal(returnedDiag.identity, true);
    assert.equal(returnedDiag.modeAOwnersEvaluated, 0);
    assert.equal(returnedDiag.modeAStationsEvaluated, 0);
    assert.equal(returnedDiag.modeAVerticesWritten, 0);
    assert.equal(returnedDiag.portBandVerticesBlended, 0);
    assert.equal(returnedDiag.modeBComponentsActive, 0);
    assert.equal(returnedDiag.normalTrianglesAccumulated, 0);
    assert.equal(returnedDiag.morphActiveVerticesEvaluated, 0);
    assert.equal(returnedDiag.morphEntriesReconstructed, 0);
  });

  test("maintains bit-exact parity against full recomputation while skipping untouched owners, normals, morph targets and repeated neutral work", (): void => {
    const sides: number = 8;
    const rings: number = 16; // rings 0..4 wall-lower, 5..10 port-band, 11..15 wall-upper
    const vertexCount: number = rings * sides;
    const radiusMm: number = 80;
    const stepMm: number = 40;
    const lowerAxis: IAutoMovieViewAxis.IAxis = verticalAxis([0, 0, 0]);
    const upperAxis: IAutoMovieViewAxis.IAxis = verticalAxis([0, 440, 0]);

    const positions: Float64Array = new Float64Array(vertexCount * 3);
    const coordinates: Float64Array = new Float64Array(vertexCount * 3);
    for (let r: number = 0; r < rings; ++r) {
      const owner: number = r <= 4 ? 0 : r <= 10 ? 1 : 2;
      const normalized: number =
        owner === 0 ? r / 4 : owner === 1 ? (r - 5) / 5 : (r - 11) / 4;
      const yMm: number = r * stepMm;
      for (let s: number = 0; s < sides; ++s) {
        const phi: number = (2 * Math.PI * s) / sides;
        const v: number = r * sides + s;
        positions[3 * v] = (radiusMm * Math.cos(phi)) / 1000;
        positions[3 * v + 1] = yMm / 1000;
        positions[3 * v + 2] = (radiusMm * Math.sin(phi)) / 1000;
        coordinates[3 * v] = owner;
        coordinates[3 * v + 1] = normalized;
        coordinates[3 * v + 2] = phi;
      }
    }
    const idx: number[] = [];
    for (let r: number = 0; r + 1 < rings; ++r) {
      for (let s: number = 0; s < sides; ++s) {
        const a: number = r * sides + s;
        const b: number = r * sides + ((s + 1) % sides);
        const c: number = a + sides;
        const d: number = b + sides;
        idx.push(a, c, b, b, c, d);
      }
    }
    const indices: Uint32Array = new Uint32Array(idx);
    const normals: Float64Array = new Float64Array(positions.length);
    computeHumanAreaWeightedNormals(positions, indices, normals);

    const owners: readonly string[] = ["wall-lower", "port-band", "wall-upper"];
    const modeAOwners: Map<string, IHumanModeAOwnerSpec> = new Map([
      [
        "wall-lower",
        { reference: lowerAxis, domain: { minimum: 0, maximum: 160 } },
      ],
      [
        "wall-upper",
        { reference: upperAxis, domain: { minimum: 0, maximum: 160 } },
      ],
    ]);
    const modeBBasis: IHumanModeBBasis = {
      vertexCount,
      entries: [
        {
          name: "upperNudge",
          indices: new Uint32Array([120, 121]),
          deltas: new Float32Array([0.008, 0.002, 0, -0.004, 0.003, 0.005]),
        },
        {
          name: "lowerNudge",
          indices: new Uint32Array([0, 1]),
          deltas: new Float32Array([0.006, 0, -0.003, -0.005, 0.001, 0.004]),
        },
      ],
    };
    const targets: readonly IAutoMovieMeshMorphTarget[] = [
      {
        name: "lowerTarget",
        indices: [0, 1],
        positions: [0.005, 0.002, -0, -0.003, 0.004, 0.001],
        normals: null,
      },
      {
        name: "upperTarget",
        indices: [120, 121],
        positions: [0.004, 0.006, -0.002, 0.002, -0.005, 0.003],
        normals: null,
      },
    ];

    const session: IHumanParametricShapeEvaluator =
      AutoMovieHumanParametricShape.prepare({
        master: { positions, normals, indices, coordinates, owners, targets },
        modeAOwners,
        modeBBasis,
      });

    const checkBitExactNormals: (frame: IHumanParametricShapeFrame) => void = (
      frame: IHumanParametricShapeFrame,
    ): void => {
      const refNormals: Float64Array = new Float64Array(positions.length);
      computeHumanAreaWeightedNormals(frame.positions, indices, refNormals);
      for (let i: number = 0; i < refNormals.length; ++i)
        assert.equal(Object.is(frame.normals[i], refNormals[i]), true);
    };

    const evaluateFresh: (
      req: Parameters<IHumanParametricShapeEvaluator["evaluate"]>[0],
    ) => IHumanParametricShapeFrame = (
      req: Parameters<IHumanParametricShapeEvaluator["evaluate"]>[0],
    ): IHumanParametricShapeFrame => {
      const fresh: IHumanParametricShapeEvaluator =
        AutoMovieHumanParametricShape.prepare({
          master: { positions, normals, indices, coordinates, owners, targets },
          modeAOwners,
          modeBBasis,
        });
      return fresh.evaluate(req);
    };

    const assertMatchesFresh: (
      actual: IHumanParametricShapeFrame,
      expected: IHumanParametricShapeFrame,
    ) => void = (
      actual: IHumanParametricShapeFrame,
      expected: IHumanParametricShapeFrame,
    ): void => {
      assert.equal(actual.identity, expected.identity);
      for (let i: number = 0; i < positions.length; ++i) {
        assert.equal(Object.is(actual.positions[i], expected.positions[i]), true);
        assert.equal(Object.is(actual.normals[i], expected.normals[i]), true);
      }
      assert.equal(actual.morphDeltas!.length, expected.morphDeltas!.length);
      for (let t: number = 0; t < actual.morphDeltas!.length; ++t) {
        const aDelta: Float32Array = actual.morphDeltas![t]!.positions;
        const eDelta: Float32Array = expected.morphDeltas![t]!.positions;
        for (let k: number = 0; k < aDelta.length; ++k)
          assert.equal(Object.is(aDelta[k], eDelta[k]), true);
      }
    };

    let lastDiag: IHumanParametricShapeDiagnostics | undefined;
    const capture: (d: IHumanParametricShapeDiagnostics) => void = (
      d: IHumanParametricShapeDiagnostics,
    ): void => {
      lastDiag = d;
    };

    // Step 1: initial neutral
    const step1: IHumanParametricShapeFrame = session.evaluate({
      onDiagnostics: capture,
    });
    assert.equal(step1.identity, true);
    assert.equal(lastDiag!.normalVerticesNormalized, 0);
    assert.equal(lastDiag!.morphActiveVerticesEvaluated, 0);
    assert.equal(lastDiag!.morphTargetsReconstructed, 0);

    // Step 2: sparse 2-vertex Mode-B edit on ring 15 skips untouched normals & lowerTarget
    const req2: Parameters<IHumanParametricShapeEvaluator["evaluate"]>[0] = {
      modeB: { upperNudge: 1.0 },
    };
    const step2: IHumanParametricShapeFrame = session.evaluate({
      ...req2,
      onDiagnostics: capture,
    });
    checkBitExactNormals(step2);
    assertMatchesFresh(step2, evaluateFresh(req2));
    assert.ok(
      lastDiag!.normalVerticesNormalized > 0 &&
        lastDiag!.normalVerticesNormalized < vertexCount,
    );
    assert.equal(lastDiag!.morphActiveVerticesEvaluated, 2);
    assert.equal(lastDiag!.morphTargetsReconstructed, 1);

    // Refusing a second candidate must preserve the untouched target's
    // original bits, even when the first failure invalidated scratch normals.
    const published: IHumanParametricShapeFrame = evaluateFresh(req2);
    assert.throws(() => session.evaluate({ modeB: { missing: 1 } }), /missing/);
    assert.throws(() => session.evaluate({
      modeB: { lowerNudge: 1 },
      onDiagnostics(): never { throw new Error("refused candidate"); },
    }), /refused candidate/);
    assertMatchesFresh(step2, published);

    // Step 3: partial Mode-A edit on wall-upper (wall-lower verbatim)
    const liftedUpper: IAutoMovieViewAxis.IAxis = verticalAxis([0, 480, 0]);
    const unity: ReturnType<typeof humanNativeScaleProfileCreate> =
      humanNativeScaleProfileCreate([[0, [1, 1]]]);
    const scaled: ReturnType<typeof humanNativeScaleProfileCreate> =
      humanNativeScaleProfileCreate([[0, [1.2, 0.9]]]);
    const req3: Parameters<IHumanParametricShapeEvaluator["evaluate"]>[0] = {
      modeA: {
        owners: new Map([
          ["wall-lower", { axis: lowerAxis, scale: unity }],
          ["wall-upper", { axis: liftedUpper, scale: scaled }],
        ]),
      },
    };
    const step3: IHumanParametricShapeFrame = session.evaluate({
      ...req3,
      onDiagnostics: capture,
    });
    checkBitExactNormals(step3);
    assertMatchesFresh(step3, evaluateFresh(req3));
    assert.equal(lastDiag!.modeAOwnersEvaluated, 1);
    assert.equal(lastDiag!.modeAOwnersVerbatim, 1);

    // Step 4: switch to sparse Mode-B edit on lowerTarget (restores upperTarget to neutral!)
    const req4: Parameters<IHumanParametricShapeEvaluator["evaluate"]>[0] = {
      modeB: { lowerNudge: 0.75 },
    };
    const step4: IHumanParametricShapeFrame = session.evaluate({
      ...req4,
      onDiagnostics: capture,
    });
    checkBitExactNormals(step4);
    assertMatchesFresh(step4, evaluateFresh(req4));
    assert.ok(lastDiag!.normalVerticesNormalized < vertexCount);
    assert.equal(lastDiag!.morphActiveVerticesEvaluated, 2);
    assert.equal(lastDiag!.morphTargetsReconstructed, 1);

    // Step 5: return to neutral restores all positions, normals, and targets bit-identically
    const step5: IHumanParametricShapeFrame = session.evaluate({
      onDiagnostics: capture,
    });
    assertMatchesFresh(step5, evaluateFresh({}));
    assert.equal(lastDiag!.normalVerticesNormalized, 0);
    assert.equal(lastDiag!.morphActiveVerticesEvaluated, 0);

    // Step 6: repeated neutral performs zero active work
    const step6: IHumanParametricShapeFrame = session.evaluate({
      onDiagnostics: capture,
    });
    assertMatchesFresh(step6, evaluateFresh({}));
    assert.equal(lastDiag!.normalVerticesNormalized, 0);
    assert.equal(lastDiag!.morphTargetsReconstructed, 0);

    // Custom non-area-weighted master.normals still stays bit-exact on sparse edit and neutral return.
    const flatNormals: Float64Array = new Float64Array(positions.length);
    for (let v: number = 0; v < vertexCount; ++v) flatNormals[3 * v + 2] = 1;
    const customSession: IHumanParametricShapeEvaluator =
      AutoMovieHumanParametricShape.prepare({
        master: {
          positions,
          normals: flatNormals,
          indices,
          coordinates,
          owners,
        },
        modeBBasis,
      });
    const customEdited: IHumanParametricShapeFrame = customSession.evaluate({
      modeB: { upperNudge: 0.5 },
    });
    checkBitExactNormals(customEdited);
    const customNeutral: IHumanParametricShapeFrame = customSession.evaluate({});
    for (let i: number = 0; i < flatNormals.length; ++i)
      assert.equal(Object.is(customNeutral.normals[i], flatNormals[i]), true);
  });
});
