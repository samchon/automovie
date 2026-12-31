import type { IAutoMovieRigForm } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureFormRowMass } from "./measureFormRowMass";

test("an angle section keeps its center and inertia at any size and any distance from its frame", (): void => {
  // Every corner is dyadic, so a small section far from the origin is stated exactly.
  for (const unit of [1, 2 ** -20])
    for (const shift of [0, 1024]) {
      const at = (x: number, y: number) => ({ x: shift + x * unit, y: shift + y * unit });
      const form: IAutoMovieRigForm = {
        channel: "grow", replace: ["angle"], solidId: "angle", material: "steel",
        mass: "volume", restMass: 3, restVolume: 12 * unit * unit * unit,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        rows: [{
          at: 0, travel: 0,
          shape: {
            type: "extrusion", depth: 2 * unit,
            outer: [at(0, 0), at(4, 0), at(4, 1), at(1, 1), at(1, 3), at(0, 3)],
          },
        }],
      };
      const part = measureFormRowMass(form, 0);
      assert.ok(part !== null);
      // A plate of 4 by 1 below one of 1 by 2: the area is 6 and the center (1.5, 1).
      assert.ok(Math.abs(part.mass - 3) <= 1e-12);
      const { x, y, z } = part.centerOfMass;
      // The center is stated beside the shift, whose last place bounds it.
      const place: number = 1e-12 * unit + Number.EPSILON * shift;
      assert.ok(Math.abs(x - shift - 1.5 * unit) <= place);
      assert.ok(Math.abs(y - shift - unit) <= place);
      assert.equal(z, 0);

      // Second moments of area about the center: 4 along y, 8.5 along x and -3 mixed.
      const half: number = 2 * Math.atan2(part.inertiaRotation.z, part.inertiaRotation.w);
      const [c, s] = [Math.cos(half), Math.sin(half)];
      const size: number = part.mass * unit * unit;
      const near = (actual: number, expected: number): void =>
        assert.ok(Math.abs(actual / size - expected) <= 1e-12, `${actual / size} against ${expected}`);
      const { inertia } = part;
      near(c * c * inertia.x + s * s * inertia.y, 4 / 6 + 1 / 3);
      near(s * s * inertia.x + c * c * inertia.y, 8.5 / 6 + 1 / 3);
      near(c * s * (inertia.x - inertia.y), 3 / 6);
      near(inertia.z, 12.5 / 6);
    }
});
