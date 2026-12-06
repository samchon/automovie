import type {
  IAutoMovieCameraIntent,
  IAutoMovieFilmOptics,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineCamera } from "../index";

describe("AutoMovieEngineCamera", (): void => {
  test("selects the started lens and projects focus onto the forward axis", (): void => {
    function intent(
      start: number,
      depth: number | null,
      fNumber?: number,
    ): IAutoMovieCameraIntent {
      return {
        start,
        framing: "medium",
        move: "static",
        focus: depth === null ? null : { x: 0, y: 0, z: -depth },
        focalLength: null,
        ...(fNumber === undefined ? {} : { fNumber }),
      };
    }
    function at(
      intents: IAutoMovieCameraIntent[],
      time: number,
      z: number = 0,
    ): IAutoMovieFilmOptics.ILens | null {
      return AutoMovieEngineCamera.resolveAutoMovieLensAt({
        intents,
        time,
        position: { x: 0, y: 0, z },
        forward: { x: 0, y: 0, z: -3 },
      });
    }
    function close(
      lens: IAutoMovieFilmOptics.ILens | null,
      fNumber: number,
      depth: number,
    ): boolean {
      return (
        lens !== null &&
        lens.fNumber === fNumber &&
        nclose(lens.focusDistance, depth, 1e-12)
      );
    }

    // The active intent, listed out of order.
    const both: IAutoMovieCameraIntent[] = [intent(2, 5, 4), intent(0, 3, 2.8)];
    assert.deepEqual(
      [close(at(both, 1), 2.8, 3), close(at(both, 2), 4, 5), at(both, -0.5)],
      [true, true, null],
      "the latest started intent is active",
    );

    // Sharp intents.
    assert.deepEqual(
      [at([intent(0, 3)], 1), at([intent(0, null, 2)], 1)],
      [null, null],
      "no stop or no lens subject resolves sharp",
    );

    // Depth along the forward axis from where the camera stands.
    const aside: IAutoMovieCameraIntent = {
      ...intent(0, 3, 2),
      focus: { x: 0.5, y: 0, z: -3 },
    };
    assert.equal(
      close(at([intent(0, 3, 2)], 1, -1), 2, 2) && close(at([aside], 1), 2, 3),
      true,
      "a dolly shortens the depth and a sideways offset does not change it",
    );

    // Behind the camera.
    assert.deepEqual(
      at([intent(0, 3, 2)], 1, -4),
      null,
      "a mark behind the camera resolves sharp",
    );
  });

  test("eases focus between marks with zero endpoint rates", (): void => {
    const intent: IAutoMovieCameraIntent = {
      start: 0,
      framing: "medium",
      move: "static",
      focus: { x: 0, y: 0, z: -2 },
      focusPull: { start: 1, end: 2, to: { x: 0, y: 0, z: -4 } },
      focalLength: null,
      fNumber: 2,
    };
    function depth(time: number): number | undefined {
      return AutoMovieEngineCamera.resolveAutoMovieLensAt({
        intents: [intent],
        time,
        position: { x: 0, y: 0, z: 0 },
        forward: { x: 0, y: 0, z: -1 },
      })?.focusDistance;
    }
    assert.equal(nclose(depth(0.5)!, 2, 1e-12), true, "holds");
    assert.equal(nclose(depth(1.5)!, 3, 1e-12), true, "middle");
    assert.equal(nclose(depth(2.5)!, 4, 1e-12), true, "lands");
    // Smoothstep u * u * (3 - 2 * u) gives the quarter depth and endpoint rates.
    assert.equal(nclose(depth(1.25)!, 2.3125, 1e-12), true, "quarter");
    const h: number = 1e-4;
    function rate(seconds: number): number {
      return (depth(seconds + h)! - depth(seconds - h)!) / (2 * h);
    }
    assert.equal(Math.abs(rate(1 + h)) < 0.01, true, "rate at start");
    assert.equal(Math.abs(rate(2 - h)) < 0.01, true, "rate at end");
    assert.equal(nclose(rate(1.5), 3, 1e-3), true, "peak rate");
  });
});
