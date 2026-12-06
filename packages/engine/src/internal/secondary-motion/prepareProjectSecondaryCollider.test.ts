import type {
  IAutoMovieSecondaryChain,
  IAutoMovieVector3,
} from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareProjectSecondaryCollider } from "./prepareProjectSecondaryCollider";

const base: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const length = 0.5;
const padding = 0.05;

describe("prepareProjectSecondaryCollider", () => {
  test("takes the nearest plane, sphere, and capsule rims on the length sphere", () => {
    const tip = { x: 0.4, y: -0.3, z: 0 };
    const radius = 0.4;
    const offset = 0.3;
    const reach = radius + padding;
    // Subtract the segment sphere from the inflated collider sphere equation.
    const y = (reach ** 2 - offset ** 2 - length ** 2) / (2 * offset);
    const sphericalRim = { x: Math.sqrt(length ** 2 - y ** 2), y, z: 0 };
    const cases: readonly [IAutoMovieSecondaryChain.ICollider, IAutoMovieVector3][] = [
      [
        { type: "plane", point: base, normal: up },
        { x: Math.sqrt(length ** 2 - padding ** 2), y: padding, z: 0 },
      ],
      [
        { type: "sphere", centre: { x: 0, y: -offset, z: 0 }, radius },
        sphericalRim,
      ],
      [
        {
          type: "capsule",
          from: { x: 0, y: -offset, z: -0.2 },
          to: { x: 0, y: -offset, z: 0.2 },
          radius,
        },
        sphericalRim,
      ],
    ];
    for (const [collider, expected] of cases) {
      const project = prepareProjectSecondaryCollider(collider);
      assert.ok(vclose(project(padding, base, length, tip), expected, 1e-12));
    }
  });

  test("leaves clear tips unchanged and chooses maximum clearance when the whole sphere is blocked", () => {
    const project = prepareProjectSecondaryCollider({
      type: "plane",
      point: base,
      normal: up,
    });
    const clear = { x: 0, y: length, z: 0 };
    assert.equal(project(padding, base, length, clear), clear);

    const submerged = { x: 0, y: -2, z: 0 };
    const result = project(padding, submerged, length, { ...submerged, x: length });
    assert.ok(vclose(result, { x: 0, y: -1.5, z: 0 }, 1e-12));
  });

  test("keeps the tip when a concentric sphere has equal depth in every direction", () => {
    const project = prepareProjectSecondaryCollider({
      type: "sphere",
      centre: base,
      radius: 1,
    });
    const tip = { x: length, y: 0, z: 0 };
    assert.equal(project(padding, base, length, tip), tip);
  });
});
