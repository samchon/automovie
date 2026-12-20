import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import { nclose, throwsError } from "@automovie/config";

import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanFaceMuzzle } from "./IHumanFaceMuzzle";
import type { IHumanFacePlane } from "./IHumanFacePlane";
import { humanFaceCentresEye } from "./humanFaceCentresEye";
import { humanFaceCentresMuzzle } from "./humanFaceCentresMuzzle";
import { humanFaceCentresNasal } from "./humanFaceCentresNasal";
import { humanFaceCentresOrbit } from "./humanFaceCentresOrbit";
import { humanFaceCentresRing } from "./humanFaceCentresRing";
import { humanFaceCentresWedge } from "./humanFaceCentresWedge";

function assertOrthonormalRightHanded(frame: IAutoMovieHumanSegmentFrame): void {
  const [x, y, z]: readonly AutoMovieVector3Tuple[] = frame.axes;
  assert.ok(nclose(AutoMovieGeometrySolidVector.dot(x, x), 1, 1e-12));
  assert.ok(nclose(AutoMovieGeometrySolidVector.dot(y, y), 1, 1e-12));
  assert.ok(nclose(AutoMovieGeometrySolidVector.dot(z, z), 1, 1e-12));
  assert.ok(nclose(AutoMovieGeometrySolidVector.dot(x, y), 0, 1e-12));
  assert.ok(nclose(AutoMovieGeometrySolidVector.dot(y, z), 0, 1e-12));
  assert.ok(nclose(AutoMovieGeometrySolidVector.dot(z, x), 0, 1e-12));
  const cross: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(x, y);
  assert.ok(nclose(AutoMovieGeometrySolidVector.dot(cross, z), 1, 1e-12));
}

describe("humanFaceCentres", () => {
  test("constructs an orthonormal right-handed orbital frame aligned to the canthal chord", () => {
    const globe: AutoMovieVector3Tuple = [50, 100, 30];
    const endo: AutoMovieVector3Tuple = [62, 99, 15];
    const exo: AutoMovieVector3Tuple = [58, 102, 45];
    const frame: IAutoMovieHumanSegmentFrame = humanFaceCentresEye(
      globe,
      endo,
      exo,
      [1, 0.1, 0],
    );

    assert.deepStrictEqual(frame.origin, globe);
    assertOrthonormalRightHanded(frame);
    // Z axis aligns positively with exocanthion - endocanthion.
    const chord: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
      exo,
      endo,
    );
    assert.ok(
      AutoMovieGeometrySolidVector.dot(frame.axes[2], chord) > 0,
    );
    assert.ok(
      nclose(
        AutoMovieGeometrySolidVector.dot(frame.axes[0], chord),
        0,
        1e-12,
      ),
    );
  });

  test("places the muzzle frame lipMarginTissueMm behind stomion and computes signed cheilion half-breadth", () => {
    const stomion: AutoMovieVector3Tuple = [80, 50, 0];
    const cheilion: AutoMovieVector3Tuple = [72, 48, 25];
    const depth: number = 14;
    const muzzle: IHumanFaceMuzzle = humanFaceCentresMuzzle(
      stomion,
      cheilion,
      [1, 0, 0],
      [0, 0, 1],
      depth,
    );

    assertOrthonormalRightHanded(muzzle.frame);
    assert.deepStrictEqual(muzzle.frame.origin, [80 - depth, 50, 0]);
    assert.ok(nclose(muzzle.half, 25, 1e-12));
  });

  test("planes and dividing surfaces classify interior, boundary, and exterior points accurately", () => {
    const plane: IHumanFacePlane = humanFaceCentresRing(
      [0, 100, 0],
      [0, 200, 0],
      [15, 170, 5],
    );
    assert.deepStrictEqual(plane.normal, [0, 1, 0]);
    assert.ok(nclose(plane.station, -30, 1e-12));
    assert.deepStrictEqual(plane.point, [0, 170, 0]);

    const eyeFrame: IAutoMovieHumanSegmentFrame = humanFaceCentresEye(
      [0, 0, 0],
      [0, 0, -10],
      [0, 0, 10],
      [1, 0, 0],
    );
    const orbit: (p: AutoMovieVector3Tuple) => number = humanFaceCentresOrbit(
      eyeFrame,
      40,
      30,
    );
    assert.ok(orbit([10, 0, 0]) < 0); // Anterior interior
    assert.ok(nclose(orbit([10, 0, 20]), 0, 1e-12)); // Lateral elliptic boundary
    assert.ok(orbit([-5, 0, 0]) > 0); // Posterior to globe plane
    assert.ok(orbit([10, 25, 0]) > 0); // Outside superior margin

    const muzzle: IHumanFaceMuzzle = humanFaceCentresMuzzle(
      [20, 0, 0],
      [20, 0, 22],
      [1, 0, 0],
      [0, 0, 1],
      10,
    );
    const wedge: (p: AutoMovieVector3Tuple) => number = humanFaceCentresWedge(
      muzzle,
      [20, -10, 0],
      [20, 10, 0],
    );
    assert.ok(wedge([20, 0, 0]) < 0); // Inside labial wedge
    assert.ok(wedge([20, 0, 30]) > 0); // Beyond cheilion
    assert.ok(wedge([20, 20, 0]) > 0); // Above subnasale

    const nasal: (p: AutoMovieVector3Tuple) => number = humanFaceCentresNasal(
      [0, 50, 0],
      [0, 0, 0],
      [-10, 5, 15],
    );
    assert.ok(nasal([5, 25, 0]) < 0); // Anterior between subnasale and nasion
    assert.ok(nasal([-15, 25, 0]) > 0); // Posterior to alar-base plane
    assert.ok(nasal([5, 60, 0]) > 0); // Above nasion
    assert.ok(nasal([5, -5, 0]) > 0); // Below subnasale
  });

  test("refuses non-positive orbital extents, negative lip depth, or inverted labial bounds", () => {
    const frame: IAutoMovieHumanSegmentFrame = humanFaceCentresEye(
      [0, 0, 0],
      [0, 0, -10],
      [0, 0, 10],
      [1, 0, 0],
    );
    assert.ok(
      throwsError(() => humanFaceCentresOrbit(frame, 0, 30), "positive"),
    );
    assert.ok(
      throwsError(
        () =>
          humanFaceCentresMuzzle([10, 0, 0], [10, 0, 20], [1, 0, 0], [0, 0, 1], -1),
        "non-negative",
      ),
    );
    const muzzle: IHumanFaceMuzzle = humanFaceCentresMuzzle(
      [20, 0, 0],
      [20, 0, 22],
      [1, 0, 0],
      [0, 0, 1],
      10,
    );
    assert.ok(
      throwsError(
        () => humanFaceCentresWedge(muzzle, [20, 10, 0], [20, -10, 0]),
        "above sublabiale",
      ),
    );
  });
});
