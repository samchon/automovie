import assert from "node:assert/strict";

import { nclose } from "@automovie/config";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { test } from "vitest";

import type { IHumanScalpBinding } from "./IHumanScalpBinding";
import { prepareHumanScalpSurface } from "./prepareHumanScalpSurface";

/** Centred 2 × 2 × 2 m cube with one detached foreign triangle inside. */
function cube(scale: number, wall: string = "trunk"): Parameters<typeof prepareHumanScalpSurface>[0] {
  function bone(
    name: IAutoMovieResolvedBone["bone"], x: number, y: number, z: number,
  ): IAutoMovieResolvedBone {
    return {
      bone: name,
      localRotation: { x: 0, y: 0, z: 0, w: 1 },
      worldRotation: { x: 0, y: 0, z: 0, w: 1 },
      worldPosition: { x, y, z },
    };
  }
  const coordinates: Float64Array = new Float64Array(33);
  for (let i: number = 8; i < 11; ++i) coordinates[3 * i] = 1;
  return {
    owners: [wall, "other"], coordinates,
    restBones: [bone("head", 0, -2, 0), bone("leftEye", 0.5, 0, -0.25), bone("rightEye", 0.5, 0, 0.25)],
    bodyMesh: {
      positions: [
        -1,-1,-1, 1,-1,-1, 1,-1,1, -1,-1,1,
        -1,1,-1, 1,1,-1, 1,1,1, -1,1,1,
        -1,0.1,-1, 1,0.1,-1, 0,0.1,1,
      ].map((x: number): number => x * scale),
      indices: [
        8,9,10, 4,6,5, 4,7,6, 1,5,6, 1,6,2, 2,6,7, 2,7,3,
        0,4,5, 0,5,1, 3,7,4, 3,4,0, 0,1,2, 0,2,3,
      ],
      skin: null, normals: null, uvs: null,
    },
  };
}

test("skin contacts agree with independent ray-box intersections and original body weights", (): void => {
  // The native head wall is its trunk; a generated head carries head.mass.
  for (const [size, wall] of [[0.25, "trunk"], [1, "trunk"], [1, "head.mass"]] as const) {
    const skin: ReturnType<typeof cube> = cube(size, wall);
    const surface: IHumanScalpBinding = prepareHumanScalpSurface(skin, (): number => Math.PI / 2);
    for (const a of [0, 0.45, 1.8, 3.25, 5.9])
      for (const fraction of [0, 0.15, 0.66, 1]) {
        const sample: NonNullable<ReturnType<IHumanScalpBinding["sample"]>> = surface.sample(a, fraction)!;
        const elevation: number = fraction * Math.PI / 2;
        const ray: AutoMovieVector3Tuple = [
          Math.cos(elevation) * Math.cos(a), Math.sin(elevation), Math.cos(elevation) * Math.sin(a),
        ];
        const extent: number = Math.max(...ray.map(Math.abs));
        let dot: number = 0;
        for (let k: number = 0; k < 3; ++k) {
          // The synthetic unit cube has metre-scale coordinates. Allow
          // rounding of the ray and its three barycentric terms.
          assert.ok(nclose(sample.position[k]!, size * ray[k]! / extent, 1e-14));
          let attached: number = 0;
          for (let i: number = 0; i < 3; ++i) {
            const vertex: number = sample.contact.vertices[i]!;
            assert.equal(skin.coordinates[3 * vertex], 0);
            attached += sample.contact.weights[i]! * skin.bodyMesh.positions[3 * vertex + k]!;
          }
          assert.ok(nclose(attached, sample.position[k]!, 1e-14));
          dot += sample.normal[k]! * sample.tangent[k]!;
        }
        assert.ok(nclose(dot, 0, 1e-14));
        assert.ok(nclose(Math.hypot(...sample.tangent), 1, 1e-14));
        assert.ok(nclose(Math.hypot(...sample.normal), 1, 1e-14));
        if (fraction === 0) assert.ok(sample.tangent[1] > 0);
      }
  }
});

test("a posterior head pivot does not bias the comb toward the back of the skull", (): void => {
  const skin: ReturnType<typeof cube> = cube(1);
  const head: IAutoMovieResolvedBone = skin.restBones[0]!;
  const shifted: typeof skin = {
    ...skin,
    restBones: [{ ...head, worldPosition: { ...head.worldPosition, x: -0.25 } }, ...skin.restBones.slice(1)],
  };
  const surface: IHumanScalpBinding = prepareHumanScalpSurface(shifted, (): number => Math.PI / 2, 0);
  assert.deepEqual(surface.origin, [0, 0, 0]);
  assert.deepEqual(surface.sample(0, 1)!.position, [0, 1, 0]);
});

test("a ray that meets an ear has no root, and one beside it keeps its own", (): void => {
  const skin: ReturnType<typeof cube> = cube(1);
  const bare: IHumanScalpBinding = prepareHumanScalpSurface(skin, (): number => Math.PI / 2);
  // One corner of the front face belongs to an ear, which takes the triangle
  // below the diagonal. The one above it stays on the wall.
  const eared: ReturnType<typeof cube> = { ...skin, owners: ["trunk", "auricle.right"] };
  const coordinates: Float64Array = Float64Array.from(skin.coordinates);
  coordinates[3 * 2] = 1;
  const surface: IHumanScalpBinding = prepareHumanScalpSurface(
    { ...eared, coordinates, bodyMesh: { ...skin.bodyMesh, indices: skin.bodyMesh.indices!.slice(3) } },
    (_: number, trace): number => {
      assert.equal(trace(0.3, 1.5), null);
      assert.ok(trace(-0.3, 1.2) !== null);
      return Math.PI / 2;
    },
  );
  assert.equal(surface.sample(0.3, 0.02), null);
  assert.deepEqual(surface.sample(-0.3, 0.3), bare.sample(-0.3, 0.3));
});

test("meridians wrap to one unsigned representative and retain their original neutral geometry", (): void => {
  const skin: ReturnType<typeof cube> = cube(1);
  const seen: number[] = [];
  const surface: IHumanScalpBinding = prepareHumanScalpSurface(skin, (a: number): number => {
    seen.push(a);
    return Math.PI / 2;
  });
  const a: ReturnType<typeof surface.sample> = surface.sample(-Math.PI / 2, 0);
  const b: ReturnType<typeof surface.sample> = surface.sample(3 * Math.PI / 2, 0);
  surface.sample(-2 * Math.PI, 0);
  assert.deepEqual(seen, [3 * Math.PI / 2, 3 * Math.PI / 2, 0]);
  assert.deepEqual(a, b);
  const before: ReturnType<typeof surface.sample> = surface.sample(0, 0);
  skin.restBones[0]!.worldPosition.y = 2;
  skin.bodyMesh.positions.fill(0);
  assert.deepEqual(surface.sample(0, 0), before);
});

test("a hairline reads the wall it runs over, and nothing below the head joint", (): void => {
  const surface: IHumanScalpBinding = prepareHumanScalpSurface(cube(1), (azimuth: number, trace): number => {
    // Straight ahead the cube's face is one metre away, so the ray's height is
    // the cotangent of its polar angle.
    const point: AutoMovieVector3Tuple = trace(azimuth, 1)!;
    assert.ok(nclose(point[0], 1, 1e-14) && nclose(point[1], 1 / Math.tan(1), 1e-14));
    return 1;
  });
  assert.equal(surface.extent(0), 1);
  const low: ReturnType<typeof cube> = cube(1);
  low.restBones[0]!.worldPosition.y = -0.5;
  const open: IHumanScalpBinding = prepareHumanScalpSurface(low, (_: number, trace): number => {
    assert.ok(trace(0, Math.PI / 2 + 0.4) !== null);
    assert.equal(trace(0, Math.PI / 2 + 0.5), null);
    return 1;
  });
  assert.equal(open.extent(0), 1);
});

test("refuses a missing owner, invalid meridian and missing surface instead of a substitute head", (): void => {
  const skin: ReturnType<typeof cube> = cube(1);
  assert.throws((): IHumanScalpBinding => prepareHumanScalpSurface(cube(1, "ear"), (): number => 1), /owner/);
  assert.throws(
    (): IHumanScalpBinding => prepareHumanScalpSurface({ ...skin, owners: ["trunk", "trunk"] }, (): number => 1),
    /owner/,
  );
  const surface: IHumanScalpBinding = prepareHumanScalpSurface(skin, (): number => 1);
  assert.throws((): unknown => surface.sample(0, -1), /fraction/);
  assert.throws((): unknown => surface.sample(Infinity, 0), /azimuth/);
  skin.bodyMesh.indices = [1, 5, 6];
  const open: IHumanScalpBinding = prepareHumanScalpSurface(skin, (): number => 1);
  assert.throws((): unknown => open.sample(0, 1), /contact/);
});
