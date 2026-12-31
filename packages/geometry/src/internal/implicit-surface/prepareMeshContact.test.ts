import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { AutoMovieGeometryImplicitSkinning } from "../../skinning/AutoMovieGeometryImplicitSkinning";
import { prepareMeshSelfContact } from "../mesh-crossing/prepareMeshSelfContact";
import { prepareSkinMeshInto } from "../skinning/prepareSkinMeshInto";
import { buildTestCapsules } from "../test/implicit-surface/buildTestCapsules";
import { fitImplicitRegion } from "./fitImplicitRegion";
import { prepareImplicitContact } from "./prepareImplicitContact";
import { prepareImplicitRegionIndex } from "./prepareImplicitRegionIndex";
import { prepareMeshContact } from "./prepareMeshContact";

function turn(
  axis: [number, number, number],
  angle: number,
): IAutoMovieQuaternion {
  const s: number = Math.sin(angle / 2);
  return {
    x: axis[0] * s,
    y: axis[1] * s,
    z: axis[2] * s,
    w: Math.cos(angle / 2),
  };
}

function bone(
  name: string,
  position: [number, number, number],
  rotation: IAutoMovieQuaternion,
): IAutoMovieResolvedBone {
  return {
    bone: name,
    localRotation: rotation,
    worldPosition: { x: position[0], y: position[1], z: position[2] },
    worldRotation: rotation,
  };
}

// Tube A rides on the chassis; tube B rests 7 cm above it, shared 0.7 to 0.3
// between the mast and the boom, so its skinning is blended.
const LIFT: number = 0.07;
const capsules = buildTestCapsules(LIFT);
const count: number = capsules.count;
const rest: IAutoMovieResolvedBone[] = [
  bone("chassis", [0, 0, 0], turn([1, 0, 0], 0)),
  bone("mast", [0, 0, LIFT], turn([1, 0, 0], 0)),
  bone("boom", [0.05, 0, LIFT], turn([1, 0, 0], 0)),
];

function mesh(method: "linear" | "dual-quaternion"): IAutoMovieMesh {
  const boneIndices: number[] = [];
  const weights: number[] = [];
  for (let v: number = 0; v < 2 * count; ++v)
    if (v < count) {
      boneIndices.push(0, 0, 0, 0);
      weights.push(1, 0, 0, 0);
    } else {
      boneIndices.push(1, 2, 0, 0);
      weights.push(0.7, 0.3, 0, 0);
    }
  const vertexRegions: number[] = Array.from(
    { length: 2 * count },
    (_, v: number): number => (v < count ? 0 : 1),
  );
  const regions: IAutoMovieImplicitRegion[] = [0, 1].map(
    (r: number): IAutoMovieImplicitRegion => {
      const z: number = r * LIFT;
      const field: IAutoMovieImplicitRegion | null = fitImplicitRegion(
        capsules.positions,
        capsules.normals,
        Array.from({ length: count }, (_, v: number): number => r * count + v),
        [-buildTestCapsules.HALF, 0, z, buildTestCapsules.HALF, 0, z],
        [false, false],
        50,
      );
      assert.ok(field !== null);
      return field;
    },
  );
  return {
    positions: capsules.positions,
    normals: null,
    uvs: null,
    indices: capsules.indices,
    skin: { joints: ["chassis", "mast", "boom"], boneIndices, weights, method },
    contact: {
      regions,
      carriers: ["chassis", "mast"],
      vertexRegions,
      pairs: [[0, 1]],
      clearance: 2.5e-4,
    },
  };
}

// B lowered 8 mm into A and turned; the boom turns a little further.
const posed: IAutoMovieResolvedBone[] = [
  rest[0]!,
  bone("mast", [0, 0, 2 * buildTestCapsules.RADIUS - 0.008], turn([0, 0, 1], 0.2)),
  bone(
    "boom",
    [0.05, 0, 2 * buildTestCapsules.RADIUS - 0.008],
    turn([0, 0.6, 0.8], 0.25),
  ),
];

describe("prepareMeshContact", () => {
  test("inverts the shifts of a bake in the blended vertex frame", () => {
    const source = mesh("linear");
    const base = prepareSkinMeshInto(source, rest)(posed, new Float64Array(6 * count));
    const baked = prepareMeshContact(source, rest).instantiate()(posed);
    assert.ok(baked.vertices.length > 0);
    const expected = Float64Array.from(base);
    for (const [i, vertex] of baked.vertices.entries())
      for (let d = 0; d < 3; ++d) {
        const k = 3 * vertex + d;
        expected[k] = expected[k]! + baked.shifts[3 * i + d]!;
      }
    const result = prepareSkinMeshInto({
      ...source,
      targets: [{
        name: "fold", indices: [...baked.vertices], positions: [...baked.positions], normals: null,
      }],
    }, rest)(posed, new Float64Array(base.length), [1]);
    for (let i = 0; i < base.length; ++i)
      assert.ok(Math.abs(result[i]! - expected[i]!) < 1e-12);
  });

  test("rejects an unbound contact mesh during preparation", (): void => {
    const source: IAutoMovieMesh = mesh("linear");
    assert.throws(
      (): void => { prepareMeshContact({ ...source, skin: null }, rest); },
      /needs a skinned mesh/u,
    );
  });

  test("places contacting points without inverting a singular blend", (): void => {
    const source: IAutoMovieMesh = mesh("linear");
    for (let v: number = count; v < 2 * count; ++v) {
      source.skin!.weights[4 * v] = 0.5;
      source.skin!.weights[4 * v + 1] = 0.5;
    }
    const spacing: number = 2 * buildTestCapsules.RADIUS - 0.008;
    const press: IAutoMovieResolvedBone[] = [
      rest[0]!,
      bone("mast", [0, 0, spacing], rest[1]!.worldRotation),
      bone("boom", [0.05, 0, spacing], { x: 0, y: 0, z: 1, w: 0 }),
    ];
    const expected: Float64Array = Float64Array.from(source.positions);
    for (let v: number = count; v < 2 * count; ++v) {
      expected[3 * v] = 0.05;
      expected[3 * v + 1] = 0;
      expected[3 * v + 2] = expected[3 * v + 2]! + spacing - LIFT;
    }
    const project: AutoMovieGeometryImplicitSkinning.IProjectContact =
      prepareImplicitContact({
        ...source.contact!,
        carriers: [0, 1],
        restBones: rest,
        restPositions: source.positions,
        indices: source.indices,
        restNormals: source.normals,
      });
    const { vertices, shifts, short }: AutoMovieGeometryImplicitSkinning.IProjection =
      project(press, expected);
    assert.ok(vertices.some((v: number): boolean => v >= count));
    for (let i: number = 0; i < vertices.length; ++i)
      for (let d: number = 0; d < 3; ++d) {
        const v: number = 3 * vertices[i]! + d;
        expected[v] = expected[v]! + shifts[3 * i + d]!;
      }
    const prepared: AutoMovieGeometryImplicitSkinning.IMeshContact =
      prepareMeshContact(source, rest);
    const place: AutoMovieGeometryImplicitSkinning.IMeshPlacement = prepared.instantiatePositions();
    const out: Float64Array = new Float64Array(expected.length);
    place.skin(press, out);
    for (let v: number = count; v < 2 * count; ++v) {
      assert.ok(Math.abs(out[3 * v]! - 0.05) <= 1e-9);
      assert.ok(Math.abs(out[3 * v + 1]!) <= 1e-9);
      assert.ok(Math.abs(out[3 * v + 2]! - source.positions[3 * v + 2]! - spacing + LIFT) <= 1e-9);
    }
    const placed = place.project(press, out);
    assert.ok(Math.abs((placed?.short ?? 0) - (short ?? 0)) <= 1e-9);
    for (let i: number = 0; i < out.length; ++i)
      assert.ok(Math.abs(out[i]! - expected[i]!) <= 1e-9);
    assert.equal(place.project(rest, out), undefined);
    for (let i: number = 0; i < out.length; ++i)
      assert.ok(Math.abs(out[i]! - source.positions[i]!) <= 1e-9);
    // The blend keeps the third direction alone, so the displacement at rest gives a shift along it and no other.
    const pressed: AutoMovieGeometryImplicitSkinning.IDisplacement = prepared.instantiate()(press);
    let flat: number = 0;
    for (let i: number = 0; i < pressed.vertices.length; ++i) {
      if (pressed.vertices[i]! < count) continue;
      const [x, y, z]: number[] = [...pressed.shifts.subarray(3 * i, 3 * i + 3)];
      assert.equal(Math.abs(pressed.positions[3 * i]!), 0);
      assert.equal(Math.abs(pressed.positions[3 * i + 1]!), 0);
      assert.ok(Math.abs(pressed.positions[3 * i + 2]! - z!) <= 1e-9);
      if (Math.hypot(x!, y!) > 1e-8 * Math.abs(z!)) ++flat;
    }
    assert.ok(flat > 0);
    // What the contact holds back is the same distance as that of the projection alone.
    const { short: held = 0, ...others } = pressed.missed!;
    assert.deepEqual(others, { load: 0, stretched: false, leaned: false, flat });
    assert.ok(Math.abs(held - (short ?? 0)) <= 1e-9);
  });

  test("takes a push back through a blend a tenth of a degree before a half turn, and lands on it", (): void => {
    const source: IAutoMovieMesh = mesh("linear");
    for (let v: number = count; v < 2 * count; ++v) {
      source.skin!.weights[4 * v] = 0.5;
      source.skin!.weights[4 * v + 1] = 0.5;
    }
    const spacing: number = 2 * buildTestCapsules.RADIUS - 0.008;
    const left: number = (0.1 * Math.PI) / 180;
    // The axis leans, so that a push upwards has a part along the directions that the blend all but loses.
    const press: IAutoMovieResolvedBone[] = [
      rest[0]!,
      bone("mast", [0, 0, spacing], rest[1]!.worldRotation),
      bone("boom", [0.05, 0, spacing], turn([0, Math.sin(0.3), Math.cos(0.3)], Math.PI - left)),
    ];
    const { vertices, positions, shifts, missed }: AutoMovieGeometryImplicitSkinning.IDisplacement =
      prepareMeshContact(source, rest).instantiate()(press);
    // The inverse exists, so no shift counts as one along a lost direction.
    assert.equal(missed?.flat ?? 0, 0);
    // The mean of both turns scales the plane across the axis by the sine of half of what is left.
    const least: number = Math.sin(left / 2);
    let longest: number = 0;
    for (let i: number = 0; i < vertices.length; ++i) {
      const [way, shift]: number[] = [positions, shifts].map((list): number => Math.hypot(...list.subarray(3 * i, 3 * i + 3)));
      assert.ok(least * way! <= (1 + 1e-9) * shift!, `${way} for ${shift}`);
      if (shift! > 0) longest = Math.max(longest, way! / shift!);
    }
    assert.ok(longest > 100, `${longest}`);
    const expected: Float64Array = prepareSkinMeshInto(source, rest)(press, new Float64Array(6 * count)).slice();
    for (let i: number = 0; i < shifts.length; ++i) {
      const at: number = 3 * vertices[Math.floor(i / 3)]! + (i % 3);
      expected[at] = expected[at]! + shifts[i]!;
    }
    const landed: Float64Array = prepareSkinMeshInto({
      ...source,
      targets: [{ name: "contact", indices: [...vertices], positions: [...positions], normals: null }],
    }, rest)(press, new Float64Array(6 * count), [1]);
    for (let i: number = 0; i < landed.length; ++i)
      assert.ok(Math.abs(landed[i]! - expected[i]!) <= 1e-9, `[${i}]: ${landed[i]} against ${expected[i]}`);
  });

  for (const method of ["linear", "dual-quaternion"] as const)
    test(`uses resolved morph weights for ${method} contact`, (): void => {
      const source: IAutoMovieMesh = mesh(method);
      const spacing: number = 2 * buildTestCapsules.RADIUS - 0.008;
      const press: IAutoMovieResolvedBone[] = [
        rest[0]!,
        bone("mast", [0, 0, spacing], rest[1]!.worldRotation),
        bone("boom", [0.05, 0, spacing], rest[2]!.worldRotation),
      ];
      const offsets: number[] = Array.from(
        { length: 3 * count },
        (_: unknown, i: number): number => i % 3 === 2 ? spacing - LIFT : 0,
      );
      source.targets = [
        {
          name: "sparse",
          indices: Array.from({ length: count }, (_: unknown, i: number): number => i),
          positions: offsets,
          normals: null,
        },
        {
          name: "dense",
          indices: null,
          positions: offsets.concat(new Array<number>(offsets.length).fill(0)),
          normals: null,
        },
      ];
      const project: AutoMovieGeometryImplicitSkinning.IProjectMeshContact =
        prepareMeshContact(source, rest).instantiate();
      const pressed: number = project(press).vertices.length;
      assert.ok(pressed > 0);
      assert.deepEqual(
        [[1, 0], [0, 0], [0, 1], [0.5, 0.5]].map(
          (weights: number[]): number =>
            project(press, undefined, undefined, (): number[] => weights)
              .vertices.length,
        ),
        [0, pressed, 0, 0],
      );
    });

  test("reconstructs driven positions and adds what they change of the expressed normals", (): void => {
    const source: IAutoMovieMesh = {
      positions: [0, 0, 0, 0.1, 0, 0, 0, 0.1, 0],
      indices: null,
      normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
      uvs: null,
      skin: {
        joints: ["chassis", "mast"],
        boneIndices: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0],
        weights: [1, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0],
        strain: { maximum: 2, radii: [0.1, 0.1] },
      },
      targets: [
        {
          name: "rise",
          indices: [2],
          positions: [0, 0.01, 0],
          normals: null,
          weight: {
            factors: [
              {
                coordinate: { of: "mast", axis: "bend" },
                curve: { points: [{ source: 0, output: 1 }, { source: 10, output: 0 }] },
              },
            ],
          },
        },
        {
          name: "expression",
          indices: [2],
          positions: [0, 0, 0.02],
          normals: [0, -0.1, 0],
        },
      ],
    };
    const prepared: AutoMovieGeometryImplicitSkinning.IMeshContact =
      prepareMeshContact(source, rest);
    const project: AutoMovieGeometryImplicitSkinning.IProjectMeshContact = prepared.instantiate();
    const full: AutoMovieGeometryImplicitSkinning.IMeshPlacement = prepared.instantiatePositions();
    const points: Float64Array = new Float64Array(9);
    const matrices: Float64Array = new Float64Array(27);
    for (const weight of [1, 0, 0.5]) {
      full.project(rest, points, [1], [1, weight], matrices);
      assert.ok(Math.abs(points[7]! - 0.1025) < 1e-12);
      assert.ok(Math.abs(points[8]! - 0.02 * weight) < 1e-12);
      // All joint motions are identity. Include the two rigid endpoints
      // even though the strain solve has only one free vertex.
      for (let i: number = 0; i < matrices.length; ++i)
        assert.ok(Math.abs(matrices[i]! - (i % 9 % 4 === 0 ? 1 : 0)) < 1e-12);
    }
    const normals: Float64Array = new Float64Array(9);
    let reads: number = 0;
    function resolved(): number[] {
      ++reads;
      return [1, 1];
    };
    const plain: AutoMovieGeometryImplicitSkinning.IDisplacement =
      project(rest, [1], undefined, resolved);
    assert.equal(reads, 0);
    const result: AutoMovieGeometryImplicitSkinning.IDisplacement =
      project(rest, [1], normals, resolved);
    assert.equal(reads, 1);
    assert.deepEqual(result.vertices, Int32Array.of(2));
    assert.deepEqual(result.normalVertices, Int32Array.of(0, 1, 2));
    for (const [i, value] of result.shifts.entries())
      assert.ok(Math.abs(value - plain.shifts[i]!) < 1e-12);
    assert.ok(Math.abs(result.shifts[1]! + 0.0075) < 1e-12);
    assert.ok(Math.abs(result.shifts[2]!) < 1e-12);
    const length: number = Math.hypot(20, 102.5);
    const before: number = Math.hypot(20, 110);
    for (let i: number = 0; i < 9; i += 3) {
      assert.ok(Math.abs(normals[i + 1]! - (20 / before - 20 / length)) < 1e-12);
      assert.ok(Math.abs(normals[i + 2]! - (102.5 / length - 110 / before)) < 1e-12);
    }
  });

  for (const side of [1, -1])
    test(`repairs unit-stretch reflection with the front facing ${side} Z`, (): void => {
      const source: IAutoMovieMesh = {
        positions: [0, 0, 0, 0.1, 0, 0, 0, 0.1, 0],
        indices: null,
        normals: null,
        uvs: null,
        skin: {
          joints: ["chassis", "mast"],
          boneIndices: [0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
          weights: [0.9, 0.1, 0, 0, 0.1, 0.9, 0, 0, 0.9, 0.1, 0, 0],
          strain: { maximum: 2, radii: [0.001, 0.001] },
        },
      };
      const rotation: IAutoMovieQuaternion = turn(
        [0, 1, 0],
        side > 0 ? 0 : Math.PI,
      );
      const reflected: IAutoMovieResolvedBone[] = [
        bone("chassis", [0, 0, 0], rotation),
        bone("mast", [-0.25 * side, 0, LIFT * side], rotation),
        rest[2]!,
      ];
      const p: Float64Array = prepareSkinMeshInto(source, rest)(
        reflected,
        new Float64Array(9),
      );
      const result: AutoMovieGeometryImplicitSkinning.IDisplacement =
        prepareMeshContact(source, rest).instantiate()(reflected);
      assert.ok(area() < 0);
      result.vertices.forEach((v: number, i: number): void => {
        for (let d: number = 0; d < 3; ++d)
          p[3 * v + d] = p[3 * v + d]! + result.shifts[3 * i + d]!;
      });
      const projected: number = area();
      assert.ok(projected > 0, `oriented double area ${projected} m²`);

      function area(): number {
        const x: number = p[3]! - p[0]!;
        const y: number = p[4]! - p[1]!;
        return side * (x * (p[7]! - p[1]!) - y * (p[6]! - p[0]!));
      }
    });

  test("bounds the bend across two positively oriented triangles", (): void => {
    const source: IAutoMovieMesh = {
      positions: [0, 0, 0, 0.1, 0, 0, 0, 0.1, 0, 0, -0.1, 0],
      indices: [0, 1, 2, 1, 0, 3],
      normals: null,
      uvs: null,
      skin: {
        joints: ["chassis", "mast"],
        boneIndices: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        weights: [1, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0],
        strain: { maximum: 2, radii: [0.001, 0.001] },
      },
    };
    const result: AutoMovieGeometryImplicitSkinning.IDisplacement =
      prepareMeshContact(source, rest).instantiate()([
        rest[0]!,
        bone("mast", [0, 0, LIFT + 0.26], turn([1, 0, 0], 0)),
        rest[2]!,
      ]);
    const points: Float64Array = Float64Array.from(source.positions);
    points[8] = 0.13;
    points[11] = 0.13;
    assert.ok(dot() < 0);
    result.vertices.forEach((v: number, i: number): void => {
      for (let d: number = 0; d < 3; ++d)
        points[3 * v + d] = points[3 * v + d]! + result.shifts[3 * i + d]!;
    });
    const cosine: number = dot();
    // A stretch limit of M lets each face lean from the driven skin by a slope of
    // (M - 1 / M) / 2 at most. The two faces lean apart by twice that angle.
    const slope: number = (2 - 1 / 2) / 2;
    const bound: number = (1 - slope * slope) / (1 + slope * slope);
    assert.ok(cosine >= bound - 1e-10, `normal dot product ${cosine}, ${bound} allowed`);

    function dot(): number {
      const y: number = points[7]!;
      const z: number = points[8]!;
      const v: number = points[10]!;
      const w: number = points[11]!;
      return -(y * v + z * w) / (Math.hypot(y, z) * Math.hypot(v, w));
    }
  });

  test("keeps the length bound when an anchor prevents the preferred bend", (): void => {
    const source: IAutoMovieMesh = {
      positions: [
        0, 0, 0, 0.1, 0, 0, 0.1, 0.1, 0, 0, 0.1, 0, 0.05, 0.05, 0,
      ],
      // Cyclically permute the two faces. The free corner occupies
      // a different slot in each input triangle.
      indices: [1, 4, 0, 4, 2, 3],
      normals: null,
      uvs: null,
      skin: {
        joints: ["chassis", "mast", "boom"],
        boneIndices: [
          0, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0,
        ],
        weights: [
          1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0,
        ],
        strain: { maximum: 2, radii: [0.05, 0.05, 0.05] },
      },
    };
    const result: AutoMovieGeometryImplicitSkinning.IDisplacement =
      prepareMeshContact(source, rest).instantiate()([
        rest[0]!,
        bone("mast", [0.1, 0, LIFT], turn([1, 0, 0], 0)),
        bone("boom", [0.02, 0, LIFT], turn([1, 0, 0], 0)),
      ]);
    assert.ok(result.vertices.every((i: number): boolean => i === 4));
    const x: number = 0.1 + (result.shifts[0] ?? 0);
    assert.ok(Math.abs(x - 0.1) < 1e-6, `shared point x = ${x} m`);
    const y: number = 0.05 + (result.shifts[1] ?? 0);
    const z: number = result.shifts[2] ?? 0;
    // The unit horizontal tangent maps along X. The vertical tangent
    // maps from the midpoint of the fixed edge to the recovered apex.
    // The two principal minors and determinant of 4I − FᵀF must be nonnegative.
    for (const [width, base] of [[0.2, 0], [0.07, 0.1]] as const) {
      const horizontal: number = width / 0.1;
      const shear: number = (x - width / 2) / 0.05;
      const height: number = (y - base) / 0.05;
      const depth: number = z / 0.05;
      const first: number = 4 - horizontal * horizontal;
      const second: number = 4 - shear * shear - height * height - depth * depth;
      assert.ok(first >= 0 && second >= -1e-10);
      assert.ok(first * second - (horizontal * shear) ** 2 >= -1e-10);
    }
  });

  for (const [height, share] of [[0.01, 0.49], [0.1, 0.500001]] as const)
    test(`relaxes an apex ${height} m above an overstretched rigid edge`, (): void => {
      const triangle: IAutoMovieMesh = {
        positions: [0, 0, 0, 0.1, 0, 0, 0.05, height, 0],
        indices: null,
        normals: null,
        uvs: null,
        skin: {
          joints: ["chassis", "mast"],
          boneIndices: [0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0],
          weights: [1, 0, 0, 0, 1, 0, 0, 0, 1 - share, share, 0, 0],
          strain: { maximum: 2, radii: [height, height] },
        },
      };
      const result: AutoMovieGeometryImplicitSkinning.IDisplacement =
        prepareMeshContact(triangle, rest).instantiate()([
          rest[0]!,
          bone("mast", [0.4, 0, LIFT], turn([1, 0, 0], 0)),
          rest[2]!,
        ]);
      assert.deepEqual([...result.vertices], [2]);
      assert.ok(Math.abs(result.shifts[0]!) < 0.25);
      const x: number = 0.05 + share * 0.4 + result.shifts[0]!;
      assert.ok(Math.abs(x - 0.25) < 1e-6, `apex x = ${x} m`);
    });

  for (const [width, radius] of [[0.1, 0.1], [1e-5, 0.01]] as const)
    test(`limits a stretched quad across an attribute seam at width ${width} m`, (): void => {
      const source: IAutoMovieMesh = {
        positions: [0, 0, 0, 0.1, 0, 0, 0, width, 0, 0.1, width, 0, 0.1, 0, 0],
        indices: [0, 1, 2, 4, 3, 2],
        normals: null,
        uvs: null,
        skin: {
          method: "dual-quaternion",
          joints: ["chassis", "mast"],
          boneIndices: Array.from({ length: 5 }, (): number[] => [
            0, 1, 0, 0,
          ]).flat(),
          weights: [0.9, 0.1, 0.9, 0.1, 0.1].flatMap((w: number): number[] => [
            w,
            1 - w,
            0,
            0,
          ]),
          strain: { maximum: 2, radii: [radius, radius] },
        },
      };
      const separate: IAutoMovieResolvedBone[] = [
        rest[0]!,
        bone("mast", [0.4, 0, LIFT], turn([1, 0, 0], 0)),
        rest[2]!,
      ];
      const project: AutoMovieGeometryImplicitSkinning.IProjectMeshContact =
        prepareMeshContact(source, rest).instantiate();
      const resolve: ReturnType<typeof prepareSkinMeshInto> = prepareSkinMeshInto(
        source,
        rest,
      );
      const moved: Float64Array = resolve(separate, new Float64Array(15));
      assert.ok(moved[3]! - moved[0]! > 0.4);
      const result: AutoMovieGeometryImplicitSkinning.IDisplacement =
        project(separate);
      assert.equal(result.regions, 0);
      result.vertices.forEach((v: number, i: number): void => {
        for (let d: number = 0; d < 3; ++d)
          moved[3 * v + d] = moved[3 * v + d]! + result.shifts[3 * i + d]!;
      });
      assert.deepEqual(moved.slice(3, 6), moved.slice(12, 15));
      for (const start of [0, 6]) {
        const span: number = Math.hypot(
          moved[start + 3]! - moved[start]!,
          moved[start + 4]! - moved[start + 1]!,
          moved[start + 5]! - moved[start + 2]!,
        );
        assert.ok(span <= 0.2 + 1e-9, `axial span ${span} m`);
        if (width < 0.1)
          assert.ok(span >= 0.2 - 1e-6, `undershoot ${0.2 - span} m`);
      }
      assert.equal(project(rest).vertices.length, 0);
      assert.deepEqual(project(separate), result);
    });

  test("reconstructs a screened triangle to the analytic displacement", (): void => {
    const source: IAutoMovieMesh = {
      positions: [0, 0, 0, 0.1, 0, 0, 0, 0.1, 0],
      indices: null,
      normals: null,
      uvs: null,
      skin: {
        joints: ["chassis", "mast"],
        boneIndices: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0],
        weights: [1, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0],
        strain: { maximum: 2, radii: [0.1, 0.1] },
      },
    };
    const raised: IAutoMovieResolvedBone[] = [
      rest[0]!,
      bone("mast", [0, 0.02, LIFT], turn([1, 0, 0], 0)),
      rest[2]!,
    ];
    const result: AutoMovieGeometryImplicitSkinning.IDisplacement =
      prepareMeshContact(source, rest).instantiate()(raised);
    assert.deepEqual([...result.vertices], [2]);
    assert.ok(Math.abs(result.shifts[1]! + 0.0075) < 1e-6);
    // The admitted normalization error changes neither the posed point nor
    // the physical screening length. Both weights still share the load equally.
    source.skin!.weights[8] = 0.49999975;
    source.skin!.weights[9] = 0.49999975;
    const scaled: AutoMovieGeometryImplicitSkinning.IDisplacement =
      prepareMeshContact(source, rest).instantiate()(raised);
    assert.ok(Math.abs(scaled.shifts[1]! - result.shifts[1]!) < 1e-12);
    source.skin!.weights[8] = 0.5;
    source.skin!.weights[9] = 0.5;
    // A vertex of two regions has half the area-weighted squared radius.
    // Its doubled screening penalty leaves 3/5 of the free correction.
    source.skin!.strain!.radii[1] = 0;
    const boundary: AutoMovieGeometryImplicitSkinning.IDisplacement =
      prepareMeshContact(source, rest).instantiate()(raised);
    assert.ok(Math.abs(boundary.shifts[1]! + 0.006) < 1e-6);
    source.skin!.strain!.radii[0] = 0;
    assert.equal(prepareMeshContact(source, rest).instantiate()(raised).vertices.length, 0);
  });

  test("resolves contact on the reconstructed surface", (): void => {
    const source: IAutoMovieMesh = mesh("dual-quaternion");
    source.skin!.strain = { maximum: 2, radii: [0, 0.02, 0.02] };
    for (let v: number = count; v < 2 * count; v += 2) {
      source.skin!.weights[4 * v] = 0.3;
      source.skin!.weights[4 * v + 1] = 0.7;
    }
    const separate: AutoMovieGeometryImplicitSkinning.IDisplacement =
      prepareMeshContact({ ...source, contact: undefined }, rest).instantiate()(
        posed,
      );
    const expected: Float64Array = prepareSkinMeshInto(source, rest)(
      posed,
      new Float64Array(6 * count),
    );
    separate.vertices.forEach((v: number, i: number): void => {
      for (let d: number = 0; d < 3; ++d)
        expected[3 * v + d] =
          expected[3 * v + d]! + separate.shifts[3 * i + d]!;
    });
    const crease: AutoMovieGeometryImplicitSkinning.IProjection =
      prepareImplicitContact({
        ...source.contact!,
        carriers: [0, 1],
        restBones: rest,
        restPositions: source.positions,
        indices: source.indices,
        restNormals: source.normals,
      })(posed, expected);
    assert.ok(
      crease.vertices.some((v: number): boolean =>
        separate.vertices.includes(v),
      ),
    );
    crease.vertices.forEach((v: number, i: number): void => {
      for (let d: number = 0; d < 3; ++d)
        expected[3 * v + d] = expected[3 * v + d]! + crease.shifts[3 * i + d]!;
    });
    const prepared: AutoMovieGeometryImplicitSkinning.IMeshContact =
      prepareMeshContact(source, rest);
    const combined: AutoMovieGeometryImplicitSkinning.IDisplacement =
      prepared.instantiate()(posed);
    const full: Float64Array = new Float64Array(expected.length);
    prepared.instantiatePositions().project(posed, full);
    for (let i: number = 0; i < full.length; ++i)
      assert.ok(Math.abs(full[i]! - expected[i]!) <= 1e-12);
    const landed: Float64Array = prepareSkinMeshInto(
      {
        ...source,
        targets: [
          {
            name: "combined",
            indices: [...combined.vertices],
            positions: [...combined.positions],
            normals: null,
          },
        ],
      },
      rest,
    )(posed, new Float64Array(6 * count), [1]);
    for (let i: number = 0; i < landed.length; ++i)
      assert.ok(Math.abs(landed[i]! - expected[i]!) <= 1e-12);
  });

  for (const method of ["linear", "dual-quaternion"] as const)
    test(`skins its rest displacements onto the crease by ${method} skinning`, () => {
      const source: IAutoMovieMesh = mesh(method);
      const skin = prepareSkinMeshInto(source, rest);
      const positions: Float64Array = skin(
        posed,
        new Float64Array(6 * count),
      ).slice();
      const resolved: AutoMovieGeometryImplicitSkinning.IDisplacement =
        prepareMeshContact(source, rest).instantiate()(posed);
      assert.ok(resolved.vertices.length > 0);

      // Skinning the rest displacements as a sparse target lands each moved
      // vertex on its projection.
      const displaced: IAutoMovieMesh = {
        ...source,
        targets: [
          {
            name: "contact",
            indices: [...resolved.vertices],
            positions: [...resolved.positions],
            normals: null,
          },
        ],
      };
      const landed: Float64Array = prepareSkinMeshInto(displaced, rest)(
        posed,
        new Float64Array(6 * count),
        [1],
      );
      const expected: Float64Array = positions.slice();
      resolved.vertices.forEach((v: number, at: number): void => {
        for (let k: number = 0; k < 3; ++k)
          expected[3 * v + k] =
            expected[3 * v + k]! + resolved.shifts[3 * at + k]!;
      });
      for (let i: number = 0; i < expected.length; ++i)
        assert.ok(
          Math.abs(landed[i]! - expected[i]!) <= 1e-12,
          `[${i}]: ${landed[i]} against ${expected[i]}`,
        );

      const half: number = capsules.indices.length / 6;
      const crossings = (at: Float64Array): number =>
        prepareMeshSelfContact(source)(at).crossings.filter(
          (c): boolean => c.triangle < half !== c.other < half,
        ).length;
      assert.ok(crossings(positions) > 0);
      assert.equal(crossings(landed), 0);
    });

  test("skips the reverse vertex map for a zero-weight bake", (): void => {
    const source: IAutoMovieMesh = mesh("linear");
    source.targets = [{
      name: "unused",
      indices: [count],
      positions: [0, 0, -0.01],
      normals: null,
    }];
    const expected: AutoMovieGeometryImplicitSkinning.IDisplacement =
      prepareMeshContact(source, rest).instantiate()(posed, [0]);
    assert.ok(expected.vertices.length > 0);
    const labels: number[] = Array.from(source.contact!.vertexRegions);
    let lengthReads: number = 0;
    source.contact!.vertexRegions = new Proxy(labels, {
      get(array: number[], key: string | symbol): unknown {
        if (key === "length") ++lengthReads;
        return Reflect.get(array, key);
      },
    });
    const prepared: AutoMovieGeometryImplicitSkinning.IMeshContact =
      prepareMeshContact(source, rest, { skipTargets: true });
    lengthReads = 0;
    const project: AutoMovieGeometryImplicitSkinning.IProjectMeshContact =
      prepared.instantiate();
    assert.equal(lengthReads, 0);
    const actual: AutoMovieGeometryImplicitSkinning.IDisplacement = project(posed, [0]);
    assert.deepEqual(actual.vertices, expected.vertices);
    // Skipping an exactly zero contribution must preserve every output bit.
    for (const key of ["positions", "shifts"] as const) {
      assert.equal(actual[key].length, expected[key].length);
      actual[key].forEach((value: number, i: number): void => {
        assert.ok(Object.is(value, expected[key][i]));
      });
    }
  });

  test("gates skinning by posed bounds and isolates two projectors", (): void => {
    const source: IAutoMovieMesh = mesh("linear");
    const prepared: AutoMovieGeometryImplicitSkinning.IMeshContact =
      prepareMeshContact(source, rest);
    const first: AutoMovieGeometryImplicitSkinning.IProjectMeshContact =
      prepared.instantiate();
    const second: AutoMovieGeometryImplicitSkinning.IProjectMeshContact =
      prepared.instantiate();
    const pressed: AutoMovieGeometryImplicitSkinning.IDisplacement = first(posed);
    assert.ok(pressed.vertices.length > 0);
    // The boom influences the skin but carries no field. A separated pose
    // should never consult its transform.
    const far: IAutoMovieResolvedBone[] = [
      rest[0]!,
      bone("mast", [0, 0, 1], turn([1, 0, 0], 0)),
      {
        ...rest[2]!,
        get worldPosition(): never {
          throw new Error("skinned outside the field bounds");
        },
      },
    ];
    assert.equal(second(far).regions, 0);
    assert.equal(first(far).vertices.length, 0);
    for (const repeated of [second(posed), first(posed)]) {
      assert.deepEqual(repeated.vertices, pressed.vertices);
      for (const key of ["positions", "shifts"] as const) {
        assert.equal(repeated[key].length, pressed[key].length);
        repeated[key].forEach((value: number, i: number): void => {
          assert.ok(Math.abs(value - pressed[key][i]!) <= 1e-12);
        });
      }
    }
  });

  test("refuses a mesh without contact or with an unknown carrier", () => {
    const source: IAutoMovieMesh = mesh("linear");
    assert.throws(
      () => prepareMeshContact({ ...source, contact: undefined }, rest),
      /needs a mesh with contact/,
    );
    assert.throws(
      () =>
        prepareMeshContact(
          {
            ...source,
            contact: { ...source.contact!, carriers: ["chassis", "jib"] },
          },
          rest,
        ),
      /carrier jib is not a rest bone/,
    );
  });

  test("resolves expression-induced overlap at rest bones when resolved morph weights close the gap", (): void => {
    const source: IAutoMovieMesh = mesh("linear");
    const pressOffset: number = 2 * buildTestCapsules.RADIUS - 0.008 - LIFT;
    const offsets: number[] = Array.from(
      { length: 3 * count },
      (_: unknown, i: number): number => (i % 3 === 2 ? pressOffset : 0),
    );
    source.targets = [
      {
        name: "pressDown",
        indices: Array.from(
          { length: count },
          (_: unknown, i: number): number => count + i,
        ),
        positions: offsets,
        normals: null,
      },
    ];
    const project: AutoMovieGeometryImplicitSkinning.IProjectMeshContact =
      prepareMeshContact(source, rest).instantiate();
    assert.equal(project(rest).vertices.length, 0);
    const expressed: AutoMovieGeometryImplicitSkinning.IDisplacement = project(
      rest,
      undefined,
      undefined,
      (): number[] => [1],
    );
    assert.equal(expressed.regions, 2);
    assert.ok(expressed.vertices.length > 0);
  });

  test("indexes rest bones once when resolving many contact region carriers", (): void => {
    const regionCount: number = 24;
    let boneReads: number = 0;
    const trackedRest: IAutoMovieResolvedBone[] = Array.from(
      { length: regionCount },
      (_, i) => {
        const name: string = `link_${i}`;
        const base: IAutoMovieResolvedBone = bone(name, [i, 0, 0], turn([1, 0, 0], 0));
        return {
          ...base,
          get bone(): string {
            ++boneReads;
            return name;
          },
        };
      },
    );
    const positions: number[] = [];
    const boneIndices: number[] = [];
    const weights: number[] = [];
    const vertexRegions: number[] = [];
    const regions: IAutoMovieImplicitRegion[] = [];
    const carriers: string[] = [];
    for (let r: number = 0; r < regionCount; ++r) {
      positions.push(r, 0, 0);
      boneIndices.push(r, 0, 0, 0);
      weights.push(1, 0, 0, 0);
      vertexRegions.push(r);
      regions.push({
        centres: [r, 0, 0],
        alphas: [1],
        betas: [0, 0, 0],
        radius: 0.2,
        bounds: [r - 0.5, -0.5, -0.5, r + 0.5, 0.5, 0.5],
      });
      carriers.push(`link_${r}`);
    }
    const prepared = prepareMeshContact(
      {
        positions,
        normals: null,
        uvs: null,
        indices: null,
        skin: {
          joints: carriers,
          boneIndices,
          weights,
          method: "linear",
        },
        contact: {
          regions,
          carriers,
          vertexRegions,
          pairs: [],
          clearance: 0.001,
        },
      },
      trackedRest,
    );
    assert.ok(prepared);
    // Old prepareMeshContact ran rest.findIndex per region carrier (300 reads);
    // indexing rest bones once reads each bone name at most twice (<= 48).
    assert.ok(boneReads <= 2 * regionCount, `expected <= ${2 * regionCount} rest.bone reads, got ${boneReads}`);
  });

  test("a clearance and a pair edited over one region index answer as over an index of their own", (): void => {
    const source: IAutoMovieMesh = mesh("linear");
    const contact = source.contact!;
    const index = prepareImplicitRegionIndex({
      regions: contact.regions, restPositions: source.positions, vertexRegions: contact.vertexRegions,
      indices: source.indices, restNormals: source.normals,
    });
    const read = (edit: Partial<typeof contact>, over?: typeof index): AutoMovieGeometryImplicitSkinning.IDisplacement =>
      prepareMeshContact({ ...source, contact: { ...contact, ...edit } }, rest, { index: over }).instantiate()(posed);
    const first: AutoMovieGeometryImplicitSkinning.IDisplacement = read({}, index);
    const wider: AutoMovieGeometryImplicitSkinning.IDisplacement = read({ clearance: 2e-3 }, index);
    assert.deepEqual(wider, read({ clearance: 2e-3 }));
    assert.notDeepEqual(wider.shifts, first.shifts);
    assert.equal(read({ pairs: [] }, index).vertices.length, 0);
    assert.deepEqual(read({ pairs: [[1, 0]] }, index), read({ pairs: [[1, 0]] }));
    // The index is left as it was.
    assert.deepEqual(read({}, index), first);
    assert.deepEqual(read({}), first);
  });

  test("a contact that skips the targets refuses a target weight, and a pose without contact reads none", (): void => {
    const source: IAutoMovieMesh = mesh("linear");
    source.targets = [{ name: "sink", indices: [count], positions: [0, 0, -0.01], normals: null }];
    const project: AutoMovieGeometryImplicitSkinning.IProjectMeshContact =
      prepareMeshContact(source, rest, { skipTargets: true }).instantiate();
    assert.throws(() => project(posed, [1]), RangeError);
    assert.throws(() => project(posed, [0], undefined, (): number[] => [0.5]), RangeError);
    const far: IAutoMovieResolvedBone[] = [
      rest[0]!, bone("mast", [0, 0, 1], rest[1]!.worldRotation), bone("boom", [0.05, 0, 1], rest[2]!.worldRotation),
    ];
    assert.equal(project(far, [1]).vertices.length, 0);
    // A refused pose leaves nothing behind.
    assert.deepEqual(project(posed, [0]), prepareMeshContact(source, rest).instantiate()(posed, [0]));
  });

  /** A strained skin in contact, with an expression that lowers the upper tube by up to 2 mm. */
  function expressive(): () => AutoMovieGeometryImplicitSkinning.IMeshContact {
    const base: IAutoMovieMesh = mesh("dual-quaternion");
    const source: IAutoMovieMesh = {
      ...base,
      targets: [{
        name: "sink", indices: Array.from({ length: count }, (_, i): number => count + i),
        positions: Array.from({ length: 3 * count }, (_, i): number => i % 3 === 2 ? -0.002 : 0), normals: null,
      }],
      skin: {
        ...base.skin!, strain: { maximum: 2, radii: [0, 0.02, 0.02] },
        // Every other vertex of the upper tube leans more on the boom, which strains the faces between them.
        weights: Array.from(base.skin!.weights, (weight, i): number =>
          i >= 4 * count && i % 8 === 0 ? 0.3 : i >= 4 * count && i % 8 === 1 ? 0.7 : weight),
      },
    };
    const { regions, vertexRegions } = source.contact!;
    const index = prepareImplicitRegionIndex({
      regions, vertexRegions, restPositions: source.positions, indices: source.indices, restNormals: source.normals,
    });
    return () => prepareMeshContact(source, rest, { index });
  }

  test("two projectors in turn with other expression weights answer as fresh ones after a strain solve", (): void => {
    const prepare = expressive();
    const read = (
      project: AutoMovieGeometryImplicitSkinning.IProjectMeshContact, weight: number,
    ): AutoMovieGeometryImplicitSkinning.IDisplacement => project(posed, [0], undefined, (): number[] => [weight]);
    const weights: readonly number[] = [0, 1, 0.25];
    const fresh = weights.map((weight) => read(prepare().instantiate(), weight));
    assert.ok(fresh.every(({ vertices }) => vertices.length > 0));
    assert.notDeepEqual(fresh[0]!.shifts, fresh[1]!.shifts);
    const prepared: AutoMovieGeometryImplicitSkinning.IMeshContact = prepare();
    const [first, second] = [prepared.instantiate(), prepared.instantiate()];
    for (const at of [0, 1, 2, 0]) {
      assert.deepEqual(read(first, weights[at]!), fresh[at], `weight ${weights[at]}`);
      assert.deepEqual(read(second, weights[2 - at]!), fresh[2 - at], `weight ${weights[2 - at]} beside`);
    }
  });

  test("a reader of positions that changes its expression after a strain solve answers as a fresh one", (): void => {
    const prepare = expressive();
    const read = (
      reader: AutoMovieGeometryImplicitSkinning.IMeshPlacement, driven: number, resolved: number,
    ) => {
      const positions: Float64Array = new Float64Array(6 * count).fill(7);
      const jacobians: Float64Array = new Float64Array(18 * count).fill(7);
      return { missed: reader.project(posed, positions, [driven], [resolved], jacobians), positions, jacobians };
    };
    // The strain solve sees the driven weight alone. The rest is added to its surface.
    const steps = [[0, 0], [0, 1], [0, 0.25], [1, 1]] as const;
    const fresh = steps.map(([driven, resolved]) => read(prepare().instantiatePositions(), driven, resolved));
    for (const at of [1, 2]) assert.notDeepEqual(fresh[at]!.positions, fresh[0]!.positions);
    const kept: AutoMovieGeometryImplicitSkinning.IMeshPlacement = prepare().instantiatePositions();
    for (const at of [0, 1, 0, 2, 3, 1, 0])
      assert.deepEqual(read(kept, steps[at]![0], steps[at]![1]), fresh[at], `step ${at}`);
  });

  test("the surface before contact has its fold and its stated weight at closed places", (): void => {
    // The point hangs on the mast, a fan of four points round it on the chassis.
    const source: IAutoMovieMesh = {
      positions: [0, 0.3, 0, 1, 0, 0, 0, 0, 1, -1, 0, 0, 0, 0, -1],
      indices: [0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 1, 4],
      normals: null,
      uvs: null,
      targets: [{ name: "rise", indices: [0], positions: [0, 0.1, 0], normals: null }],
      skin: {
        joints: ["chassis", "mast"], influences: 1, boneIndices: [1, 0, 0, 0, 0], weights: [1, 1, 1, 1, 1],
        strain: { maximum: 2, radii: [0, 0] },
        correctives: {
          moved: [0],
          folds: [{
            center: { x: 0, y: 0.3, z: 0 }, radius: { x: 1, y: 1, z: 1 }, plateau: 0, share: 0.5, passes: 1, from: 0.1, to: 1,
            swings: [{ bone: "mast", parent: "chassis", axis: { x: 0, y: 1, z: 0 }, toward: { x: -1, y: 0, z: 0 } }],
          }],
        },
      },
    };
    const [still, bent] = [0, Math.PI / 2].map((angle): IAutoMovieResolvedBone[] => [
      bone("chassis", [0, 0, 0], turn([0, 0, 1], 0)), bone("mast", [0, 0, 0], turn([0, 0, 1], angle)),
    ]) as [IAutoMovieResolvedBone[], IAutoMovieResolvedBone[]];
    const place: AutoMovieGeometryImplicitSkinning.IMeshPlacement =
      prepareMeshContact(source, still).instantiatePositions();
    for (const [posture, weight] of [[bent, 0.5], [still, 0.5], [bent, 1], [bent, 0]] as const) {
      const out: Float64Array = new Float64Array(15).fill(7);
      assert.equal(place.skin(posture, out, [weight]), undefined);
      // A quarter turn takes +Y to -X. The fold is whole there and takes the point, where it stands without its
      // expression, half of the 0.3 m to the middle of the fan.
      const height: number = 0.3 + 0.1 * weight;
      const expected: number[] = [
        ...(posture === bent ? [0.15 - height, 0, 0] : [0, height, 0]), ...Array.from(source.positions).slice(3),
      ];
      for (const [i, value] of expected.entries())
        assert.ok(Math.abs(out[i]! - value) < 1e-12, `${weight}, ${i}: ${out[i]} against ${value}`);
    }
  });

  test("two readers of positions in turn answer as fresh ones, through correctives, weights and refusals", (): void => {
    const bare: IAutoMovieMesh = mesh("linear");
    bare.targets = [{ name: "sink", indices: [count], positions: [0, 0, -0.01], normals: null }];
    // Seen from the mast, the boom turns its x axis by 0.149 radians down, which is past the whole fold.
    const source: IAutoMovieMesh = {
      ...bare,
      skin: {
        ...bare.skin!,
        correctives: {
          moved: Array.from({ length: count }, (_, i: number): number => count + i),
          folds: [{
            center: { x: 0, y: 0, z: LIFT }, radius: { x: 1, y: 1, z: 1 }, plateau: 0, share: 0.5, passes: 1, from: 0.01, to: 0.1,
            swings: [{ bone: "boom", parent: "mast", axis: { x: 1, y: 0, z: 0 }, toward: { x: 0, y: 0, z: -1 } }],
          }],
        },
      },
    };
    const { regions, vertexRegions } = source.contact!;
    const index = prepareImplicitRegionIndex({
      regions, vertexRegions, restPositions: source.positions, indices: source.indices, restNormals: source.normals,
    });
    type Reader = AutoMovieGeometryImplicitSkinning.IMeshPlacement;
    const open = (one: IAutoMovieMesh): Reader => prepareMeshContact(one, rest, { index }).instantiatePositions();
    const read = (reader: Reader, by: keyof Reader, bones: IAutoMovieResolvedBone[], weight: number) => {
      const positions: Float64Array = new Float64Array(6 * count).fill(7);
      return { missed: reader[by](bones, positions, [weight]), positions };
    };
    const steps = [[posed, 0], [rest, 1], [posed, 1]] as const;
    for (const by of ["skin", "project"] as const) {
      const fresh = steps.map(([bones, weight]) => read(open(source), by, bones, weight));
      assert.notDeepEqual(fresh[0]!.positions, fresh[2]!.positions);
      assert.notDeepEqual(fresh[0]!.positions, read(open(bare), by, posed, 0).positions);
      const prepared: AutoMovieGeometryImplicitSkinning.IMeshContact = prepareMeshContact(source, rest, { index });
      const [first, second]: Reader[] = [prepared.instantiatePositions(), prepared.instantiatePositions()];
      for (const at of [0, 1, 2, 0]) {
        const other: number = 2 - at;
        assert.deepEqual(read(first!, by, steps[at]![0], steps[at]![1]), fresh[at], `${by}, step ${at}`);
        assert.deepEqual(read(second!, by, steps[other]![0], steps[other]![1]), fresh[other], `${by}, step ${other} beside`);
        const kept: Float64Array = new Float64Array(6 * count).fill(7);
        for (const size of [0, 18 * count - 1, 18 * count + 1])
          assert.throws(() => first!.project(posed, kept, undefined, undefined, new Float64Array(size)), RangeError);
        assert.ok(kept.every((value) => value === 7));
      }
    }
  });
});
