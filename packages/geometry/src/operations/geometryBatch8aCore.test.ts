import { describe, expect, it } from "vitest";

import { AutoMovieGeometryQuaternion } from "../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryRigidTransform } from "../math/algebra/AutoMovieGeometryRigidTransform";
import { AutoMovieGeometryCounterRandomOperations } from "./AutoMovieGeometryCounterRandomOperations";
import { AutoMovieGeometryDenseLinearAlgebraOperations } from "./AutoMovieGeometryDenseLinearAlgebraOperations";
import { AutoMovieGeometryMeshInspectionOperations } from "./AutoMovieGeometryMeshInspectionOperations";
import { AutoMovieGeometryPrimitiveMeshingOperations } from "./AutoMovieGeometryPrimitiveMeshingOperations";
import { AutoMovieGeometryUnitStepOperations } from "./AutoMovieGeometryUnitStepOperations";

describe("Batch 8a core geometry primitives", () => {
  describe("AutoMovieGeometryRigidTransform.composeRootPivot", () => {
    it("matches exact rigid composition about a nonzero bind pivot under 180-degree turns", () => {
      const Q = AutoMovieGeometryQuaternion;
      const bindPivot = { x: 0.12, y: 0.94, z: -0.07 };
      const root = {
        position: { x: 0.3, y: -0.05, z: 0.4 },
        rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(37),
      };
      const external = {
        position: { x: -1.5, y: 0.25, z: 2.2 },
        rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180),
      };

      const composed = AutoMovieGeometryRigidTransform.composeRootPivot(
        root,
        external,
        bindPivot,
      );

      // For any mesh point p, applying root around bindPivot then external:
      //   p_root = R_0 * (p - j_0) + j_0 + t_0
      //   p_world = R_ext * p_root + t_ext
      // must match applying composed around bindPivot:
      //   p_comp = R_0' * (p - j_0) + j_0 + t_0'
      const p = { x: 0.41, y: 1.53, z: 0.22 };
      const rel = {
        x: p.x - bindPivot.x,
        y: p.y - bindPivot.y,
        z: p.z - bindPivot.z,
      };
      const r0Rel = Q.rotateVector(root.rotation, rel);
      const pRoot = {
        x: r0Rel.x + bindPivot.x + root.position.x,
        y: r0Rel.y + bindPivot.y + root.position.y,
        z: r0Rel.z + bindPivot.z + root.position.z,
      };
      const extPRoot = Q.rotateVector(external.rotation, pRoot);
      const pWorld = {
        x: extPRoot.x + external.position.x,
        y: extPRoot.y + external.position.y,
        z: extPRoot.z + external.position.z,
      };

      const compRel = Q.rotateVector(composed.rotation, rel);
      const pComp = {
        x: compRel.x + bindPivot.x + composed.position.x,
        y: compRel.y + bindPivot.y + composed.position.y,
        z: compRel.z + bindPivot.z + composed.position.z,
      };

      expect(Math.hypot(pComp.x - pWorld.x, pComp.y - pWorld.y, pComp.z - pWorld.z)).toBeLessThan(1e-14);
    });
  });

  describe("AutoMovieGeometryQuaternion Lie-algebra and chordal mean", () => {
    it("conjugates and unconjugates axis-angle vectors without drift", () => {
      const Q = AutoMovieGeometryQuaternion;
      const basis = Q.normalize(Q.prepareAxisAngle({ x: 1, y: 2, z: -1 })(63));
      const rBone = { x: 0.15, y: -0.42, z: 0.28 };
      const rWorld = Q.conjugateAxisAngle(basis, rBone);
      const back = Q.unconjugateAxisAngle(basis, rWorld);
      expect(Math.hypot(back.x - rBone.x, back.y - rBone.y, back.z - rBone.z)).toBeLessThan(1e-15);

      // Verify exp(B * r_bone) == B * exp(r_bone) * B^{-1}
      const lhs = Q.fromAxisAngleVector(rWorld);
      const rhs = Q.multiply(
        Q.multiply(basis, Q.fromAxisAngleVector(rBone)),
        Q.inverse(basis),
      );
      expect(Q.angle(lhs, rhs)).toBeLessThan(1e-14);
    });

    it("evaluates fromAxisAngleVector smoothly at zero and small angles without singularity", () => {
      const Q = AutoMovieGeometryQuaternion;
      const zero = Q.fromAxisAngleVector({ x: 0, y: 0, z: 0 });
      expect(zero).toEqual({ x: 0, y: 0, z: 0, w: 1 });

      const tiny = { x: 1e-6, y: -2e-6, z: 1.5e-6 };
      const qTiny = Q.fromAxisAngleVector(tiny);
      const normSq = qTiny.x * qTiny.x + qTiny.y * qTiny.y + qTiny.z * qTiny.z + qTiny.w * qTiny.w;
      expect(Math.abs(normSq - 1)).toBeLessThan(1e-15);

      // Compare against reference axis-angle at the Taylor boundary h^2 = 1e-5 (||r|| = 2*sqrt(1e-5)).
      const boundaryMag = 2 * Math.sqrt(1e-5);
      const qBoundary = Q.fromAxisAngleVector({ x: boundaryMag, y: 0, z: 0 });
      expect(Math.abs(qBoundary.x - Math.sin(0.5 * boundaryMag))).toBeLessThan(1e-15);
      expect(Math.abs(qBoundary.w - Math.cos(0.5 * boundaryMag))).toBeLessThan(1e-15);
    });

    it("computes weighted chordal SO(3) mean and rejects zero-weight or antipodal ambiguous inputs", () => {
      const Q = AutoMovieGeometryQuaternion;
      const rotY = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
      const mean = Q.averageRotationsChordal([rotY(-20), rotY(40)], [1, 1]);
      expect(mean).not.toBeNull();
      expect(Q.angle(mean!, rotY(10))).toBeLessThan(1e-13);

      // Sign-invariance: -q represents the same rotation as q.
      const qNeg = rotY(40);
      const meanNeg = Q.averageRotationsChordal(
        [rotY(-20), { x: -qNeg.x, y: -qNeg.y, z: -qNeg.z, w: -qNeg.w }],
        [1, 1],
      );
      expect(meanNeg).not.toBeNull();
      expect(Q.angle(meanNeg!, rotY(10))).toBeLessThan(1e-13);

      // Equal-weight 180-degree antipodal pair around Y has M = diag(0, 2, 0), rank 1 -> ambiguous -> null.
      expect(Q.averageRotationsChordal([rotY(0), rotY(180)], [1, 1])).toBeNull();
      // Zero total weight -> null.
      expect(Q.averageRotationsChordal([rotY(0)], [0])).toBeNull();
      expect(Q.averageRotationsChordal([])).toBeNull();
    });
  });

  describe("AutoMovieGeometryDenseLinearAlgebraOperations", () => {
    it("factors basis B into upper-triangular R with R^T R = B^T B", () => {
      const rows = 5;
      const cols = 3;
      const B = new Float64Array([
        1, 2, -1,
        0, -3, 4,
        2, 1, 0.5,
        -1, 0.5, 2,
        3, -1, 1,
      ]);
      const R = AutoMovieGeometryDenseLinearAlgebraOperations.prepareBasisGramFactor(
        B,
        rows,
        cols,
      );
      // Lower triangle must be strictly zero.
      expect(R[1 * cols + 0]).toBe(0);
      expect(R[2 * cols + 0]).toBe(0);
      expect(R[2 * cols + 1]).toBe(0);

      // Check R^T R == B^T B element-wise.
      for (let i = 0; i < cols; ++i) {
        for (let j = 0; j < cols; ++j) {
          let btb = 0;
          for (let r = 0; r < rows; ++r) btb += B[r * cols + i]! * B[r * cols + j]!;
          let rtr = 0;
          for (let k = 0; k < cols; ++k) rtr += R[k * cols + i]! * R[k * cols + j]!;
          expect(Math.abs(rtr - btb)).toBeLessThan(1e-12);
        }
      }
    });

    it("solves rectangular ridge cross-basis transfer with exact targetCols x targetCols damping", () => {
      const rows = 6;
      const sourceCols = 2;
      const targetCols = 3;
      const T = new Float64Array([
        1, 0, 2,
        0, 1, -1,
        2, 1, 0,
        -1, 2, 1,
        0.5, -0.5, 1.5,
        1.5, 0.25, -0.75,
      ]);
      const MTrue = new Float64Array([
        2, -1,
        0.5, 3,
        -1.5, 0.25,
      ]);
      // S = T * MTrue
      const S = new Float64Array(rows * sourceCols);
      for (let r = 0; r < rows; ++r) {
        for (let s = 0; s < sourceCols; ++s) {
          let acc = 0;
          for (let k = 0; k < targetCols; ++k)
            acc += T[r * targetCols + k]! * MTrue[k * sourceCols + s]!;
          S[r * sourceCols + s] = acc;
        }
      }

      const MExact = AutoMovieGeometryDenseLinearAlgebraOperations.solveRidgeCrossBasisTransfer(
        S,
        T,
        rows,
        sourceCols,
        targetCols,
        0,
      );
      expect(MExact).not.toBeNull();
      for (let i = 0; i < MTrue.length; ++i)
        expect(Math.abs(MExact![i]! - MTrue[i]!)).toBeLessThan(1e-12);

      // Verify ridge equation (T^T T + lambda I) M = T^T S for lambda > 0.
      const lambda = 0.25;
      const MRidge = AutoMovieGeometryDenseLinearAlgebraOperations.solveRidgeCrossBasisTransfer(
        S,
        T,
        rows,
        sourceCols,
        targetCols,
        lambda,
      );
      expect(MRidge).not.toBeNull();
      for (let i = 0; i < targetCols; ++i) {
        for (let s = 0; s < sourceCols; ++s) {
          let lhs = lambda * MRidge![i * sourceCols + s]!;
          let rhs = 0;
          for (let r = 0; r < rows; ++r) {
            const ti = T[r * targetCols + i]!;
            rhs += ti * S[r * sourceCols + s]!;
            for (let k = 0; k < targetCols; ++k)
              lhs += ti * T[r * targetCols + k]! * MRidge![k * sourceCols + s]!;
          }
          expect(Math.abs(lhs - rhs)).toBeLessThan(1e-12);
        }
      }
    });
  });

  describe("AutoMovieGeometryMeshInspectionOperations.validateMeshChartPartition", () => {
    it("accepts disjoint exhaustive partitions and reports overlaps, gaps, and out-of-range faces", () => {
      const ok = AutoMovieGeometryMeshInspectionOperations.validateMeshChartPartition(
        4,
        [
          { chartId: "head", faceIndices: [0, 2] },
          { chartId: "body", faceIndices: [1, 3] },
        ],
      );
      expect(ok.valid).toBe(true);
      expect(ok.overlaps).toHaveLength(0);
      expect(ok.unassignedCount).toBe(0);

      const bad = AutoMovieGeometryMeshInspectionOperations.validateMeshChartPartition(
        4,
        [
          { chartId: "head", faceIndices: [0, 1] },
          { chartId: "body", faceIndices: [1, 5] },
        ],
      );
      expect(bad.valid).toBe(false);
      expect(bad.overlaps).toEqual([
        { faceIndex: 1, existingChart: "head", collidingChart: "body" },
      ]);
      expect(bad.outOfRangeFaces).toEqual([{ chartId: "body", faceIndex: 5 }]);
      expect(bad.unassignedFaces).toEqual([2, 3]);
    });
  });

  describe("AutoMovieGeometryPrimitiveMeshingOperations.deriveAreaWeightedNormals32", () => {
    it("computes float32 area-weighted normals matching (vC - vB) x (vA - vB) for indexed and unindexed meshes", () => {
      // Single XY triangle (0,0,0), (2,0,0), (0,1,0) -> (vC-vB)x(vA-vB) = (-2,1,0)x(-2,0,0) = (0,0,+2) -> (0,0,1)
      const positions = new Float32Array([0, 0, 0, 2, 0, 0, 0, 1, 0]);
      const indexed = AutoMovieGeometryPrimitiveMeshingOperations.deriveAreaWeightedNormals32(
        positions,
        new Uint16Array([0, 1, 2]),
      );
      const unindexed = AutoMovieGeometryPrimitiveMeshingOperations.deriveAreaWeightedNormals32(
        positions,
        null,
      );
      expect(Array.from(indexed)).toEqual([0, 0, 1, 0, 0, 1, 0, 0, 1]);
      expect(Array.from(unindexed)).toEqual(Array.from(indexed));
    });
  });

  describe("AutoMovieGeometryCounterRandomOperations & UnitStepOperations", () => {
    it("draws Box-Muller normals and inverse-CDF exponentials deterministically", () => {
      const [z0, z1] = AutoMovieGeometryCounterRandomOperations.drawNormal(
        Math.exp(-0.5),
        0.25,
      );
      expect(Math.abs(z0)).toBeLessThan(1e-15);
      expect(Math.abs(z1 - 1)).toBeLessThan(1e-15);

      const expVal = AutoMovieGeometryCounterRandomOperations.drawExponential(
        1 - Math.exp(-2),
        4,
      );
      expect(Math.abs(expVal - 0.5)).toBeLessThan(1e-15);
    });

    it("evaluates smoothstep/cosineEase derivatives and smoothRamp accurately", () => {
      const U = AutoMovieGeometryUnitStepOperations;
      const eps = 1e-6;
      for (const u of [0.15, 0.5, 0.85]) {
        const fdSmooth = (U.smoothstep(u + eps) - U.smoothstep(u - eps)) / (2 * eps);
        expect(Math.abs(U.smoothstepRate(u) - fdSmooth)).toBeLessThan(1e-8);
        const fdAccel = (U.smoothstepRate(u + eps) - U.smoothstepRate(u - eps)) / (2 * eps);
        expect(Math.abs(U.smoothstepAcceleration(u) - fdAccel)).toBeLessThan(1e-8);
        const fdCos = (U.cosineEase(u + eps) - U.cosineEase(u - eps)) / (2 * eps);
        expect(Math.abs(U.cosineEaseRate(u) - fdCos)).toBeLessThan(1e-8);
      }
      expect(U.smoothRamp(1.0, 1.0, 2.0)).toBe(0);
      expect(U.smoothRamp(2.0, 1.0, 2.0)).toBeCloseTo(0.5, 15);
      expect(U.smoothRamp(3.0, 1.0, 2.0)).toBe(1);
    });
  });
});
