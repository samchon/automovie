import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieAffordance, IAutoMovieModel } from "@automovie/interface";

import { entityFromModel } from "./entityFromModel";
import { prepareEntity } from "./prepareEntity";
import { prepareEntityDraw } from "./prepareEntityDraw";
import { preparePlacedEntity } from "./preparePlacedEntity";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

const SLIDER_PROP: IAutoMovieModel = {
  id: "cabinet",
  name: "Cabinet",
  origin: "generated",
  skeleton: null,
  materials: [],
  parts: [
    {
      id: "shell",
      name: null,
      geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } },
      material: null,
      attachedBone: null,
      transform: null,
    },
    {
      id: "drawer-box",
      name: null,
      geometry: { type: "primitive", shape: { type: "box", width: 0.8, height: 0.2, depth: 0.5 } },
      material: null,
      attachedBone: null,
      transform: { translation: { x: 0, y: 0.5, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
    },
  ],
  affordances: [
    {
      id: "drawer",
      kind: "slider",
      frame: { translation: { x: 0, y: 0.5, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
      extent: null,
      travel: 0.4,
      parts: ["drawer-box"],
    } as IAutoMovieAffordance,
  ],
  asset: null,
  body: null,
};

describe("preparePlacedEntity, prepareEntity, and prepareEntityDraw", (): void => {
  const entity = entityFromModel(SLIDER_PROP);

  test("carrying parts does not assign independent mass to a driven link", () => {
    assert.deepEqual(entity.bodies.map(({ link, body }) => [link, body]), [["root", null], ["drawer", null]]);
    const body = { mass: 3, centerOfMass: null };
    const weighted = entityFromModel({ ...SLIDER_PROP, body });
    assert.deepEqual(weighted.bodies.map((part) => part.body), [body, null]);
    const invalid = entityFromModel({ ...SLIDER_PROP, body: { ...body, mass: 0 } });
    assert.throws(() => preparePlacedEntity(invalid), /Invalid dynamic mass on root/);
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

  test("prepareEntityDraw translates carried model parts in model space while keeping uncarried parts intact", (): void => {
    const prepared = prepareEntity(entity);
    const modelWithUncarried: IAutoMovieModel = {
      ...SLIDER_PROP,
      parts: [
        ...SLIDER_PROP.parts,
        {
          id: "label-overlay",
          name: null,
          geometry: { type: "primitive", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } },
          material: null,
          attachedBone: "hips",
          transform: null,
        },
      ],
    };
    const draw = prepareEntityDraw(modelWithUncarried, prepared);
    const drawn = draw({
      root: { position: { x: 99, y: 99, z: 99 }, rotation: IDENTITY },
      links: {},
      travels: { drawer: 0.25 },
    });
    // Root motion is ignored by model-space draw: root-carried shell stays at identity,
    // drawer-box moves +0.25 m along +X to (0.25, 0.5, 0), and uncarried parts keep their reference.
    assert.deepEqual(drawn.parts[0]!.transform, {
      translation: { x: 0, y: 0, z: 0 },
      rotation: IDENTITY,
      scale: { x: 1, y: 1, z: 1 },
    });
    assert.deepEqual(drawn.parts[1]!.transform!.translation, { x: 0.25, y: 0.5, z: 0 });
    assert.equal(drawn.parts[2], modelWithUncarried.parts[2]);
    assert.equal(drawn.parts[2]!.transform, null);
  });
});
