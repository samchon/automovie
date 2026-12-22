import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader, IAutoMovieRigidTransform as Frame } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { measureSpeed } from "./measureSpeed";

/** A reader that shows nothing but one shape on its way. */
function reader(at: (second: number) => Frame): Reader {
  return { read: ({ filmSecond }: Reader.IInstant) => ({ success: true, value: { filmSecond, performers: [],
    shapes: [{ id: "arm", frame: at(filmSecond) }] } }) } as unknown as Reader;
}
const REACHES = new Map([["arm", 0.5]]);
const about = Q.prepareAxisAngle({ x: 0, y: 0, z: 1 });

describe("measureSpeed", () => {
  it("adds the speed of a turn at the farthest point to that of the frame", () => {
    // 2 m/s along, and 90 degrees a second at 0.5 m.
    const speed = measureSpeed(reader((second) => ({ position: { x: 2 * second, y: 0, z: 0 }, rotation: about(90 * second) })),
      REACHES, 0, 1)!;
    assert.ok(Math.abs(speed - (2 + 0.5 * Math.PI / 2)) < 1e-9, `${speed}`);
  });

  it("covers the greatest speed between two readings and exceeds it little", () => {
    // A swing of 0.3 m at 1.5 Hz passes its middle at 0.9 pi m/s.
    const peak: number = 0.3 * 3 * Math.PI;
    const speed = measureSpeed(reader((second) => ({ position: { x: 0.3 * Math.sin(3 * Math.PI * second), y: 0, z: 0 },
      rotation: Q.identity() })), REACHES, 0.013, 1.2)!;
    assert.ok(speed >= peak && speed < 1.12 * peak, `${speed}, ${peak}`);
  });

  it("measures nothing where a shape is not shown", () => {
    assert.equal(measureSpeed(reader(() => ({ position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() })),
      new Map([["leg", 0.5]]), 0, 1), null);
  });
});
