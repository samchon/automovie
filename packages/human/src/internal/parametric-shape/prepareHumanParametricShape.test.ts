import assert from "node:assert/strict";

import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieLoftSectionFrame,
  IAutoMovieMesh,
  IAutoMovieViewAxis,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieHumanParametricShape } from "../../skeleton/AutoMovieHumanParametricShape";
import { humanNativeScaleProfileCreate } from "../shape-curves/native-scale-profile/humanNativeScaleProfileCreate";
import { attachPreparedMeshBuffers } from "../skin-rig/archive/attachPreparedMeshBuffers";
import type { IHumanModeAOwnerSpec } from "./IHumanModeAOwnerSpec";
import type { IHumanModeBBasis } from "./IHumanModeBBasis";
import type { IHumanParametricShapeDiagnostics } from "./IHumanParametricShapeDiagnostics";
import type { IHumanParametricShapeEvaluator } from "./IHumanParametricShapeEvaluator";
import type { IHumanParametricShapeFrame } from "./IHumanParametricShapeFrame";
import type { IHumanParametricShapePrepareDiagnostics } from "./IHumanParametricShapePrepareDiagnostics";
import { computeHumanAreaWeightedNormals } from "./computeHumanAreaWeightedNormals";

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
});
