import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieSunDirection, IAutoMovieVector3 } from "@automovie/interface";
import { sunDirection } from "./sunDirection";

function context(up: IAutoMovieVector3, north: IAutoMovieVector3): IAutoMovieSunDirection.IProps["context"] {
  return { ground: { up, elevation: 0 }, north };
}

function close(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(Math.abs(actual.x - expected.x) < 1e-12 && Math.abs(actual.y - expected.y) < 1e-12 && Math.abs(actual.z - expected.z) < 1e-12, `${actual.x}, ${actual.y}, ${actual.z}`);
}

describe("sunDirection", (): void => {
  const yUp = context({ x: 0, y: 2, z: 0 }, { x: 0, y: 0, z: -1 });

  test("points along north at azimuth 0 and east of north at azimuth 90", (): void => {
    close(sunDirection({ context: yUp, position: { zenith: 90, azimuth: 0, elevation: 0 } }), { x: 0, y: 0, z: -1 });
    // east = north x up = (0,0,-1) x (0,1,0) = (1,0,0)
    close(sunDirection({ context: yUp, position: { zenith: 90, azimuth: 90, elevation: 0 } }), { x: 1, y: 0, z: 0 });
  });

  test("points up at elevation 90 and splits the heading at 30 degrees", (): void => {
    close(sunDirection({ context: yUp, position: { zenith: 0, azimuth: 45, elevation: 90 } }), { x: 0, y: 1, z: 0 });
    close(sunDirection({ context: yUp, position: { zenith: 60, azimuth: 180, elevation: 30 } }), { x: 0, y: 0.5, z: Math.sqrt(3) / 2 });
  });

  test("projects a tilted north onto the ground plane", (): void => {
    const tilted = context({ x: 0, y: 1, z: 0 }, { x: 0, y: 5, z: -1 });
    close(sunDirection({ context: tilted, position: { zenith: 90, azimuth: 0, elevation: 0 } }), { x: 0, y: 0, z: -1 });
  });

  test("refuses a north parallel to up", (): void => {
    assert.throws(
      (): unknown => sunDirection({ context: context({ x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: 1e-7 }), position: { zenith: 90, azimuth: 0, elevation: 0 } }),
      /parallel/,
    );
  });
});
