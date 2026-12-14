import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurface } from "./ISurface";
import { fit } from "./fit";
import { StepPlantsFixture } from "../../test/motions/StepPlantsFixture";

const SURFACE: ISurface = {
  origin: { x: 0.5, y: 0.3, z: -1 },
  rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
  width: 0.4,
  depth: 1,
};

/** A sole of local corners placed on the surface. */
function sole(
  x: readonly [number, number],
  z: readonly [number, number],
): IAutoMovieVector3[] {
  return [
    { x: x[0], y: 0, z: z[0] },
    { x: x[1], y: 0, z: z[0] },
    { x: x[0], y: 0, z: z[1] },
    { x: x[1], y: 0, z: z[1] },
  ].map(
    (p: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieCoreVector3.add(
        SURFACE.origin,
        AutoMovieCoreQuaternion.rotateVector(SURFACE.rotation, p),
      ),
  );
}

describe("fit", () => {
  test("shifts an overhanging sole just onto the face along the face's axes", () => {
    const footprint: IAutoMovieVector3[] = sole([0.1, 0.3], [0.3, 0.6]);
    const shift: IAutoMovieVector3 | null = fit(SURFACE, footprint);
    assert.ok(shift !== null);
    // Local shift (-0.1, 0, -0.1), turned a quarter about up: local +X is
    // world -Z and local +Z is world +X.
    assert.ok(vclose(shift!, { x: -0.1, y: 0, z: 0.1 }));
  });

  test("leaves a contained sole in place", () => {
    assert.ok(
      vclose(fit(SURFACE, sole([-0.1, 0.1], [-0.2, 0.2]))!, { x: 0, y: 0, z: 0 }),
    );
  });

  test("cannot contain a sole wider than the face", () => {
    assert.equal(fit(SURFACE, sole([-0.3, 0.3], [0, 0.1])), null);
  });
});

describe("fit on a quarter-turned deck", () => {
  const { QUARTER, TREAD, near } = StepPlantsFixture;
  /** A 0.2 m wide deck at the tread's place. */
  const deck: ISurface = { ...TREAD, width: 0.2, depth: 0.5 };
  /** A 0.1 m wide, 0.2 m long sole centred 0.07 m off the deck's centre across it. */
  const sole: IAutoMovieVector3[] = [0.02, 0.12].flatMap((x) =>
    [-0.1, 0.1].map((z) =>
      AutoMovieCoreVector3.add(deck.origin, AutoMovieCoreQuaternion.rotateVector(deck.rotation, { x, y: 0, z })),
    ),
  );

  test("moves an overhanging sole inward by its overhang in the face's frame", () => {
    // The sole's outer edge at 0.12 m passes the 0.1 m half width by 0.02 m.
    assert.ok(near(fit(deck, sole)!, AutoMovieCoreQuaternion.rotateVector(QUARTER, { x: -0.02, y: 0, z: 0 })));
  });

  test("leaves a contained sole in place", () => {
    assert.ok(near(fit({ ...deck, width: 0.3 }, sole)!, { x: 0, y: 0, z: 0 }));
  });

  test("refuses a sole wider than its face", () => {
    assert.equal(fit({ ...deck, width: 0.09 }, sole), null);
  });
});
