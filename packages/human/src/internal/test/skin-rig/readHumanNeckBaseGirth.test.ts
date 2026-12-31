import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareHumanSkinContours } from "../../garment-wearer/prepareHumanSkinContours";
import { readHumanNeckBaseGirth } from "./readHumanNeckBaseGirth";

const RADIUS: number = 55;
const SIDE: number = 1400;
const SEGMENTS: number = 360;
/** Chords fall short of a circle's arc by this share, and of an ellipse's by no more than twice as much. */
const CHORD: number = 2 * (1 - AutoMovieGeometryMath.sin(Math.PI / SEGMENTS) / (Math.PI / SEGMENTS));

/** Read the tape of a round upright neck, which has shoulders three times as wide under a height. */
function read(cervicale: number, shoulder: number, segments: number = SEGMENTS, first: number = 0): number {
  const levels: readonly (readonly [height: number, breadth: number])[] =
    [[shoulder - 200, 3], [shoulder, 3], [shoulder + 1, 1], [SIDE + 200, 1]];
  const positions: number[] = levels.flatMap(([height, breadth]) => Array.from({ length: segments }, (_, i) => {
    const turn: number = 2 * Math.PI * (i + first) / segments;
    return [breadth * RADIUS * AutoMovieGeometryMath.cos(turn), height, RADIUS * AutoMovieGeometryMath.sin(turn)];
  }).flat());
  const indices: number[] = levels.slice(1).flatMap((_, row) => Array.from({ length: segments }, (__, i) => {
    const [a, b]: [number, number] = [row * segments + i, row * segments + (i + 1) % segments];
    return [a, b, b + segments, a, b + segments, a + segments];
  }).flat());
  const neckBack: IAutoMovieVector3 = { x: 0, y: cervicale, z: -RADIUS };
  const tape = readHumanNeckBaseGirth({
    cut: prepareHumanSkinContours({ positions: Float64Array.from(positions), indices: Uint32Array.from(indices) }),
    neckBack, sideNeckCenter: { x: 0, y: SIDE, z: 0 },
  });
  assert.ok(tape.included > 0);
  assert.ok(tape.left.x > 0 && tape.right.x < 0);
  assert.ok(Math.abs(tape.left.y - SIDE) < 1e-9 && Math.abs(tape.right.y - SIDE) < 1e-9);
  assert.ok(Math.abs(tape.left.z) < 1e-9 && Math.abs(tape.right.z) < 1e-9);
  return tape.girth;
}

function near(drawn: number, expected: number): void {
  assert.ok(drawn <= expected + 1e-2 && drawn >= expected * (1 - CHORD) - 1e-2, `${drawn} for ${expected}`);
}

describe("readHumanNeckBaseGirth", (): void => {
  test.each([false, true])("the wider neck carries the sides under a longer jaw contour, reversed %s", (reverse) => {
    const ring = (x: number, z: number, dx: number, dz: number) => ({
      points: [[x - dx, z], [x, z - dz], [x + dx, z], [x, z + dz]]
        .map(([left, front]) => ({ x: left!, y: SIDE, z: front! })),
      chords: [[0, 1], [1, 2], [2, 3], [3, 0]] as const,
      faces: [0, 1, 2, 3],
    });
    const neck = ring(0, 0, 60, 48);
    const jaw = ring(0, 24, 52, 72);
    const arm = ring(180, 0, 40, 35);
    const rings = [neck, jaw, arm];
    if (reverse) rings.reverse();
    const tape = readHumanNeckBaseGirth({
      cut: () => rings,
      neckBack: { x: 0, y: SIDE, z: -48 },
      sideNeckCenter: { x: 0, y: SIDE, z: 0 },
    });
    assert.deepEqual([tape.left.x, tape.right.x, tape.middle.z], [60, -60, 0]);
    // Both contours still support the tape. The jaw projects forward to 96.
    assert.ok(tape.girth > 4 * Math.sqrt(60 ** 2 + 48 ** 2));
  });

  test("goes level round a neck whose points lie at one height", (): void => {
    near(read(SIDE, SIDE - 150), 2 * Math.PI * RADIUS);
  });

  test("follows the plane of the back and side points on to the front", (): void => {
    // A plane that falls by sqrt(3) radii over one radius cuts the round neck in an ellipse twice as long
    // as it is wide, whose whole way round is 9.688448220547675 radii.
    near(read(SIDE + Math.sqrt(3) * RADIUS, SIDE - 150), 9.688448220547675 * RADIUS);
  });

  test("does not hang on the corner of a face that lies farthest out", (): void => {
    // Thirty-six corners lie 9.6 mm apart. Turned by half a side, two of them are farthest out, 4.8 mm before and behind the middle.
    const [on, between]: [number, number] = [0, 0.5].map((first) => read(SIDE + RADIUS, SIDE - 150, 36, first)) as [number, number];
    assert.ok(Math.abs(on - between) < 1, `${on} and ${between}`);
  });

  test("leaves out the shoulders beside the neck", (): void => {
    // The plane falls into the shoulders ahead of the side points. At most the front corners of the neck's own
    // breadth are added to the tape without shoulders.
    const [drawn, bare]: [number, number] = [read(SIDE + 20, SIDE - 5), read(SIDE + 20, SIDE - 150)];
    assert.ok(drawn <= bare + 2 * (2 - Math.PI / 2) * RADIUS * Math.sqrt(1 + (20 / RADIUS) * (20 / RADIUS)), `${drawn} for ${bare}`);
  });
});
