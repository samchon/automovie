import type {
  IAutoMovieColor,
  IAutoMovieEnvironmentContribution,
  IAutoMovieEnvironmentModule,
  IAutoMovieTerrainRecipe,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { terrainEnvironmentArchetype } from "./terrainEnvironmentArchetype";

const FRAME: IAutoMovieTransform = { translation: { x: 100, y: 1, z: 200 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
function context(frame: IAutoMovieTransform): IAutoMovieEnvironmentModule.IContext {
  return { id: "terrain", seed: 1, frame, anchor: (): IAutoMovieTransform => frame };
}
const GRASS: IAutoMovieColor = { r: 0.2, g: 0.5, b: 0.2, a: null, hex: null };
function square(x: number, z: number, side: number): IAutoMovieTerrainRecipe.IXzPoint[] {
  return [
    { x, z },
    { x: x + side, z },
    { x: x + side, z: z + side },
    { x, z: z + side },
  ];
}
/** A level 40 by 30 m parcel with a lawn, a pond 0.5 m down, a lane across it and a bench. */
const RECIPE: IAutoMovieTerrainRecipe = {
  size: { width: 40, depth: 30 },
  regions: { lawn: { outline: square(2, 2, 4), color: GRASS } },
  water: { pond: { outline: square(30, 20, 4), height: -0.5 } },
  paths: { lane: { points: [{ x: 5, z: 15 }, { x: 35, z: 15 }], width: 2 } },
  amenities: { bench: { x: 20, z: 5 } },
};
const BUILT: IAutoMovieEnvironmentContribution = terrainEnvironmentArchetype(RECIPE)(context(FRAME));

function near(actual: IAutoMovieVector3 | undefined, expected: IAutoMovieVector3): void {
  assert.ok(
    actual !== undefined && Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-9,
    JSON.stringify(actual),
  );
}

test("walks the ground and its regions but not its water, each surface on its own level", (): void => {
  const surfaces = BUILT.surfaces ?? [];
  const lawn = surfaces.find(({ id }) => id === "terrain/regions/lawn");
  const pond = surfaces.find(({ id }) => id === "terrain/water/pond");
  assert.equal(lawn?.walkable, true);
  assert.equal(pond?.walkable, false);
  assert.deepEqual(pond?.height, { kind: "constant", value: 0.5 });
  assert.ok(surfaces.filter(({ id }) => id.startsWith("terrain/ground")).every(({ walkable }) => walkable));
});

test("routes each path through its world waypoints at its width, framed at both ends on the ground", (): void => {
  assert.deepEqual(BUILT.routes, [
    {
      id: "terrain/paths/lane",
      waypoints: [
        { x: 105, z: 215 },
        { x: 135, z: 215 },
      ],
      allowedFormationWidth: 2,
    },
  ]);
  near(BUILT.anchors?.["paths/lane/start"]?.translation, { x: 105, y: 1, z: 215 });
  near(BUILT.anchors?.["paths/lane/end"]?.translation, { x: 135, y: 1, z: 215 });
});

test("rests each amenity on the ground at its world plan point", (): void => {
  near(BUILT.anchors?.["amenities/bench"]?.translation, { x: 120, y: 1, z: 205 });
});

test("refuses a turned frame, a degenerate extent or tolerance, and an amenity off the land", (): void => {
  const turned: IAutoMovieTransform = { ...FRAME, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } };
  assert.throws(() => terrainEnvironmentArchetype(RECIPE)(context(turned)), /must be placed without rotation/);
  assert.throws(
    () => terrainEnvironmentArchetype({ ...RECIPE, size: { width: 0, depth: 30 } })(context(FRAME)),
    /representable positive extent and mesh tolerance/,
  );
  assert.throws(() => terrainEnvironmentArchetype({ ...RECIPE, meshTolerance: 0 })(context(FRAME)), /representable positive extent and mesh tolerance/);
  assert.throws(
    () => terrainEnvironmentArchetype({ ...RECIPE, amenities: { dock: { x: 32, z: 22 } } })(context(FRAME)),
    /amenity "terrain\/amenities\/dock" must rest on parcel land/,
  );
});
