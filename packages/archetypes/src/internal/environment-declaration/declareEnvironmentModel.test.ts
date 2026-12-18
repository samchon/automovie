import assert from "node:assert/strict";
import type {
  IAutoMovieEnvironmentModelSourceDeclared,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { AutoMovieArchetypeEnvironmentRide } from "../../environments/AutoMovieArchetypeEnvironmentRide";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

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

describe("declareEnvironmentModel", (): void => {
  test("passes a declared source through and shares its compiled model across entries", (): void => {
    const one = declared("first");
    const two = declared("second");
    const first = requireArchetypeFixture(
      AutoMovieArchetypeEnvironment.model({ model: one }),
    );
    const second = requireArchetypeFixture(
      AutoMovieArchetypeEnvironment.model({ model: two }),
    );
    assert.deepEqual(first.model, one);
    assert.deepEqual(second.model, two);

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

  test("keeps a declared source on a prop, a furnished piece and a ride car", (): void => {
    const source = declared("prop");
    const prop = AutoMovieArchetypeEnvironmentFurnishing.prop({ model: source });
    assert.deepEqual(prop.model, source);
    const room = requireArchetypeFixture(
      AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom({
        room: { width: 3, depth: 3 },
        pieces: {
          box: {
            model: source,
            place: { kind: "at", at: { x: 0, z: 0 } },
          },
        },
      }),
    );
    assert.deepEqual(room.pieces?.[0]?.model, source);
    const ride = requireArchetypeFixture(
      AutoMovieArchetypeEnvironmentRide.trackedRide({
        path: {
          points: [
            { x: 0, y: 0, z: 0 },
            { x: 0, y: 0, z: 10 },
          ],
          join: "straight",
        },
        car: source,
        boarding: "boarding",
        rest: 0,
        stops: {},
      }),
    );
    assert.deepEqual(ride.cars[0]?.model, source);
  });
});
