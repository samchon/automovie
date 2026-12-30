import type { IAutoMovieVector3 } from "@automovie/interface";
import { describe, expect, it } from "vitest";

import { acosBinary64 } from "../binary64/binary64Operations/acosBinary64";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { partFrameToTransform } from "./partFrameToTransform";

describe("partFrameToTransform", () => {
  it("converts unit quaternions and rejects non-unit quaternions", () => {
    const t = partFrameToTransform({ xyz: [1, 2, 3], xyzw: [0, 0, 0, 1] });
    expect(t.translation).toEqual({ x: 1, y: 2, z: 3 });
    expect(t.rotation).toEqual({ x: 0, y: 0, z: 0, w: 1 });
    expect(() =>
      partFrameToTransform({ xyz: [0, 0, 0], xyzw: [0, 0, 0, 2] }),
    ).toThrow(/unit quaternion/);
  });

  it("constructs a right-handed basis from facing out and along", () => {
    const t = partFrameToTransform({
      type: "facing",
      xyz: [0.1, 0.2, 0.3],
      out: [0, 0, 2],
      along: [1, 0, 1],
    });
    expect(t.translation).toEqual({ x: 0.1, y: 0.2, z: 0.3 });
    const xAxis = rotateVector(t.rotation, { x: 1, y: 0, z: 0 });
    const yAxis = rotateVector(t.rotation, { x: 0, y: 1, z: 0 });
    const zAxis = rotateVector(t.rotation, { x: 0, y: 0, z: 1 });
    expect(yAxis.x).toBeCloseTo(0, 12);
    expect(yAxis.y).toBeCloseTo(0, 12);
    expect(yAxis.z).toBeCloseTo(1, 12);
    expect(xAxis.x).toBeCloseTo(1, 12);
    expect(xAxis.y).toBeCloseTo(0, 12);
    expect(xAxis.z).toBeCloseTo(0, 12);
    // +Z = +X x +Y = (1,0,0) x (0,0,1) = (0,-1,0)
    expect(zAxis.x).toBeCloseTo(0, 12);
    expect(zAxis.y).toBeCloseTo(-1, 12);
    expect(zAxis.z).toBeCloseTo(0, 12);
  });

  it("defaults facing along to +X and rejects parallel or zero directions", () => {
    const t = partFrameToTransform({
      type: "facing",
      xyz: [0, 0, 0],
      out: [0, 1, 0],
    });
    const xAxis = rotateVector(t.rotation, { x: 1, y: 0, z: 0 });
    const yAxis = rotateVector(t.rotation, { x: 0, y: 1, z: 0 });
    expect(xAxis.x).toBeCloseTo(1, 12);
    expect(yAxis.y).toBeCloseTo(1, 12);

    expect(() =>
      partFrameToTransform({ type: "facing", xyz: [0, 0, 0], out: [1, 0, 0] }),
    ).toThrow(/parallel/);
    expect(() =>
      partFrameToTransform({ type: "facing", xyz: [0, 0, 0], out: [0, 0, 0] }),
    ).toThrow(/nonzero/);
  });

  it("resolves facing aim targets and rejects coincident aims", () => {
    const targets: Record<string, IAutoMovieVector3> = {
      tip: { x: 0, y: 1, z: 0 },
      same: { x: 0, y: 0, z: 0 },
    };
    const t = partFrameToTransform(
      {
        type: "facing",
        xyz: [0, 0, 0],
        out: { to: "tip" },
        along: [0, 0, 1],
      },
      "base",
      (aim) => targets[aim.to as string]!,
    );
    const yAxis = rotateVector(t.rotation, { x: 0, y: 1, z: 0 });
    const xAxis = rotateVector(t.rotation, { x: 1, y: 0, z: 0 });
    expect(yAxis.y).toBeCloseTo(1, 12);
    expect(xAxis.z).toBeCloseTo(1, 12);

    expect(() =>
      partFrameToTransform(
        { type: "facing", xyz: [0, 0, 0], out: { to: "same" } },
        "base",
        (aim) => targets[aim.to as string]!,
      ),
    ).toThrow(/coincides/);
  });

  it("composes ordered intrinsic elemental turns q = q_1 * q_2", () => {
    const empty = partFrameToTransform({
      type: "turns",
      xyz: [0, 0, 0],
      turns: [],
    });
    expect(empty.rotation).toEqual({ x: 0, y: 0, z: 0, w: 1 });

    // First +90 deg about Y (local +X -> -Z, local +Z -> +X), then +90 deg about new local X (local +Y -> +X, local +Z -> -Y)
    const t = partFrameToTransform({
      type: "turns",
      xyz: [0, 0, 0],
      turns: [
        { axis: "y", degrees: 90 },
        { axis: "x", degrees: 90 },
      ],
    });
    const xAxis = rotateVector(t.rotation, { x: 1, y: 0, z: 0 });
    const yAxis = rotateVector(t.rotation, { x: 0, y: 1, z: 0 });
    const zAxis = rotateVector(t.rotation, { x: 0, y: 0, z: 1 });
    expect(xAxis.z).toBeCloseTo(-1, 12);
    expect(yAxis.x).toBeCloseTo(1, 12);
    expect(zAxis.y).toBeCloseTo(-1, 12);
  });

  it("sets rest orientation from signed segment projection and composes with following turns", () => {
    for (const axis of ["x", "y", "z"] as const) {
      for (const sense of ["positive", "negative"] as const) {
        for (const [length, projection] of [
          [2, 2],
          [2, 1],
          [2, 0],
          [2, -1],
          [2, -2],
          [0.65, -0.43],
        ] as const) {
          const deg =
            (sense === "negative" ? -1 : 1) *
            (acosBinary64(projection / length) * (180 / Math.PI));
          const projected = partFrameToTransform({
            type: "turns",
            xyz: [0, 0, 0],
            turns: [
              { axis, length, projection, sense },
              { axis: "x", degrees: -90 },
              { axis: "z", degrees: -90 },
            ],
          });
          const explicit = partFrameToTransform({
            type: "turns",
            xyz: [0, 0, 0],
            turns: [
              { axis, degrees: deg },
              { axis: "x", degrees: -90 },
              { axis: "z", degrees: -90 },
            ],
          });
          for (const basis of [
            { x: 1, y: 0, z: 0 },
            { x: 0, y: 1, z: 0 },
            { x: 0, y: 0, z: 1 },
          ]) {
            const a = rotateVector(projected.rotation, basis);
            const b = rotateVector(explicit.rotation, basis);
            expect(a.x).toBeCloseTo(b.x, 12);
            expect(a.y).toBeCloseTo(b.y, 12);
            expect(a.z).toBeCloseTo(b.z, 12);
          }
        }
      }
    }

    // Rejects invalid lengths, out-of-range projections, conflicting degrees+projection, and bad sense.
    expect(() =>
      partFrameToTransform({
        type: "turns",
        xyz: [0, 0, 0],
        turns: [{ axis: "x", length: 0, projection: 0, sense: "positive" }],
      }),
    ).toThrow(/positive finite segment length/);
    expect(() =>
      partFrameToTransform({
        type: "turns",
        xyz: [0, 0, 0],
        turns: [{ axis: "x", length: 1, projection: 1.01, sense: "positive" }],
      }),
    ).toThrow(/within \[-length, length\]/);
    expect(() =>
      partFrameToTransform({
        type: "turns",
        xyz: [0, 0, 0],
        turns: [{ axis: "x", length: 1, projection: -1.01, sense: "negative" }],
      }),
    ).toThrow(/within \[-length, length\]/);
    expect(() =>
      partFrameToTransform({
        type: "turns",
        xyz: [0, 0, 0],
        turns: [
          {
            axis: "x",
            degrees: 30,
            length: 1,
            projection: 0.5,
            sense: "positive",
          } as never,
        ],
      }),
    ).toThrow(/only one of degrees, projection, or until/);
    expect(() =>
      partFrameToTransform({
        type: "turns",
        xyz: [0, 0, 0],
        turns: [
          { axis: "x", length: 1, projection: 0.5, sense: "left" as never },
        ],
      }),
    ).toThrow(/sense/);
  });

  it("solves IUntil point-to-plane turns with shortest or bounded nearest approach", () => {
    // Ladder lean: point [0, L, 0] turns about +X to plane z = -lean * L (normal +Z).
    const s45 = Math.SQRT1_2;
    const planeAtZ = (z: number) => ({
      xyz: [0, 0, z] as const,
      // +90 deg about X rotates +Y -> +Z.
      xyzw: [s45, 0, 0, s45] as const,
    });
    const L = 2;
    const lean = 0.6;
    const exact = partFrameToTransform({
      type: "turns",
      xyz: [0, 0, 0],
      turns: [
        {
          axis: "x",
          until: { point: [0, L, 0], plane: planeAtZ(-lean * L), within: { min: -90, max: 90 } },
        },
      ],
    });
    const tip = rotateVector(exact.rotation, { x: 0, y: L, z: 0 });
    expect(tip.z).toBeCloseTo(-lean * L, 12);
    expect(tip.y).toBeCloseTo(L * 0.8, 12);

    // Out-of-reach plane clamps to nearest angle within [-90, 90] (here -90 deg).
    const clamped = partFrameToTransform({
      type: "turns",
      xyz: [0, 0, 0],
      turns: [
        {
          axis: "x",
          until: { point: [0, L, 0], plane: planeAtZ(-1.5 * L), within: { min: -90, max: 90 } },
        },
      ],
    });
    const clampedTip = rotateVector(clamped.rotation, { x: 0, y: L, z: 0 });
    expect(clampedTip.z).toBeCloseTo(-L, 12);
    expect(clampedTip.y).toBeCloseTo(0, 12);

    // Without within, unreachable plane throws; combining degrees + until throws.
    expect(() =>
      partFrameToTransform({
        type: "turns",
        xyz: [0, 0, 0],
        turns: [{ axis: "x", until: { point: [0, L, 0], plane: planeAtZ(-1.5 * L) } }],
      }),
    ).toThrow(/misses the plane/);
    expect(() =>
      partFrameToTransform({
        type: "turns",
        xyz: [0, 0, 0],
        turns: [
          {
            axis: "x",
            degrees: 10,
            until: { point: [0, L, 0], plane: planeAtZ(0) },
          } as never,
        ],
      }),
    ).toThrow(/only one of degrees, projection, or until/);
  });
});
