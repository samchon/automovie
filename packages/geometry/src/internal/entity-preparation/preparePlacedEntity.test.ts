import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieEntity, IAutoMovieTransform } from "@automovie/interface";

import { prepareEntity } from "./prepareEntity";
import { preparePlacedEntity } from "./preparePlacedEntity";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

const at = (y: number): IAutoMovieTransform => ({
  translation: { x: 0, y, z: 0 },
  rotation: IDENTITY,
  scale: { x: 1, y: 1, z: 1 },
});

/** A cabinet whose drawer slides along +X. */
const entity: IAutoMovieEntity = {
  id: "cabinet",
  profile: null,
  rig: {
    id: "cabinet",
    bones: [
      { bone: "root", parent: null, rest: at(0), joint: { type: "fixed" } },
      {
        bone: "drawer",
        parent: "root",
        rest: at(0.5),
        joint: {
          type: "prismatic",
          axis: { x: 1, y: 0, z: 0 },
          limit: { type: "range", min: 0, max: 0.4 },
        },
      },
    ],
  },
  bodies: [
    { link: "root", parts: ["shell"], shapes: [], body: null },
    { link: "drawer", parts: ["drawer-box"], shapes: [], body: null },
  ],
  sites: [
    { id: "drawer", link: "drawer", affordance: { id: "drawer", kind: "slider", frame: at(0), extent: null } },
  ],
  effectors: [],
};

describe("preparePlacedEntity and prepareEntity", (): void => {
  test("a link without a mass of its own is admitted, and a mass of zero is refused", () => {
    assert.deepEqual(preparePlacedEntity(entity).links, ["root", "drawer"]);
    assert.throws(
      () => preparePlacedEntity({
        ...entity,
        bodies: [{ ...entity.bodies[0]!, body: { mass: 0, centerOfMass: null } }],
      }),
      /Invalid dynamic mass on root/,
    );
  });

  test("poses one-axis travels and sites, subsets demanded links, and refuses spherical rotation on a prismatic link", (): void => {
    const placed = preparePlacedEntity(entity);
    assert.deepEqual(placed.links, ["root", "drawer"]);

    const prepared = prepareEntity(entity);
    const posed = prepared.pose({
      root: { position: { x: 10, y: 0, z: 0 }, rotation: IDENTITY },
      links: {},
      travels: { drawer: 0.3 },
    });
    // Slider moves along local +X by +0.3 m on top of root (10, 0, 0) + rest (0, 0.5, 0) -> (10.3, 0.5, 0)!
    assert.deepEqual(posed.links.drawer.position, { x: 10.3, y: 0.5, z: 0 });
    assert.deepEqual(posed.sites.drawer.position, { x: 10.3, y: 0.5, z: 0 });

    const onlyRoot = prepared.links!(["root"])({
      root: { position: { x: 2, y: 0, z: 0 }, rotation: IDENTITY },
      links: {},
      travels: { drawer: 0.3 },
    });
    assert.ok(onlyRoot.root !== undefined);
    assert.equal(onlyRoot.drawer, undefined);

    assert.throws(
      (): unknown =>
        prepared.pose({
          root: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
          links: { drawer: IDENTITY },
          travels: {},
        }),
      /No spherical link drawer/,
    );
  });
});
