import { describe, expect, it } from "vitest";

import { AutoMovieGeometrySkinning } from "./AutoMovieGeometrySkinning";

function makePaletteEntry(
  tx: number,
  ty: number,
  tz: number,
  qx: number,
  qy: number,
  qz: number,
  qw: number,
): Float64Array {
  const buf = new Float64Array(24);
  // Column-major 4x4 translation matrix (identity rotation).
  buf[0] = 1;
  buf[5] = 1;
  buf[10] = 1;
  buf[12] = tx;
  buf[13] = ty;
  buf[14] = tz;
  buf[15] = 1;
  // Quaternion at offset 16..19
  buf[16] = qx;
  buf[17] = qy;
  buf[18] = qz;
  buf[19] = qw;
  return buf;
}

describe("AutoMovieGeometrySkinning envelope & rest-contact services", () => {
  it("computes rest sphere and pose envelope for dual-quaternion and linear palettes", () => {
    const positions = new Float32Array([
      -1, 0, 0,
      1, 0, 0,
      0, 2, 0,
    ]);
    const restSphere = AutoMovieGeometrySkinning.prepareRestSphere(positions, 3);
    expect(restSphere.center).toEqual({ x: 0, y: 1, z: 0 });
    expect(restSphere.radius).toBeCloseTo(Math.SQRT2, 12);

    const workspace = AutoMovieGeometrySkinning.createSkinEnvelopeWorkspace(2);
    const palette = new Float64Array(48);
    palette.set(makePaletteEntry(3, 0, 0, 0, 0, 0, 1), 0);
    palette.set(makePaletteEntry(3.2, 0, 0, 0, 0, 0, 1), 24);

    const dq = AutoMovieGeometrySkinning.computePoseEnvelope(
      {
        paletteMethod: "dual-quaternion",
        palette,
        stretch: null,
        usedJoints: new Int32Array([0, 1]),
        restSphere,
      },
      workspace,
    );
    expect(dq).not.toBeNull();
    expect(dq!.leastAlignment).toBeCloseTo(1, 12);
    expect(dq!.radius).toBeGreaterThan(restSphere.radius + 0.2);

    const lin = AutoMovieGeometrySkinning.computePoseEnvelope(
      {
        paletteMethod: "linear",
        palette,
        stretch: null,
        usedJoints: new Int32Array([0, 1]),
        restSphere,
      },
      workspace,
    );
    expect(lin).not.toBeNull();
    expect(lin!.radius).toBeGreaterThan(restSphere.radius + 0.2);
  });

  it("returns null when dual-quaternion pairwise alignment falls below minimumAlignment", () => {
    const restSphere = AutoMovieGeometrySkinning.prepareRestSphere(
      new Float32Array([0, 0, 0, 1, 0, 0]),
      2,
    );
    const workspace = AutoMovieGeometrySkinning.createSkinEnvelopeWorkspace(2);
    const palette = new Float64Array(48);
    // Identity vs 180-degree rotation around Y (dot = 0 <= 0.25)
    palette.set(makePaletteEntry(0, 0, 0, 0, 0, 0, 1), 0);
    palette.set(makePaletteEntry(0, 0, 0, 0, 1, 0, 0), 24);

    const env = AutoMovieGeometrySkinning.computePoseEnvelope(
      {
        paletteMethod: "dual-quaternion",
        palette,
        stretch: null,
        usedJoints: new Int32Array([0, 1]),
        restSphere,
      },
      workspace,
    );
    expect(env).toBeNull();
  });

  it("prepares pure-geometry skin contact binding for a minimal skeleton mesh", () => {
    const binding = AutoMovieGeometrySkinning.prepareSkinContact({
      mesh: {
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
        normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
        uvs: [0, 0, 1, 0, 0, 1],
        indices: [0, 1, 2],
        skin: null,
      },
      skeleton: {
        id: "minimal",
        bones: [
          {
            bone: "hips",
            parent: null,
            constraint: null,
            rest: {
              translation: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
              scale: { x: 1, y: 1, z: 1 },
            },
          },
        ],
      },
    });
    expect(binding.restBones).toHaveLength(1);
    expect(binding.hasContact).toBe(false);
    expect(binding.hasCorrectives).toBe(false);
    const outPositions = new Float32Array(9);
    const summary = binding.evaluate({
      bones: binding.restBones,
      outPositions,
    });
    expect(summary).toEqual({ regions: 0, displacedCount: 0 });
    expect(Array.from(outPositions)).toEqual([0, 0, 0, 1, 0, 0, 0, 1, 0]);
  });
});
