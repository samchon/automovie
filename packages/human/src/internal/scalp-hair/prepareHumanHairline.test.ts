import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import type { AutoMovieHumanHairline, AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanHairlineSkin } from "./IHumanHairlineSkin";
import { prepareHumanHairline } from "./prepareHumanHairline";

/** Half depth, height and breadth of each ellipsoid head and its middle, metres. */
const HEADS: readonly (readonly [string, AutoMovieVector3Tuple, AutoMovieVector3Tuple])[] = [
  ["child's", [0.085, 0.1, 0.07], [0.005, 0.95, 0]],
  ["round", [0.1, 0.12, 0.08], [0.01, 1.5, 0]],
  ["long", [0.108, 0.128, 0.076], [0.02, 1.75, 0]],
];

/** Ends of the 101 even ear points, in half extents back and up. */
const EAR: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [[0, -0.3, 1], [0.4, 0.2, 1]];

/** Ear extents by the source's percentiles of those points. */
const FRONT: number = 0.4 * 0.02;
const TOP: number = -0.3 + 0.5 * 0.985;
const BOTTOM: number = -0.3 + 0.5 * 0.015;

/** Height over a zone's floor where the source's logistic falls to 0.35. */
const RIM: number = -0.065 * AutoMovieGeometryMath.log(1 / 0.35 - 1);

describe.each(HEADS)("the hairline of a %s head", (_name, HALF, CENTRE): void => {
  /**
   * Corners of the head's box and its ears, a neck vertex the head carries under
   * the chin, and one the neck carries beside the head.
   */
  function head(ears: boolean): IHumanHairlineSkin {
    const points: AutoMovieVector3Tuple[] = [[1, 1, 1], [-1, -1, -1]];
    const coordinates: number[] = [0, 0, 0, 0, 0, 0];
    if (ears) for (let i: number = 0; i <= 100; ++i) {
      const [back, up]: number[] = [0, 1].map((k: number): number =>
        EAR[0][k]! + (EAR[1][k]! - EAR[0][k]!) * i / 100);
      points.push([-back!, up!, i % 2 === 0 ? 1 : -1]);
      coordinates.push(i % 2 === 0 ? 1 : 2, 0, 0);
    }
    points.push([0, -2, 3], [-5, 0, 0]);
    coordinates.push(0, 0, 0, 0, 0, 0);
    const last: number = points.length - 1;
    return {
      mouth: { menton: [0, 1000 * (CENTRE[1] - HALF[1])] },
      owners: ["head.mass", "auricle.left", "auricle.right"],
      model: {
        rig: {
          rig: {
            links: [{ id: "neck" }, { id: "head" }, { id: "jaw" }],
            joints: [{ parent: "neck", child: "head" }, { parent: "head", child: "jaw" }],
          },
        },
      },
      coordinates: Float64Array.from(coordinates),
      bodyMesh: {
        positions: points.flatMap((point: AutoMovieVector3Tuple): number[] =>
          point.map((value: number, k: number): number => CENTRE[k]! + HALF[k]! * value)),
        indices: null, normals: null, uvs: null,
        skin: {
          joints: ["neck", "head", "jaw"],
          // Half of each head vertex hangs on the jaw, which the head carries.
          boneIndices: points.flatMap((_: AutoMovieVector3Tuple, i: number): number[] =>
            i === last ? [0, 0, 0, 0] : [1, 2, 0, 0]),
          weights: points.flatMap((_: AutoMovieVector3Tuple, i: number): number[] =>
            i === last ? [1, 0, 0, 0] : [0.25, 0.25, 0.5, 0]),
        },
      },
    };
  }

  /** Where a ray from the head's middle leaves the ellipsoid. */
  function trace(azimuth: number, polar: number): AutoMovieVector3Tuple {
    const ray: AutoMovieVector3Tuple =
      [AutoMovieGeometryMath.sin(polar) * AutoMovieGeometryMath.cos(azimuth), AutoMovieGeometryMath.cos(polar), AutoMovieGeometryMath.sin(polar) * AutoMovieGeometryMath.sin(azimuth)];
    const reach: number = 1 / AutoMovieGeometryMath.hypot(ray[0] / HALF[0], ray[1] / HALF[1], ray[2] / HALF[2]);
    return [0, 1, 2].map((k: number): number => CENTRE[k]! + reach * ray[k]!) as AutoMovieVector3Tuple;
  }

  /** First place below the crown where a meridian leaves the hair. */
  function leave(line: ReturnType<typeof prepareHumanHairline>, azimuth: number): AutoMovieVector3Tuple {
    let inner: number = 0;
    let outer: number = Math.PI / 180;
    while (line(trace(azimuth, outer)) >= 0) {
      inner = outer;
      outer += Math.PI / 180;
    }
    while (outer - inner > 1e-7) {
      const middle: number = (inner + outer) / 2;
      if (line(trace(azimuth, middle)) >= 0) inner = middle;
      else outer = middle;
    }
    return trace(azimuth, inner);
  }

  /** Height of a line over the middle at an azimuth, in half heights. */
  function height(skin: IHumanHairlineSkin, shape: AutoMovieHumanHairline, azimuth: number): number {
    return (leave(prepareHumanHairline(skin, shape), azimuth)[1] - CENTRE[1]) / HALF[1];
  }

  /** Azimuth of the surface point at a share of the half depth back and of the half height up. */
  function toward(back: number, up: number): number {
    return AutoMovieGeometryMath.atan2(HALF[2] * Math.sqrt(1 - back * back - up * up), -HALF[0] * back);
  }

  test("each zone ends where the source's closed form puts it", (): void => {
    const skin: IHumanHairlineSkin = head(true);
    // Forehead midline. The recession's bell still has its tail there, above a
    // front more than 0.42 ahead of the middle.
    assert.ok(nclose(height(skin, "round", 0), 0.7 + RIM, 1e-6));
    const tail: number = 0.08 * AutoMovieGeometryMath.exp(-(((0.56 / 0.18) * (0.56 / 0.18))));
    assert.ok(nclose(height(skin, "mShaped", 0), 0.7 + tail + RIM, 1e-6));
    for (const [shape, share] of [["round", 0.44], ["mShaped", 0.2]] as const) {
      // Over the middle of the ear.
      const over: number = TOP + 0.07 + RIM;
      assert.ok(nclose(height(skin, shape, toward(0.2, over)), over, 1e-5));
      // At the bottom of the sideburn, just before the ear.
      const bottom: number = BOTTOM + share * (TOP - BOTTOM) + RIM;
      assert.ok(nclose(height(skin, shape, toward(FRONT - 0.01, bottom)), bottom, 1e-5));
      // The nape lies far below both.
      assert.ok(height(skin, shape, Math.PI) < bottom - 0.2);
    }
  });

  test("the forehead follows the eyes while the ears and nape keep their own levels", (): void => {
    const skin: IHumanHairlineSkin = head(true);
    const original: ReturnType<typeof prepareHumanHairline> = prepareHumanHairline(skin, "round");
    for (const shift of [-0.01, 0.01]) {
      const line: typeof original = prepareHumanHairline(skin, "round", CENTRE[1] + shift);
      assert.ok(nclose(leave(line, 0)[1] - leave(original, 0)[1], shift, 1e-6));
      for (const azimuth of [Math.PI / 2, Math.PI])
        assert.deepEqual(leave(line, azimuth), leave(original, azimuth));
    }
  });

  test("a receding line moves up at the forehead and stays at the ears and nape", (): void => {
    const skin: IHumanHairlineSkin = head(true);
    const original: ReturnType<typeof prepareHumanHairline> = prepareHumanHairline(skin, "round");
    for (const raised of [-0.01, 0.02]) {
      const line: typeof original = prepareHumanHairline(skin, "round", CENTRE[1], raised);
      assert.ok(nclose(leave(line, 0)[1] - leave(original, 0)[1], raised, 1e-6));
      for (const azimuth of [Math.PI / 2, Math.PI])
        assert.deepEqual(leave(line, azimuth), leave(original, azimuth));
    }
  });

  test("a bell raises the round midline alone by its measured two centimetres", (): void => {
    const skin: IHumanHairlineSkin = head(true);
    assert.ok(nclose(HALF[1] * (height(skin, "bellShaped", 0) - height(skin, "round", 0)), 0.02, 1e-7));
    for (const azimuth of [1, 2, 3])
      assert.ok(nclose(height(skin, "bellShaped", azimuth), height(skin, "round", azimuth), 1e-6));
  });

  test("changing the span of an ear leaves forehead coverage in the head frame", () => {
    const skin = head(true);
    const before = prepareHumanHairline(skin, "bellShaped", CENTRE[1]);
    const positions = Array.from(skin.bodyMesh.positions);
    for (let i = 0; i < positions.length; i += 3)
      if (skin.coordinates[i] === 1)
        positions[i + 2] = CENTRE[2] + 1.5 * (positions[i + 2]! - CENTRE[2]);
    const after = prepareHumanHairline({ ...skin, bodyMesh: { ...skin.bodyMesh, positions } }, "bellShaped", CENTRE[1]);
    // The cranium and the eye plane are unchanged. Test the same forehead
    // samples and the same nape on either side of an independent ear edit.
    const rays = [-0.2, 0, 0.2, Math.PI];
    assert.deepEqual(rays.map((ray) => leave(after, ray)), rays.map((ray) => leave(before, ray)));
  });

  test("paired ear projections preserve the off-centre bell and its midline height", (): void => {
    const skin: IHumanHairlineSkin = head(true);
    const base: ReturnType<typeof prepareHumanHairline> = prepareHumanHairline(skin, "bellShaped", CENTRE[1]);
    const points: AutoMovieVector3Tuple[] = [0, 0.12, -0.12, 0.2, -0.2, Math.PI]
      .map((ray) => leave(base, ray));
    const lost: string[] = [];
    for (const scale of [1.25, 1.5]) {
      const positions: number[] = Array.from(skin.bodyMesh.positions);
      for (let i: number = 0; i < positions.length; i += 3)
        if (skin.coordinates[i] === 1 || skin.coordinates[i] === 2)
          positions[i + 2] = CENTRE[2] + scale * (positions[i + 2]! - CENTRE[2]);
      const wider: IHumanHairlineSkin = { ...skin, bodyMesh: { ...skin.bodyMesh, positions } };
      const bell: typeof base = prepareHumanHairline(wider, "bellShaped", CENTRE[1]);
      const round: typeof base = prepareHumanHairline(wider, "round", CENTRE[1]);
      assert.ok(nclose(leave(bell, 0)[1] - leave(round, 0)[1], 0.02, 1e-7));
      for (const point of points) {
        const change: number = bell(point) - base(point);
        if (change !== 0)
          lost.push(`Ear projection ${scale} moved the line at ${1000 * point[2]} mm by ${1000 * change} mm.`);
      }
    }
    assert.deepEqual(lost, []);
  });

  test("a level front keeps its height to the corner, and a triangular one falls in a straight line", (): void => {
    const skin: IHumanHairlineSkin = head(true);
    // Near the middle, before the temples recede or dip.
    for (const azimuth of [0.15, 0.3]) {
      assert.ok(height(skin, "rectangular", azimuth) > height(skin, "round", azimuth));
      assert.ok(height(skin, "triangular", azimuth) < height(skin, "round", azimuth));
    }
    assert.ok(nclose(height(skin, "triangular", 0), height(skin, "round", 0), 1e-6));
    // Rectangular takes half of mShaped's temple recession, whose bell leaves half its tail at the midline.
    const halfTail: number = 0.08 / 2 * AutoMovieGeometryMath.exp(-(((0.56 / 0.18) * (0.56 / 0.18))));
    assert.ok(nclose(height(skin, "rectangular", 0), height(skin, "round", 0) + halfTail, 1e-6));
  });

  test("an M recedes at the temples, and every line is the same on both sides", (): void => {
    const skin: IHumanHairlineSkin = head(true);
    // Half the breadth to the side, over the outer brow.
    const temple: number = AutoMovieGeometryMath.atan2(0.56 * HALF[2], Math.sqrt(1 - (0.56 * 0.56) - (0.4 * 0.4)) * HALF[0]);
    assert.ok(height(skin, "mShaped", temple) > height(skin, "round", temple) + 0.05);
    for (const shape of ["round", "mShaped", "bellShaped", "rectangular", "triangular"] as const)
      for (const azimuth of [0.3, 0.9, 1.4, 1.8, 2.6])
        assert.ok(nclose(height(skin, shape, -azimuth), height(skin, shape, azimuth), 1e-6));
  });

  test("a head without ears takes the source's ear, and the field counts metres over the line", (): void => {
    const over: number = 0.25 + 0.07 + RIM;
    assert.ok(nclose(height(head(false), "round", toward(0.2, over)), over, 1e-5));
    const skin: IHumanHairlineSkin = head(true);
    let coordinateReads: number = 0;
    const countedCoordinates: Float64Array = new Proxy(skin.coordinates, {
      get(target: Float64Array, key: string | symbol, receiver: unknown): unknown {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++coordinateReads;
        return Reflect.get(target, key, receiver) as unknown;
      },
    });
    const line: ReturnType<typeof prepareHumanHairline> = prepareHumanHairline(
      { ...skin, coordinates: countedCoordinates },
      "round",
    );
    // Single pass over body vertices reads each vertex's owner index once (not once for head and once for ears).
    assert.equal(coordinateReads, skin.bodyMesh.positions.length / 3);
    // Straight up from the forehead's line, whose floor does not change with height.
    const [x, y, z]: AutoMovieVector3Tuple = leave(line, 0);
    for (const up of [-0.004, 0.003, 0.02]) assert.ok(nclose(line([x, y + up, z]), up, 1e-7));
    assert.throws(
      (): unknown => prepareHumanHairline({ ...skin, bodyMesh: { ...skin.bodyMesh, skin: null } }, "round"), /skinned/u);
  });
});
