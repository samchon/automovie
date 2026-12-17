import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelShapeTorus,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import type { IModelSolid } from "../IModelSolid";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import { formModelTorus } from "./formModelTorus";

function torus(
  more: Partial<IAutoMovieModelShapeTorus> = {},
  turns?: number,
): IModelSolid[] {
  return formModelTorus({ type: "torus", radius: 0.5, tube: 0.02, ...more }, turns);
}

function height(solid: IModelSolid): number {
  return (solid.geometry as { shape: { height: number } }).shape.height;
}

/** Where a point of a solid lies in the part. */
function place(solid: IModelSolid, position: IAutoMovieVector3): IAutoMovieVector3 {
  return prepareCompose(solid.local)({
    position,
    rotation: MODEL_ORIGIN.rotation,
  }).position;
}

describe("formModelTorus", () => {
  it("closes a ring of round bars from +X toward +Z", () => {
    const bars: IModelSolid[] = torus({ segments: 8 });
    assert.equal(bars.length, 8);
    bars.forEach((bar, k): void => {
      const next: IModelSolid = bars[(k + 1) % 8]!;
      const end: IAutoMovieVector3 = place(bar, { x: 0, y: height(bar) / 2, z: 0 });
      assert.ok(
        vclose(end, place(next, { x: 0, y: -height(next) / 2, z: 0 }), 1e-12),
      );
      assert.ok(
        vclose(
          end,
          {
            x: 0.5 * Math.cos(((k + 1) * Math.PI) / 4),
            y: 0,
            z: 0.5 * Math.sin(((k + 1) * Math.PI) / 4),
          },
          1e-12,
        ),
      );
    });
  });

  it("puts the middles of the bars on the circle when asked", () => {
    for (const bar of torus({ segments: 12, radii: "face" }))
      assert.ok(nclose(Math.hypot(bar.local.position.x, bar.local.position.z), 0.5, 1e-12));
  });

  it("keeps an undivided circle within a millimetre, in as few quarters as do", () => {
    const sag = (count: number): number => 0.5 * (1 - Math.cos(Math.PI / count));
    const whole: number = torus().length;
    assert.equal(whole % 4, 0);
    assert.ok(sag(whole) <= 0.001 && sag(whole - 4) > 0.001);
    assert.equal(torus({ arc: { from: 0, to: 180 } }).length, whole / 2);
    assert.equal(torus({ arc: { from: 10, to: 370 } }).length, whole);
  });

  it("has a hoop's volume with flat sides, after Pappus", () => {
    const cells: IModelSolid[] = torus({ sides: 8, segments: 360 });
    assert.equal(cells.length, 360);
    const section: number = 4 * 0.02 ** 2 * Math.sin(Math.PI / 4);
    assert.ok(
      nclose(
        cells.reduce((sum, cell): number => sum + cell.volume, 0) /
          (section * Math.PI),
        1,
        1e-4,
      ),
    );
  });

  it("lays a coil's turns on one another", () => {
    const bars: IModelSolid[] = torus(
      { segments: 6, winds: { length: 10 } },
      3,
    );
    assert.equal(bars.length, 18);
    bars.forEach((bar, k): void => {
      assert.ok(
        vclose(
          bar.local.position,
          {
            ...bars[k % 6]!.local.position,
            y: Math.floor(k / 6) * 0.04,
          },
          1e-12,
        ),
      );
    });
  });

  it("rounds the ends of its bars when asked", () => {
    const [flat] = torus({ segments: 6 });
    const [round] = torus({ segments: 6, round: true });
    assert.ok(
      nclose(round!.volume - flat!.volume, (4 / 3) * Math.PI * 0.02 ** 3, 1e-15),
    );
  });

  it("refuses what is no ring", () => {
    assert.throws(() => torus({ tube: 0 }), /no positive length/);
    assert.throws(() => torus({ sides: 8, tube: 0.6, segments: 8 }), /negative/);
    assert.throws(() => torus({ sides: 8, round: true }), /round ends/);
    assert.throws(() => torus({ segments: 2 }), /half a circle/);
    assert.throws(
      () => torus({ arc: { from: 0, to: 90 }, winds: { length: 3 } }),
      /part of a circle/,
    );
  });
});
