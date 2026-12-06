import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { ISite } from "../human-arm-trajectory-model/ISite";
import { compareHumanArmSite } from "./compareHumanArmSite";

describe("compareHumanArmSite", () => {
  const site = (overrides: Partial<ISite> = {}): ISite => ({
    point: { x: 0.2, y: 1.1, z: 0.3 },
    contact: { x: 0, y: -0.08, z: 0 },
    disc: 0.001,
    ...overrides,
  });

  test("orders by the point, then the contact, the disc and the rotation", () => {
    // Each row: the lesser site first, differing from the greater from that field on.
    const rows: readonly (readonly [string, ISite, ISite])[] = [
      [
        "point over contact",
        site({ point: { x: 0.1, y: 1.1, z: 0.3 }, contact: { x: 9, y: 0, z: 0 } }),
        site({ contact: { x: -9, y: 0, z: 0 } }),
      ],
      [
        "contact over disc",
        site({ contact: { x: -0.01, y: -0.08, z: 0 }, disc: 9 }),
        site({ disc: 0 }),
      ],
      [
        "disc over rotation",
        site({ disc: 0, rotation: { x: 1, y: 0, z: 0, w: 0 } }),
        site({ disc: 0.002 }),
      ],
      ["a free rotation first", site(), site({ rotation: { x: -1, y: 0, z: 0, w: 0 } })],
      [
        "the rotation's components",
        site({ rotation: { x: 0, y: -0, z: 0, w: 1 } }),
        site({ rotation: { x: 0, y: 0, z: 0, w: 1 } }),
      ],
    ];
    for (const [name, lesser, greater] of rows)
      assert.deepStrictEqual(
        [compareHumanArmSite(lesser, greater), compareHumanArmSite(greater, lesser)],
        [-1, 1],
        name,
      );
    assert.equal(compareHumanArmSite(site(), site()), 0);
  });

  test("reads no field beyond the site's own placement", () => {
    // A site's limits, skin distance and freedom do not order it.
    assert.equal(
      compareHumanArmSite(site({ skinDistance: 0.01, touch: true }), site()),
      0,
    );
  });
});
