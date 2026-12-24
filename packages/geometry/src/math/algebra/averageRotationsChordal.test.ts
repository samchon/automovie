import { describe, expect, it } from "vitest";

import { AutoMovieGeometryQuaternion } from "./AutoMovieGeometryQuaternion";

describe("AutoMovieGeometryQuaternion axis-angle vectors and chordal mean", () => {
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
