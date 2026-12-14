import assert from "node:assert/strict";
import { AutoMovieCoreBuiltEnvironment, AutoMovieCoreFraming } from "@automovie/core";
import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentItem,
  IAutoMoviePropBox,
  IAutoMovieSpaceObservationStation,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieArchetypeStorage } from "../furniture/AutoMovieArchetypeStorage";
import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";
import { AutoMovieArchetypeEnvironmentFurnishing } from "./AutoMovieArchetypeEnvironmentFurnishing";
import { requireArchetypeFixture } from "../internal/seeded-parameters/requireArchetypeFixture";

/**
 * A stock building of a 5 by 4 m living room and a 4 by 4 m bedroom, joined by
 * a door, the living room also opening outdoors, with a wardrobe in the
 * bedroom's `+x -z` corner.
 */
function prepare() {
  const wardrobe = requireArchetypeFixture(AutoMovieArchetypeStorage.create({ kind: "wardrobe" }));
  const rest: IAutoMoviePropBox = AutoMovieCoreFraming.computeModelRestExtent(wardrobe)!;
  // The bedroom spans x 5 to 9 and z 0 to 4 on 0.15 m wall centrelines, so the
  // wardrobe's box meets the inner faces of the +x and -z walls.
  const corner: IAutoMovieVector3 = { x: 9 - 0.075 - rest.max.x, y: 0, z: 0.075 - rest.min.z };
  const house: IAutoMovieEnvironmentItem = {
    at: { x: 0, y: 0, z: 0 },
    use: AutoMovieArchetypeEnvironment.building({
      type: "levels",
      levels: [
        {
          id: "ground",
          rooms: {
            living: { type: "rectangle", value: { x: 0, z: 0, width: 5, depth: 4 } },
            bedroom: { type: "rectangle", value: { x: 5, z: 0, width: 4, depth: 4 } },
          },
          openings: [
            { id: "inner", kind: "door", between: { from: "living", to: "bedroom" } },
            { id: "front", kind: "door", between: { from: "living", to: null }, edge: { from: { x: 0, z: 0 }, to: { x: 5, z: 0 } } },
          ],
        },
      ],
    }),
  };
  const environment: IAutoMovieEnvironment = requireArchetypeFixture(AutoMovieArchetypeEnvironment.create({
    id: "set",
    seed: 5,
    items: {
      land: { at: { x: -10, y: 0, z: -10 }, use: AutoMovieArchetypeEnvironment.terrain({ size: { width: 30, depth: 30 } }) },
      house,
      wardrobe: { at: corner, use: AutoMovieArchetypeEnvironmentFurnishing.prop({ model: wardrobe }) },
    },
  }));
  const building: IAutoMovieBuiltEnvironment = environment.builtEnvironments[0]!;
  const box: IAutoMovieSubjectBox = {
    min: { x: corner.x + rest.min.x, y: corner.y + rest.min.y, z: corner.z + rest.min.z },
    max: { x: corner.x + rest.max.x, y: corner.y + rest.max.y, z: corner.z + rest.max.z },
  };
  const stations = (obstacles: IAutoMovieSubjectBox[]): IAutoMovieSpaceObservationStation[] =>
    ["ground/living", "ground/bedroom"].flatMap((space) => AutoMovieCoreBuiltEnvironment.spaceObservationStations(building, space, { obstacles }));
  const furnished: IAutoMovieSpaceObservationStation[] = stations([box]);
  const keys: string[] = furnished.map((station, index) => `station/${index < 10 ? "ground/living" : "ground/bedroom"}/${station.id}`);
  return { furnished, bare: stations([]), keys };
}

test("moves only the wardrobe corner's eye off its bare-room place, the building's own pieces moving none", (): void => {
  const fixture = prepare();
  fixture.furnished.forEach((station, index): void =>
    assert.equal(
      JSON.stringify(station) === JSON.stringify(fixture.bare[index]),
      fixture.keys[index] !== "station/ground/bedroom/corner-x-plus-z-minus",
      fixture.keys[index],
    ),
  );
});
