/**
 * The names under which a terrain lays its own pieces with a finish.
 *
 * The ground bears its name alone, and every other piece has its own id behind the name. No
 * planting of the same terrain may take one of them.
 */
export const TERRAIN_PIECES = {
  ground: "ground",
  water: "water",
  streams: "streams",
  paths: "paths",
  regions: "regions",
} as const;
