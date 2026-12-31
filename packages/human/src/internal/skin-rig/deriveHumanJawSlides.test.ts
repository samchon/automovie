import { AutoMovieGeometrySolidQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieQuaternionTuple, AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "./HUMAN_SKIN_ACCURACY";
import type { IHumanJawRig } from "./IHumanJawRig";
import { deriveHumanJawSlides } from "./deriveHumanJawSlides";

function motion(channel: string, degrees: number, residual: AutoMovieVector3Tuple): IHumanJawRig.IMotion {
  return {
    channel, residual, flexion: degrees, abduction: 0, twist: 0, incisorShift: [0, 0, 0],
    rotation: AutoMovieGeometrySolidQuaternion.fromAxisAngle([0, 0, 1], -degrees),
  };
}

describe("deriveHumanJawSlides", (): void => {
  const jaws: IHumanJawRig.IMotion[] = [
    motion("jawOpen", 20, [0.019, -0.008, 0]), motion("jawLeft", 0, [0.004, 0, -0.007]),
    motion("jawRight", 0, [0.004, 0, 0.007]), motion("jawForward", 5, [0, 0, 0]),
  ];

  test("carries the residual slide under the turned jaw, whatever the bone's rest turn", (): void => {
    for (const [rest, link] of [[0, "tongueBase"], [35, "beard"]] as const) {
      const frame: AutoMovieQuaternionTuple = AutoMovieGeometrySolidQuaternion.fromAxisAngle([0, 0, 1], rest);
      const { motions } = deriveHumanJawSlides(jaws, frame, link, HUMAN_SKIN_ACCURACY);
      assert.deepEqual([...motions.keys()], ["jawOpen", "jawLeft", "jawRight"]);
      for (const { channel, flexion, residual } of jaws.slice(0, 3)) {
        const { joint, translation } = motions.get(channel)!;
        assert.equal(joint, link);
        // Both turns are about +Z, so their angles add.
        const world = AutoMovieGeometrySolidQuaternion.rotate(
          AutoMovieGeometrySolidQuaternion.fromAxisAngle([0, 0, 1], rest - flexion),
          [translation!.x, translation!.y, translation!.z],
        );
        world.forEach((value, k): void => assert.ok(Math.abs(value - residual[k]!) <= 1e-15, `${channel} axis ${k}`));
      }
    }
  });

  test("ranges the link over every sum of the slides", (): void => {
    const { motions, range } = deriveHumanJawSlides(jaws, [0, 0, 0, 1], "tongueBase", HUMAN_SKIN_ACCURACY);
    const slides = [...motions.values()].map(({ translation }) => translation!);
    for (let mask = 0; mask < 8; ++mask)
      for (const axis of ["x", "y", "z"] as const) {
        const sum: number = slides.reduce((total, slide, k) => total + (mask & (1 << k) ? slide[axis] : 0), 0);
        assert.ok(sum >= range.min[axis] - 1e-15 && sum <= range.max[axis] + 1e-15, `${axis} at ${mask}`);
      }
    assert.deepEqual([range.min.x, range.max.y], [0, 0]);
  });
});
