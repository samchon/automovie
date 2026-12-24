import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { nclose } from "@automovie/config";

import { HUMAN_TEST_FACES } from "../test/skin-rig/HUMAN_TEST_FACES";
import { HUMAN_LIP_OPENING } from "./HUMAN_LIP_OPENING";
import type { IHumanJawRig } from "./IHumanJawRig";
import { prepareHumanLipOpening } from "./prepareHumanLipOpening";

describe.each(Object.entries(HUMAN_TEST_FACES))("prepareHumanLipOpening on a %s face", (_size, { mouth }): void => {
  /** The front of the lips, their line, the border's depth under it and the corners' way aside, metres. */
  const x: number = mouth.front / 1000;
  const y: number = mouth.stomion / 1000;
  const depth: number = mouth.lower / 1000;
  const corner: number = mouth.width / 1000;

  test("the lower lip turns and sinks with the jaw, the upper one stays and the corners share the way", (): void => {
    // Both corners, the centres of both rims, the lower rim halfway to a corner,
    // a vertex of the lining, and the border of the lower lip.
    const points: readonly AutoMovieVector3Tuple[] = [
      [x, y, -corner], [x, y, corner], [x, y, 0], [x, y, 0],
      [x, y, 0.5 * corner], [x, y, 0], [x, y - depth, 0],
    ];
    const positions: number[] = points.flat();
    const sides: Int8Array = Int8Array.of(1, 1, 1, -1, -1, 0, 0);
    const lining: Uint8Array = Uint8Array.of(0, 0, 0, 0, 0, 1, 0);
    const [pivotX, pivotY]: readonly [number, number] = [mouth.jaw[0] / 1000, mouth.jaw[1] / 1000];
    const pivot: number[] = [pivotX, pivotY, 0];
    const included: number[] = [];
    const bind: ReturnType<typeof prepareHumanLipOpening> = prepareHumanLipOpening(
      mouth, sides, (): number => mouth.stomion, positions, lining,
      (v: number): void => { included.push(v); }, pivot,
    );
    assert.deepEqual(included, [0, 1, 2, 3, 4, 6]);
    // The opening keeps what it was given.
    positions.fill(99);
    sides.fill(0);
    lining.fill(1);
    pivot.fill(99);

    const [retreat, fall]: readonly [number, number] = [-0.008, -0.020];
    // The condyles slide forward and down.
    const slide: AutoMovieVector3Tuple = [0.018, -0.008, 0];
    const flexion: number = 20;
    const apply: ReturnType<typeof bind> = bind({
      channel: "jawOpen", flexion, abduction: 0, twist: 0,
      rotation: [0, 0, 0, 1], residual: slide, incisorShift: [retreat, fall, 0],
    });
    const soft: Float64Array = new Float64Array(3 * points.length);
    for (const v of [6, 5, 4, 2, 3]) apply(v, points[v]!, points[v]!, soft);
    const near = (v: number, expected: AutoMovieVector3Tuple): void =>
      expected.forEach((value, k): void =>
        assert.ok(nclose(soft[3 * v + k]!, value, 1e-12), `vertex ${v} on axis ${k}: ${soft[3 * v + k]} for ${value}`));

    // A point of the lower lip turns about the jaw's joint, and sinks past the mandible by a share of the incisors' way.
    const angle: number = flexion * Math.PI / 180;
    const way: number = Math.hypot(retreat, fall);
    const sunk = (height: number, share: readonly [number, number]): [number, number] => {
      const [rx, ry]: readonly [number, number] = [x - pivotX, height - pivotY];
      return [
        rx * (Math.cos(angle) - 1) + ry * Math.sin(angle) + slide[0] + share[0] * way,
        ry * (Math.cos(angle) - 1) - rx * Math.sin(angle) + slide[1] + share[1] * way,
      ];
    };
    const { edge, border, corner: shares, slope } = HUMAN_LIP_OPENING;
    const [dx, dy]: [number, number] = sunk(y, [edge[0]!, edge[1]!]);
    near(5, [0, 0, 0]);
    near(2, [0, 0, 0]);
    near(3, [dx, dy, 0]);
    near(6, [...sunk(y - depth, [border[0]!, border[1]!]), 0]);
    // A cubic Hermite from 0 to 1 passes halfway at 1/2 less an eighth of its end slope.
    const half: number = 1 / 2 - slope / 8;
    near(4, [
      dx + half * (shares[0] * dx - dx),
      dy + half * (shares[1] * dy - dy),
      0.5 * shares[2] * Math.hypot(dx, dy),
    ]);
  });

  test("a vertex off the rims moves with the lip it belongs to, not with the side of the contact line", (): void => {
    // Two corners, both centres and a vertex of the lower lip half a millimetre over the contact line.
    const positions: number[] = [x, y, -corner, x, y, corner, x, y, 0, x, y, 0, x, y + 0.0005, 0];
    const sides: Int8Array = Int8Array.of(1, 1, 1, -1, 0);
    const motion: IHumanJawRig.IMotion = {
      channel: "jawOpen", flexion: 0, abduction: 0, twist: 0,
      rotation: [0, 0, 0, 1], residual: [0, 0, 0], incisorShift: [-0.004, -0.01, 0],
    };
    const moved = (near?: Int8Array): number => {
      const soft: Float64Array = new Float64Array(positions.length);
      const rest: number[] = positions.slice(12);
      prepareHumanLipOpening(
        mouth, sides, (): number => mouth.stomion, positions, new Uint8Array(5), (): void => {}, undefined, near,
      )(motion)(4, rest, rest, soft);
      return soft[13]!;
    };
    assert.ok(moved(Int8Array.of(1, 1, 1, -1, -1)) < -0.001);
    assert.ok(nclose(moved(), 0, 1e-12));
  });
});
