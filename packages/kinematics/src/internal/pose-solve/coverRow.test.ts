import type { IAutoMovieRig, IAutoMovieRigSurface, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { meetsPose } from "./meetsPose";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";

describe("A sliding edge kept on a surface", (): void => {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

  function slide(bed: IAutoMovieRigSurface, points: readonly IAutoMovieVector3[], radius: number) {
    const chain = drawChain("cart", [{
      length: 1,
      motion: { type: "axes", axes: [{
        id: "turn", motion: "slide", direction: { x: 1, y: 0, z: 0 },
        range: { least: -2, most: 2 }, rest: 0,
      }] },
    }], {
      sites: [
        { id: "bed", on: { type: "link", id: "base", frame }, surface: bed, material: "steel" },
        { id: "rim", on: { type: "link", id: "link-1", frame }, material: "steel",
          surface: { type: "line", points, radius, closed: false } },
      ],
      relations: [{ type: "covered", id: "lies", of: "rim", on: "bed", tolerance: 0.001 }],
    });
    const rig: IAutoMovieRig = bed.type !== "solid" ? chain : {
      ...chain,
      links: chain.links.map((link) => link.id !== "base" ? link : {
        ...link, solids: [{
          kind: "box", id: bed.solid, transform: frame, material: "steel", halfExtents: { x: 1, y: 1, z: 1 },
        }],
      }),
    };
    const stated = stateBodies({ bodies: [{ rig, fixed: true }], statements: [] });
    const props = askPose(stated);
    const problem = stateProblem(props);
    const rows = readState(problem, stated.pose).rows.flat();
    const row = rows.find((one) => one.limit?.part === "lies" && one.upper === Infinity && one.value < -0.001);
    assert.ok(row);
    assert.equal(meetsPose(props, stated.pose, 1), false);
    return {
      miss: -row.value,
      slope: row.change[0]! * row.tolerance / problem.freedoms[0]!.scale,
      meets: (by: number) => meetsPose(props, {
        bodies: stated.pose.bodies.map((one) => ({ ...one, values: Float64Array.of(by) })),
      }, 1),
    };
  }

  test("the middle of a line leaves a concave bed while both ends stay inside", (): void => {
    const points = [{ x: 1.9, y: 0, z: 0.9 }, { x: 0.9, y: 0, z: 1.9 }];
    for (const edge of [points, [...points].reverse()]) {
      const { miss, slope, meets } = slide({ type: "patch", outline: [
        { x: 0, z: 0 }, { x: 2, z: 0 }, { x: 2, z: 1 }, { x: 1, z: 1 }, { x: 1, z: 2 }, { x: 0, z: 2 },
      ] }, edge, 0);
      assert.ok(Math.abs(miss - 0.4) <= 0.001 / 64);
      // The peak on x + z = 2.8 + displacement is at x = z.
      assert.ok(Math.abs(slope + 0.5) <= (0.001 / 64) / (2 * 0.000125) + 1e-9);
      assert.equal(meets(-0.85), true);
    }
  });

  test("two offsets of 0.8 mm exceed the 1 mm distance together", (): void => {
    const { miss, meets } = slide({ type: "patch", outline: [
      { x: -1, z: -1 }, { x: 1, z: -1 }, { x: 1, z: 1 }, { x: -1, z: 1 },
    ] }, [-0.1, 0.1].map((z) => ({ x: 1.0008, y: 0.0008, z })), 0);
    assert.ok(Math.abs(miss - 0.0008 * Math.SQRT2) < 1e-12);
    assert.equal(meets(-0.01), true);
  });

  test("the outside of a rail and the side of a box both constrain the slide", (): void => {
    const rail = { type: "line", closed: false, radius: 0.1, points: [-1, 1].map((z) => ({ x: 0, y: 0, z })) } as const;
    const box = { type: "solid", solid: "block" } as const;
    for (const [bed, x] of [[rail, 0.31], [box, 1.21]] as const) {
      const { miss, slope, meets } = slide(bed, [-0.1, 0.1].map((z) => ({ x, y: 0, z })), 0.01);
      assert.ok(Math.abs(miss - 0.2) < 1e-12);
      assert.ok(Math.abs(slope + 1) < 1e-9);
      assert.equal(meets(-0.2), true);
    }
  });
});
