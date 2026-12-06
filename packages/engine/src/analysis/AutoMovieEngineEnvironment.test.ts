import type {
  IAutoMovieEnvironmentContext,
  IAutoMovieReferenceGround,
  IAutoMovieSunPosition,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import {
  throwsError,
} from "../../../../tooling/test-runner/src/support/throwsError";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineEnvironment } from "../index";

describe("AutoMovieEngineEnvironment", (): void => {
  test("orients sun positions in a ground-relative frame", (): void => {
    const site: Pick<IAutoMovieEnvironmentContext, "north" | "ground"> = {
      north: { x: 0, y: 0, z: -1 },
      ground: { up: { x: 0, y: 1, z: 0 }, elevation: 0 },
    };
    function toward(
      context: Pick<IAutoMovieEnvironmentContext, "north" | "ground">,
      azimuth: number,
      elevation: number,
    ): IAutoMovieVector3 {
      return AutoMovieEngineEnvironment.sunDirection({
        context,
        position: { zenith: 90 - elevation, azimuth, elevation },
      });
    }

    assert.equal(
      vclose(toward(site, 90, 0), { x: 1, y: 0, z: 0 }, 1e-12),
      true,
      "east on the horizon is +X",
    );
    assert.equal(
      vclose(toward(site, 0, 0), { x: 0, y: 0, z: -1 }, 1e-12),
      true,
      "north on the horizon is -Z",
    );
    assert.equal(
      vclose(toward(site, 180, 30), { x: 0, y: 0.5, z: Math.sqrt(3) / 2 }, 1e-12),
      true,
      "south at thirty degrees rises toward +Z",
    );

    assert.ok(vclose(toward(site, 0, 90), { x: 0, y: 1, z: 0 }, 1e-12));
    assert.ok(
      vclose(toward(site, 0, 45), { x: 0, y: Math.SQRT1_2, z: -Math.SQRT1_2 }, 1e-12),
    );
    const raised: Pick<IAutoMovieEnvironmentContext, "north" | "ground"> = {
      north: { x: 0, y: 5, z: -2 },
      ground: { up: { x: 0, y: 3, z: 0 }, elevation: 0 },
    };
    assert.equal(
      vclose(toward(raised, 135, 20), toward(site, 135, 20), 1e-12),
      true,
      "only north's ground-plane part and up's direction are read",
    );

    assert.deepEqual(
      [
        throwsError(
          (): IAutoMovieVector3 =>
            toward({ ...site, north: { x: 0, y: 2, z: 0 } }, 90, 0),
          "north",
        ),
        throwsError(
          (): IAutoMovieVector3 =>
            toward({ ...site, north: { x: 0, y: -3, z: 0 } }, 90, 0),
          "north",
        ),
      ],
      [true, true],
      "north parallel to up is refused",
    );

    const tilted: Pick<IAutoMovieEnvironmentContext, "north" | "ground"> = {
      north: { x: 1, y: 0.2, z: -1 },
      ground: { up: { x: 0.1, y: 1, z: 0.05 }, elevation: 0 },
    };
    const position: IAutoMovieSunPosition = { zenith: 60, azimuth: 135, elevation: 30 };
    const direction: IAutoMovieVector3 = AutoMovieEngineEnvironment.sunDirection({
      context: tilted,
      position,
    });
    const up: number = Math.hypot(0.1, 1, 0.05);
    const fromUp: number =
      (Math.acos(
        (direction.x * 0.1 + direction.y * 1 + direction.z * 0.05) / up,
      ) *
        180) /
      Math.PI;
    assert.equal(
      nclose(Math.hypot(direction.x, direction.y, direction.z), 1, 1e-12),
      true,
      "the direction is a unit vector",
    );
    assert.equal(
      nclose(fromUp, position.zenith, 1e-9),
      true,
      "its angle from up is the solved zenith",
    );
  });

  test("skyward holds for a direction with a positive component along the ground's up", (): void => {
    const ground: IAutoMovieReferenceGround = {
      up: { x: 0, y: 2, z: 0 },
      elevation: 5,
    };
    assert.equal(
      AutoMovieEngineEnvironment.skyward({ x: 1, y: 0.1, z: 0 }, ground),
      true,
      "above the horizon",
    );
    assert.equal(
      !AutoMovieEngineEnvironment.skyward({ x: 1, y: 0, z: 0 }, ground),
      true,
      "on the horizon",
    );
    assert.equal(
      !AutoMovieEngineEnvironment.skyward({ x: 0, y: -1, z: 0 }, ground),
      true,
      "below the horizon",
    );
  });
});
