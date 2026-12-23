import assert from "node:assert/strict";
import { test } from "vitest";

import { placement } from "./placement";
import type { IAutoMovieLoftCapSource } from "../../../geometry/loft/IAutoMovieLoftCapSource";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";

test("frame, centroid and lift use one bracket search for each new station", (): void => {
  let middle: number = 0;
  const chain: IAutoMovieLoftChain = {
    name: "column", basis: "spline", order: 4, rule: "polar", samples: 4,
    layers: [0, 1, 2, 3, 4].map((station: number): IAutoMovieLoftChain.ILayer => ({
      get y(): number {
        if (station === 2) ++middle;
        return station;
      },
      coefficients: [1, 0, -1, 0, 0, 1, 0, -1],
      slopes: new Array<number>(8).fill(0),
      lift: [1, 1, 1, 1], liftSlopes: [0, 0, 0, 0],
    })),
  };
  for (const s of [3.5, 0.5]) {
    const result: ReturnType<typeof placement> = placement(chain, s);
    assert.ok(result.success);
    // Opposing controls cancel and every lift is exactly 1 mm along +Y.
    const [x, y, z] = result.value.axis;
    assert.ok(Object.is(x, 0) && Object.is(y, s + 1) && Object.is(z, 0));
  }
  assert.equal(middle, 2);
});

test("placement snaps only outward roundoff to one principal section on both ends", (): void => {
  let capReads: number = 0;
  function cap(station: number, adjacent: number): IAutoMovieLoftCapSource.ISource {
    return {
      station, adjacent, point: [0, station, 0], boundary: "", scalar: "",
      axis: {
        at(s: number): IAutoMovieLoftSectionFrame {
          ++capReads;
          return { origin: [0, s, 0], u: [1, 0, 0], v: [0, 0, 1] };
        },
      },
    };
  }
  const chain: IAutoMovieLoftChain = {
    name: "capped", basis: "spline", order: 4, rule: "polar", samples: 4,
    layers: [0, 10].map((y: number): IAutoMovieLoftChain.ILayer => ({
      y, coefficients: [1, 0, -1, 0, 0, 1, 0, -1], slopes: new Array<number>(8).fill(0),
    })),
    pole: { end: "top", point: [0, 12, 0], source: cap(12, 10) },
    opposite: { end: "bottom", point: [0, -2, 0], source: cap(-2, 0) },
  };
  // The horizontal frame copies the accepted height in mm without rounding.
  for (const [station, expected] of [
    [-1e-10, 0], [10 + 1e-10, 10],
    [-1e-9, 0], [10 + 1e-9, 10],
    [+1e-10, +1e-10], [10 - 1e-10, 10 - 1e-10], [-0, -0],
  ] as const) {
    const result: ReturnType<typeof placement> = placement(chain, station);
    assert.ok(result.success);
    assert.ok(Object.is(result.value.frame.origin[1], expected), String(station));
    // Adding the section's two zero offsets turns a negative zero into +0.
    assert.ok(Object.is(result.value.axis[1], expected === 0 ? 0 : expected));
  }
  for (const station of [-2e-9, 10 + 2e-9]) {
    const refusal: ReturnType<typeof placement> = placement(chain, station);
    assert.ok(!refusal.success);
    assert.ok(Object.is(refusal.errors[0]!.value, station));
  }
  assert.equal(capReads, 0);
});
