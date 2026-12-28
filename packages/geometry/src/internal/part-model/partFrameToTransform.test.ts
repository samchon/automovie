import type { IAutoMovieVector3 } from "@automovie/interface";
import { describe, expect, it } from "vitest";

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
});
