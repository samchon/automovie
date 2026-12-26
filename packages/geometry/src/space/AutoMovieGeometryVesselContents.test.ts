import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryVesselContents } from "./AutoMovieGeometryVesselContents";

describe("What lies in a vessel", (): void => {
  const vector = (x: number = 0, y: number = 0, z: number = 0): IAutoMovieVector3 => ({ x, y, z });
  const near = (actual: number, expected: number, error: number): void =>
    assert.ok(Math.abs(actual - expected) <= error, `${actual} is not ${expected}`);
  /** A box that stands on the origin, 2 wide, 1 high and 4 deep. */
  const positions = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((corner) => [corner & 1 ? 1 : -1, corner & 2 ? 1 : 0, corner & 4 ? 2 : -2]);
  const outward = [0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5, 0, 1, 5, 0, 5, 4, 2, 6, 7, 2, 7, 3, 0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6];
  const room = AutoMovieGeometryVesselContents.prepare({ positions, indices: outward });
  const tilted = (degrees: number): IAutoMovieVector3 => vector(Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180));
  /** Six times the volume of closed triangles. */
  const enclosed = (own: Float64Array): number => {
    let sum: number = 0;
    for (let at: number = 0; at < own.length; at += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = own.subarray(at, at + 9) as unknown as readonly number[];
      sum += ax! * (by! * cz! - bz! * cy!) + ay! * (bz! * cx! - bx! * cz!) + az! * (bx! * cy! - by! * cx!);
    }
    return sum;
  };

  test("its surface stays level and the amount stays the same while the vessel tilts", (): void => {
    near(room.volume, 8, 1e-12);
    for (const share of [0.1, 0.4, 0.9]) near(room.surface({ up: vector(0, 1), share }).height, share, 1e-8);
    for (const degrees of [0, 7, 30, 90, 135, 180])
      for (const share of [0.05, 0.5, 0.8]) {
        const surface = room.surface({ up: tilted(degrees), share });
        const { walls, lid } = room.cut(surface);
        near(enclosed(Float64Array.from([...walls, ...lid])) / 6, 8 * share, 1e-7);
        // The lid lies in the plane and looks up.
        for (let at: number = 0; at < lid.length; at += 3)
          near(surface.normal.x * lid[at]! + surface.normal.y * lid[at + 1]! + surface.normal.z * lid[at + 2]!, surface.height, 1e-9);
      }
    assert.equal(room.cut(room.surface({ up: vector(0, 1), share: 0 })).lid.length, 0);
  });

  test("a room that is seen from inside is the same room", (): void => {
    const inward = AutoMovieGeometryVesselContents.prepare({ positions, indices: outward.map((_, at) => outward[at - (at % 3) + [0, 2, 1][at % 3]!]!) });
    const filling = { up: tilted(20), share: 0.3 };
    near(inward.volume, 8, 1e-12);
    near(inward.surface(filling).height, room.surface(filling).height, 1e-12);
  });

  test("a heap keeps its surface in the vessel up to its angle", (): void => {
    for (const [degrees, leans] of [[0, 0], [20, 0], [34, 0], [50, 15], [90, 55]] as const) {
      const { normal } = room.surface({ up: tilted(degrees), share: 0.5, repose: 35 });
      near((Math.atan2(normal.x, normal.y) * 180) / Math.PI, leans, 1e-9);
    }
  });

  test("a tilt gives away what no longer stands below the lip", (): void => {
    // The lip lies on the side of -X. About Z it goes down when the vessel turns to it.
    const lip = vector(-1, 1);
    near(room.holds(vector(0, 1), lip), 1, 1e-12);
    // At 45 degrees a wedge of a half square stays over the length of a room that is twice as wide as high.
    near(room.holds(tilted(45), lip), 1 / 4, 1e-9);
    const tilt = room.tilts(vector(0, 0, 1), lip);
    near(tilt(1 / 4), 45, 1e-9);
    near(tilt(0.5), (Math.atan(0.5) * 180) / Math.PI, 0.5);
    assert.deepEqual([tilt(1.5), tilt(0)], [0, 180]);
  });

  test("a stream falls as a thrown body and gets thinner", (): void => {
    const places = AutoMovieGeometryVesselContents.stream({ from: vector(1, 2), velocity: vector(0.5, 0), gravity: vector(0, -9.81), flow: 5e-5, falls: 0.2 });
    const lasts = Math.sqrt(0.4 / 9.81);
    const [first, last] = [places[0]!, places.at(-1)!];
    near(first.place.y, 2, 0);
    near(last.place.y, 1.8, 1e-12);
    near(last.place.x, 1 + 0.5 * lasts, 1e-12);
    for (const [{ radius }, speed] of [[first, 0.5], [last, Math.hypot(0.5, 9.81 * lasts)]] as const) near(Math.PI * radius * radius * speed, 5e-5, 1e-15);
    assert.deepEqual(AutoMovieGeometryVesselContents.stream({ from: vector(), velocity: vector(), gravity: vector(0, -9.81), flow: 0, falls: 1 }), []);
  });

  test("early-returns exact bounds for share 0 and 1 and solves exact cubic volume for a pyramid", (): void => {
    near(room.surface({ up: vector(0, 1), share: 0 }).height, 0, 0);
    near(room.surface({ up: vector(0, 1), share: -0.5 }).height, 0, 0);
    near(room.surface({ up: vector(0, 1), share: 1 }).height, 1, 0);
    near(room.surface({ up: vector(0, 1), share: 1.5 }).height, 1, 0);

    // Inverted square pyramid with apex at (0, 0, 0) and unit square base at y = 1:
    // V(h) = (1/3) h^3, so height at share s is strictly s^(1/3).
    const pyrPos: number[] = [
      0, 0, 0,
      -0.5, 1, -0.5,
      0.5, 1, -0.5,
      0.5, 1, 0.5,
      -0.5, 1, 0.5,
    ];
    const pyrIdx: number[] = [
      0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1,
      1, 4, 3, 1, 3, 2,
    ];
    const pyramid = AutoMovieGeometryVesselContents.prepare({ positions: pyrPos, indices: pyrIdx });
    near(pyramid.volume, 1 / 3, 1e-12);
    for (const share of [0.001, 0.125, 0.5, 0.729]) {
      near(pyramid.surface({ up: vector(0, 1), share }).height, Math.cbrt(share), 1e-12);
    }
  });

  test("stream derives sample count from chordError, caps stagnation radius via maxRadius, and returns empty on zero gravity or non-positive falls", (): void => {
    const coarse = AutoMovieGeometryVesselContents.stream({
      from: vector(0, 2, 0),
      velocity: vector(0, 0, 0),
      gravity: vector(0, -9.81, 0),
      flow: 1e-4,
      falls: 1,
      chordError: 1 / 64,
    });
    const fine = AutoMovieGeometryVesselContents.stream({
      from: vector(0, 2, 0),
      velocity: vector(0, 0, 0),
      gravity: vector(0, -9.81, 0),
      flow: 1e-4,
      falls: 1,
      chordError: 1 / 1024,
    });
    // Parabolic sagitta scales as 1 / N^2: 16x tighter tolerance needs 4x as many segments.
    assert.equal(coarse.length, 5);
    assert.equal(fine.length, 17);
    const capped = AutoMovieGeometryVesselContents.stream({
      from: vector(0, 1, 0),
      velocity: vector(0, 0, 0),
      gravity: vector(0, -9.81, 0),
      flow: 1e-4,
      falls: 0.5,
      maxRadius: 0.01,
    });
    near(capped[0]!.radius, 0.01, 1e-12);
    assert.deepEqual(
      AutoMovieGeometryVesselContents.stream({
        from: vector(),
        velocity: vector(1, 0, 0),
        gravity: vector(0, 0, 0),
        flow: 1e-4,
        falls: 1,
      }),
      [],
    );
    assert.deepEqual(
      AutoMovieGeometryVesselContents.stream({
        from: vector(),
        velocity: vector(1, 0, 0),
        gravity: vector(0, -9.81, 0),
        flow: 1e-4,
        falls: 0,
      }),
      [],
    );
  });
});
