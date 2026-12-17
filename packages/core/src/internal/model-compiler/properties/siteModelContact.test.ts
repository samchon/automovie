import { vclose } from "@automovie/config";
import type {
  IAutoMovieAffordance,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { siteModelContact } from "./siteModelContact";

/** A site at (1, 2, 3) turned a quarter about +Z, so that +X points up. */
function declare(
  fields: Pick<IAutoMovieAffordance, "kind"> & Partial<IAutoMovieAffordance>,
): IAutoMovieAffordance {
  return {
    id: "site",
    frame: {
      translation: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
    ...fields,
  };
}

function locate(
  affordance: IAutoMovieAffordance,
  u?: number,
  v?: number,
): IAutoMovieTransform {
  const result = siteModelContact("thing", affordance, u, v);
  assert.ok(result.success);
  return result.value;
}

function reaches(
  affordance: IAutoMovieAffordance,
  [u, v]: readonly [number?, number?],
  expected: IAutoMovieVector3,
): void {
  assert.ok(
    vclose(locate(affordance, u, v).translation, expected, 1e-12),
    JSON.stringify([affordance.kind, u, v]),
  );
}

describe("siteModelContact", () => {
  it("spans each kind's extent from 0 to 1 in its own turned axes", () => {
    const bar: IAutoMovieAffordance = declare({ kind: "bar", length: 2 });
    reaches(bar, [0], { x: 1, y: 1, z: 3 });
    reaches(bar, [], { x: 1, y: 2, z: 3 });
    reaches(bar, [1], { x: 1, y: 3, z: 3 });
    const plate: IAutoMovieAffordance = declare({
      kind: "surface",
      width: 4,
      depth: 2,
    });
    reaches(plate, [], { x: 1, y: 2, z: 3 });
    reaches(plate, [0, 1], { x: 1, y: 0, z: 4 });
    const seat: IAutoMovieAffordance = declare({
      kind: "seat",
      width: 4,
      depth: 2,
    });
    reaches(seat, [1, 0], { x: 1, y: 4, z: 3 });
    reaches(seat, [1, 1], { x: 1, y: 4, z: 1 });
    const door: IAutoMovieAffordance = declare({
      kind: "aperture",
      width: 1,
      height: 2,
    });
    reaches(door, [0.5, 1], { x: -1, y: 2, z: 3 });
  });

  it("runs once around a wheel with +Y outward and +X along the rim", () => {
    const wheel: IAutoMovieAffordance = declare({ kind: "wheel", radius: 0.5 });
    const { translation } = wheel.frame;
    for (const u of [0, 0.25, 0.4, 1]) {
      const { translation: rim, rotation } = locate(wheel, u);
      const out: IAutoMovieVector3 = rotateVector(rotation, {
        x: 0,
        y: 1,
        z: 0,
      });
      assert.ok(
        vclose(
          rim,
          {
            x: translation.x + 0.5 * out.x,
            y: translation.y + 0.5 * out.y,
            z: translation.z + 0.5 * out.z,
          },
          1e-12,
        ),
      );
      // A small step on runs along +X.
      const step: number = 1e-5;
      const { translation: next } = locate(
        wheel,
        u === 1 ? 1 : u + step,
      );
      const { translation: last } = locate(
        wheel,
        u === 1 ? 1 - step : u,
      );
      const arc: number = 2 * Math.PI * 0.5 * step;
      const along: IAutoMovieVector3 = rotateVector(rotation, {
        x: 1,
        y: 0,
        z: 0,
      });
      assert.ok(
        vclose(
          {
            x: (next.x - last.x) / arc,
            y: (next.y - last.y) / arc,
            z: (next.z - last.z) / arc,
          },
          along,
          1e-4,
        ),
      );
    }
  });

  it("refuses each coordinate off the site", () => {
    const result = siteModelContact(
      "thing",
      declare({ kind: "bar", length: 2 }),
      -0.1,
      NaN,
    );
    assert.ok(!result.success);
    assert.deepEqual(
      result.errors.map(({ axis }) => axis),
      ["site.u", "site.v"],
    );
  });
});
