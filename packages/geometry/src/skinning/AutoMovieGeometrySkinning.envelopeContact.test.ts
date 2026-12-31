import type {
  IAutoMovieMesh,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { describe, expect, it } from "vitest";

import { AutoMovieGeometryMath } from "../math/algebra/AutoMovieGeometryMath";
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
        usedJoints: new Int32Array([0, 1]),
        restSphere,
      },
      workspace,
    );
    expect(lin).not.toBeNull();
    expect(lin!.radius).toBeGreaterThan(restSphere.radius + 0.2);
  });

  it("encloses the skin of two joints in a thousand poses, blended by matrices and by dual quaternions", () => {
    type Four = [number, number, number, number];
    const product = ([ax, ay, az, aw]: Four, [bx, by, bz, bw]: Four): Four => [
      aw * bx + ax * bw + ay * bz - az * by,
      aw * by - ax * bz + ay * bw + az * bx,
      aw * bz + ax * by - ay * bx + az * bw,
      aw * bw - ax * bx - ay * by - az * bz,
    ];
    const turn = (q: Four, [x, y, z]: readonly number[]): Four =>
      product(product(q, [x!, y!, z!, 0]), [-q[0], -q[1], -q[2], q[3]]);
    // A linear congruential draw in [0, 1) of the test's own.
    let state: number = 1;
    const draw = (): number => {
      state = (state * 48_271) % 2_147_483_647;
      return state / 2_147_483_647;
    };
    const rest: number[][] = Array.from({ length: 24 }, (_, k: number): number[] =>
      [Math.cos(k) * 0.2, k / 24, Math.sin(k) * 0.2]);
    const shares: number[] = rest.map((_, k: number): number => k / 23);
    const restSphere = AutoMovieGeometrySkinning.prepareRestSphere(rest.flat(), rest.length);
    const workspace = AutoMovieGeometrySkinning.createSkinEnvelopeWorkspace(2);
    const inside = (envelope: { center: { x: number; y: number; z: number }; radius: number }, [x, y, z]: readonly number[]): boolean =>
      Math.hypot(x! - envelope.center.x, y! - envelope.center.y, z! - envelope.center.z) <= envelope.radius;
    for (let pose: number = 0; pose < 1000; ++pose) {
      const joints: { q: Four; t: number[] }[] = [0, 1].map(() => {
        const raw: number[] = [0, 1, 2, 3].map((): number => 2 * draw() - 1);
        const length: number = Math.hypot(...raw);
        return { q: raw.map((value: number): number => value / length) as Four, t: [0, 1, 2].map((): number => 4 * draw() - 2) };
      });
      const palette = new Float64Array(48);
      joints.forEach(({ q, t }, joint: number): void => {
        for (const axis of [0, 1, 2]) {
          const column: Four = turn(q, [0, 1, 2].map((k: number): number => (k === axis ? 1 : 0)));
          palette.set(column.slice(0, 3), 24 * joint + 4 * axis);
        }
        palette.set([...t, 1, ...q], 24 * joint + 12);
      });
      const input = { palette, usedJoints: new Int32Array([0, 1]), restSphere };
      const linear = AutoMovieGeometrySkinning.computePoseEnvelope({ ...input, paletteMethod: "linear" }, workspace)!;
      const dual = AutoMovieGeometrySkinning.computePoseEnvelope({ ...input, paletteMethod: "dual-quaternion" }, workspace)!;
      expect(dual.radius, `pose ${pose}`).toBeLessThan(Infinity);
      rest.forEach((point: number[], k: number): void => {
        const share: number[] = [1 - shares[k]!, shares[k]!];
        const placed: number[][] = joints.map(({ q, t }): number[] => {
          const turned: Four = turn(q, point);
          return t.map((value: number, axis: number): number => value + turned[axis]!);
        });
        expect(inside(linear, [0, 1, 2].map((axis: number): number => share[0]! * placed[0]![axis]! + share[1]! * placed[1]![axis]!)), `matrices, pose ${pose}, vertex ${k}`).toBe(true);
        // Kavan and others: the weighted sum of the unit dual quaternions over its length.
        const [one, two] = joints as [{ q: Four; t: number[] }, { q: Four; t: number[] }];
        const real: Four = [0, 0, 0, 0];
        const shift: Four = [0, 0, 0, 0];
        [one, two].forEach(({ q, t }, joint: number): void => {
          const weight: number = share[joint]!;
          const moved: Four = product([t[0]!, t[1]!, t[2]!, 0], q);
          for (const i of [0, 1, 2, 3]) {
            real[i]! += weight * q[i]!;
            shift[i]! += weight * moved[i]!;
          }
        });
        const length: number = Math.hypot(...real);
        const unit: Four = real.map((value: number): number => value / length) as Four;
        const way: Four = product(shift.map((value: number): number => value / length) as Four, [-unit[0], -unit[1], -unit[2], unit[3]]);
        const turned: Four = turn(unit, point);
        expect(inside(dual, [0, 1, 2].map((axis: number): number => turned[axis]! + way[axis]!)), `dual quaternions, pose ${pose}, vertex ${k}`).toBe(true);
      });
    }
  });

  it("grows the spread by the least length of a blended rotation, without a bound where two can cancel", () => {
    const restSphere = AutoMovieGeometrySkinning.prepareRestSphere(
      new Float32Array([-1, 0, 0, 1, 0, 0]),
      2,
    );
    const workspace = AutoMovieGeometrySkinning.createSkinEnvelopeWorkspace(2);
    const read = (qx: number, qy: number, qz: number, qw: number, props: { pairs?: Int32Array; widest?: number } = {}) => {
      const palette = new Float64Array(48);
      palette.set(makePaletteEntry(0, 0, 0, 0, 0, 0, 1), 0);
      palette.set(makePaletteEntry(3, 0, 0, qx, qy, qz, qw), 24);
      return AutoMovieGeometrySkinning.computePoseEnvelope({
        paletteMethod: "dual-quaternion",
        palette,
        usedJoints: new Int32Array([0, 1]),
        restSphere,
        relativeError: 0,
        ...props,
      }, workspace)!;
    };
    // Half a turn apart, the mean of two rotations is as long as the root of a half.
    const half = read(0, 1, 0, 0);
    expect(half.leastAlignment).toBe(0);
    expect(half.radius).toBeCloseTo(1 + 3 * Math.SQRT2, 12);
    // More joints at a vertex can shorten it further.
    expect(read(0, 1, 0, 0, { widest: 4 }).radius).toBeCloseTo(1 + 3 * 2, 12);
    // A whole turn apart, equal weights cancel.
    expect(read(0, 0, 0, -1).radius).toBe(Infinity);
    // Joints that no vertex blends do not count.
    expect(read(0, 0, 0, -1, { pairs: new Int32Array(0), widest: 1 }).radius).toBeCloseTo(1 + 3, 12);
  });

  it("prepares pure-geometry skin contact binding for a mesh on one link", () => {
    const binding = AutoMovieGeometrySkinning.prepareSkinContact({
      mesh: {
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
        normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
        uvs: [0, 0, 1, 0, 0, 1],
        indices: [0, 1, 2],
        skin: null,
      },
      rest: [{
        bone: "chassis",
        parent: null,
        localRotation: { x: 0, y: 0, z: 0, w: 1 },
        worldPosition: { x: 0, y: 0, z: 0 },
        worldRotation: { x: 0, y: 0, z: 0, w: 1 },
      }],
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

  it("handles empty inputs and resolves smooth vertices and skin weight slopes across scales", () => {
    const emptySphere = AutoMovieGeometrySkinning.prepareRestSphere([], 0);
    expect(emptySphere).toEqual({ center: { x: 0, y: 0, z: 0 }, radius: 0 });
    const ws = AutoMovieGeometrySkinning.createSkinEnvelopeWorkspace(1);
    expect(
      AutoMovieGeometrySkinning.computePoseEnvelope(
        {
          paletteMethod: "linear",
          palette: new Float64Array(24),
          usedJoints: new Int32Array(0),
          restSphere: emptySphere,
        },
        ws,
      ),
    ).toBeNull();

    // Seam copy (same position & normal) merges; hard edge (different normal) stays separate; null normals stay separate.
    for (const scale of [1e-2, 1, 1e2]) {
      const mesh = {
        positions: [
          0, 0, 0,
          scale, 0, 0,
          0, scale, 0,
          0, 0, 0, // seam copy of v0 (same normal)
          0, 0, 0, // hard-edge copy of v0 (different normal)
        ],
        normals: [
          0, 0, 1,
          0, 0, 1,
          0, 0, 1,
          0, 0, 1,
          0, 1, 0,
        ],
        indices: [0, 1, 2],
        physicalVertices: undefined,
        skin: {
          joints: ["a", "b"],
          influences: 2,
          boneIndices: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1],
          weights: [1, 0, 0, 1, 1, 0, 1, 0, 1, 0],
        },
      };
      const smooth = AutoMovieGeometrySkinning.resolveSmoothVertices(mesh);
      expect(Array.from(smooth)).toEqual([0, 1, 2, 0, 4]);
      const noNormals = AutoMovieGeometrySkinning.resolveSmoothVertices({
        positions: mesh.positions,
        normals: null,
        physicalVertices: undefined,
      });
      expect(Array.from(noNormals)).toEqual([0, 1, 2, 3, 4]);

      const slopes = AutoMovieGeometrySkinning.prepareSkinSlopes(mesh);
      expect(slopes).toBeDefined();
      const out = new Float32Array(slopes!.joints.length * 4);
      slopes!.write(mesh.positions, out);
      // On triangle (0,0)-(scale,0)-(0,scale), weight of joint 1 goes 0 -> 1 along +x: grad = (1/scale, 0, 0).
      const j1Slot = slopes!.joints.indexOf(1);
      expect(j1Slot).toBeGreaterThanOrEqual(0);
      expect(out[4 * j1Slot]!).toBeCloseTo(1 / scale, 3);
      expect(out[4 * j1Slot + 1]!).toBeCloseTo(0, 4);
    }

    // No skin or uniform weights -> undefined layout.
    expect(
      AutoMovieGeometrySkinning.prepareSkinSlopes({
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
        indices: [0, 1, 2],
        normals: null,
        physicalVertices: undefined,
        skin: null,
      }),
    ).toBeUndefined();
    expect(
      AutoMovieGeometrySkinning.prepareSkinSlopes({
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
        indices: [0, 1, 2],
        normals: null,
        physicalVertices: undefined,
        skin: {
          joints: ["a"],
          influences: 1,
          boneIndices: [0, 0, 0],
          weights: [1, 1, 1],
        },
      }),
    ).toBeUndefined();
  });

  it("verifies skin mesh, in-place skinning, Jacobians, offsets, normals, bone hold, heat weighting and contact across scales and methods", () => {
    const makePipe = (scale: number, method: "linear" | "dual-quaternion"): IAutoMovieMesh => {
      const rings: number = 5;
      const sides: number = 6;
      const positions: number[] = [];
      const boneIndices: number[] = [];
      const weights: number[] = [];
      for (let r: number = 0; r < rings; ++r) {
        for (let s: number = 0; s < sides; ++s) {
          const angle: number = (2 * Math.PI * s) / sides;
          positions.push(
            0.1 * scale * AutoMovieGeometryMath.sin(angle),
            0.1 * scale * r,
            0.1 * scale * AutoMovieGeometryMath.cos(angle),
          );
          const upper: number = Math.min(1, Math.max(0, (r - 1) / 2));
          boneIndices.push(0, 1, 0, 0);
          weights.push(1 - upper, upper, 0, 0);
        }
      }
      const indices: number[] = [];
      for (let r: number = 0; r + 1 < rings; ++r) {
        for (let s: number = 0; s < sides; ++s) {
          const a: number = r * sides + s;
          const b: number = r * sides + ((s + 1) % sides);
          indices.push(a, b, a + sides, b, b + sides, a + sides);
        }
      }
      const moved: number[] = Array.from({ length: 3 * sides }, (_: unknown, i: number): number => sides + i);
      return {
        positions,
        indices,
        normals: null,
        uvs: null,
        skin: {
          method,
          joints: ["root", "tip"],
          boneIndices,
          weights,
          correctives: {
            moved,
            folds: [
              {
                center: { x: 0, y: 0.2 * scale, z: 0 },
                radius: { x: 0.2 * scale, y: 0.2 * scale, z: 0.2 * scale },
                plateau: 0.25,
                share: 0.5,
                passes: 2,
                from: 0.1,
                to: 1.0,
                swings: [
                  {
                    bone: "tip",
                    parent: "root",
                    axis: { x: 0, y: 1, z: 0 },
                    toward: { x: 0, y: 0, z: 1 },
                  },
                ],
              },
            ],
          },
        },
      };
    };

    const makeBones = (scale: number, bend: number): IAutoMovieResolvedBone[] => {
      const still: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
      const q: IAutoMovieQuaternion = {
        x: AutoMovieGeometryMath.sin(bend / 2),
        y: 0,
        z: 0,
        w: AutoMovieGeometryMath.cos(bend / 2),
      };
      return [
        {
          bone: "root",
          localRotation: still,
          worldPosition: { x: 0, y: 0, z: 0 },
          worldRotation: still,
        },
        {
          bone: "tip",
          localRotation: q,
          worldPosition: { x: 0, y: 0.2 * scale, z: 0 },
          worldRotation: q,
        },
      ];
    };

    for (const scale of [1e-1, 1, 10]) {
      for (const method of ["linear", "dual-quaternion"] as const) {
        const mesh: IAutoMovieMesh = makePipe(scale, method);
        const rest: IAutoMovieResolvedBone[] = makeBones(scale, 0);
        const posed: IAutoMovieResolvedBone[] = makeBones(scale, 1.2);

        // prepareSkinMesh & prepareSkinMeshInto agree bit-for-bit
        const evalAlloc = AutoMovieGeometrySkinning.prepareSkinMesh(mesh, rest);
        const evalInto = AutoMovieGeometrySkinning.prepareSkinMeshInto(mesh, rest);
        const posedArr: number[] = evalAlloc(posed);
        const posedBuf: Float64Array = new Float64Array(mesh.positions.length);
        evalInto(posed, posedBuf);
        expect(posedArr).toEqual(Array.from(posedBuf));

        // prepareSkinOffsets is zero at rest and nonzero under bend
        const evalOffsets = AutoMovieGeometrySkinning.prepareSkinOffsets(mesh, rest);
        const restOff: Float64Array = evalOffsets(rest);
        expect(restOff.every((v: number): boolean => v === 0)).toBe(true);
        const bendOff: Float64Array = evalOffsets(posed);
        expect(bendOff.some((v: number): boolean => Math.abs(v) > 0)).toBe(true);

        // prepareSkinNormals writes finite normal deltas only on listed vertices
        const listed: Int32Array = new Int32Array([6, 7, 8, 12, 13, 14]);
        const evalNormals = AutoMovieGeometrySkinning.prepareSkinNormals(mesh, listed, rest);
        const normOut: Float64Array = new Float64Array(mesh.positions.length).fill(0);
        evalNormals(posed, bendOff, normOut);
        for (const v of listed) {
          expect(Number.isFinite(normOut[3 * v]!)).toBe(true);
          expect(Number.isFinite(normOut[3 * v + 1]!)).toBe(true);
          expect(Number.isFinite(normOut[3 * v + 2]!)).toBe(true);
        }

        // prepareSkinJacobians produces 3x3 identity at rest and valid 9-entry linear maps posed
        const evalJac = AutoMovieGeometrySkinning.prepareSkinJacobians(mesh, rest);
        const jacBuf: Float64Array = new Float64Array(9 * listed.length);
        evalJac(rest, listed, jacBuf);
        expect(jacBuf[0]).toBeCloseTo(1, 12);
        expect(jacBuf[4]).toBeCloseTo(1, 12);
        expect(jacBuf[8]).toBeCloseTo(1, 12);
        expect(() => evalJac(posed, listed, new Float64Array(3))).toThrow(RangeError);

        // prepareSkinHold writes zero at rest and finite corrections under pose
        const holdBones: readonly AutoMovieGeometrySkinning.ISkinBone[] = [
          {
            joint: "root",
            pieces: [{ from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0.2 * scale, z: 0 } }],
          },
          {
            joint: "tip",
            pieces: [{ from: { x: 0, y: 0.2 * scale, z: 0 }, to: { x: 0, y: 0.4 * scale, z: 0 } }],
          },
        ];
        const evalHold = AutoMovieGeometrySkinning.prepareSkinHold(mesh, holdBones, rest);
        const holdRest: Float64Array = new Float64Array(mesh.positions.length);
        evalHold(rest, holdRest);
        expect(holdRest.every((v: number): boolean => v === 0)).toBe(true);
        const holdPosed: Float64Array = new Float64Array(mesh.positions.length);
        evalHold(posed, holdPosed);
        expect(holdPosed.every((v: number): boolean => Number.isFinite(v))).toBe(true);

        // prepareSkinContact with correctives evaluates and applies rest offsets
        const binding = AutoMovieGeometrySkinning.prepareSkinContact({ mesh, rest });
        expect(binding.hasCorrectives).toBe(true);
        expect(binding.hasContact).toBe(false);
        const contactOut: Float32Array = new Float32Array(mesh.positions.length);
        const summary = binding.evaluate({ bones: posed, outPositions: contactOut });
        expect(summary.displacedCount).toBe(mesh.skin!.correctives!.moved.length);
      }

      // weighBones (Baran & Popovic 2007) produces unit-sum bone weights on an outward cylinder and refuses empty bones
      const cyl: IAutoMovieMesh = makePipe(scale, "linear");
      const heat = AutoMovieGeometrySkinning.weighBones(
        { positions: cyl.positions, indices: cyl.indices! },
        [
          [[{ x: 0, y: 0, z: 0 }, { x: 0, y: 0.2 * scale, z: 0 }]],
          [[{ x: 0, y: 0.2 * scale, z: 0 }, { x: 0, y: 0.4 * scale, z: 0 }]],
        ],
      );
      expect(heat.weights.length).toBe(2);
      const vCount: number = cyl.positions.length / 3;
      for (let side = 0; side < 6; ++side) {
        const other = vCount - 6 + side;
        expect(heat.weights[0]![side]!).toBeGreaterThan(heat.weights[1]![side]!);
        expect(heat.weights[1]![other]!).toBeGreaterThan(heat.weights[0]![other]!);
        expect(heat.weights[0]![side]!).toBeCloseTo(heat.weights[1]![other]!, 5);
      }
      for (let v: number = 0; v < vCount; ++v) {
        const sum: number = heat.weights[0]![v]! + heat.weights[1]![v]!;
        expect(sum).toBeCloseTo(1, 5);
      }
      expect(() =>
        AutoMovieGeometrySkinning.weighBones(
          { positions: cyl.positions, indices: cyl.indices! },
          [],
        ),
      ).toThrow(RangeError);
    }

    // Refusals for unskinned mesh and undersized output buffer
    const unskinned: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      indices: [0, 1, 2],
      normals: null,
      uvs: null,
      skin: null,
    };
    const oneBone: IAutoMovieResolvedBone[] = makeBones(1, 0).slice(0, 1);
    expect(() => AutoMovieGeometrySkinning.prepareSkinMesh(unskinned, oneBone)).toThrow();
    expect(() => AutoMovieGeometrySkinning.prepareSkinMeshInto(unskinned, oneBone)).toThrow();
    expect(() => AutoMovieGeometrySkinning.prepareSkinJacobians(unskinned, oneBone)).toThrow();
    const skinned = makePipe(1, "linear");
    const into = AutoMovieGeometrySkinning.prepareSkinMeshInto(skinned, makeBones(1, 0));
    expect(() => into(makeBones(1, 0), new Float64Array(3))).toThrow(RangeError);
  });
});
