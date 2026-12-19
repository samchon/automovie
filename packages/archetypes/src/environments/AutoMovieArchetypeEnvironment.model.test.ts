import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieEnvironmentModelSourceDeclared,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";
import { requireArchetypeFixture } from "../internal/seeded-parameters/requireArchetypeFixture";

const DECLARATION: IAutoMovieModelDeclaration = {
  name: "box",
  dimensions: {
    family: "box",
    values: {},
    choices: {},
    bands: {},
    figures: {},
    units: {},
  },
  parts: [
    {
      id: "body",
      shape: { type: "box", width: 1, height: 1, depth: 1 },
    },
  ],
  physics: null,
};

function declared(id: string): IAutoMovieEnvironmentModelSourceDeclared {
  return {
    type: "declared",
    declaration: { ...DECLARATION, id },
  };
}

describe("AutoMovieArchetypeEnvironment.model", (): void => {
  test("shares one compiled model across entries of equal declared sources", (): void => {
    const first = requireArchetypeFixture(
      AutoMovieArchetypeEnvironment.model({ model: declared("first") }),
    );
    const second = requireArchetypeFixture(
      AutoMovieArchetypeEnvironment.model({ model: declared("second") }),
    );
    const place = requireArchetypeFixture(
      AutoMovieArchetypeEnvironment.create({
        id: "site",
        entries: [
          { id: "one", content: first },
          { id: "two", content: second, place: { offset: { x: 3, y: 0, z: 0 } } },
        ],
      }),
    );
    assert.equal(place.runtime.models.length, 1);
    assert.deepEqual(
      place.stage.set.map(({ node, model }) => [node, model]),
      [
        ["site/one", "site/one"],
        ["site/two", "site/one"],
      ],
    );
  });

  test("publishes an authored anchor under its entry, carried by the placement, and a stated prop as a runtime prop", (): void => {
    const content = requireArchetypeFixture(
      AutoMovieArchetypeEnvironment.model({
        model: declared("anchored"),
        anchors: {
          top: {
            translation: { x: 0.1, y: 1, z: -0.2 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        },
        prop: { articulation: null },
      }),
    );
    const place = requireArchetypeFixture(
      AutoMovieArchetypeEnvironment.create({
        id: "site",
        entries: [
          {
            id: "block",
            place: { offset: { x: 3, y: 0, z: 4 } },
            content,
          },
        ],
      }),
    );
    const top = place.anchors["block/top"]!.translation;
    assert.ok(
      nclose(top.x, 3.1, 1e-9) && nclose(top.y, 1, 1e-9) && nclose(top.z, 3.8, 1e-9),
      JSON.stringify(top),
    );
    assert.deepEqual(
      place.runtime.props.map(({ node }) => node),
      ["site/block"],
    );
  });

  test("refuses a scaled authored anchor by its path", (): void => {
    const result = AutoMovieArchetypeEnvironment.model({
      model: declared("scaled"),
      anchors: {
        top: {
          translation: { x: 0, y: 1, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 2, y: 1, z: 1 },
        },
      },
    });
    assert.ok(!result.success);
    assert.ok(
      result.errors.some(({ path }) => path.includes("anchors.top")),
      JSON.stringify(result.errors),
    );
  });
});
