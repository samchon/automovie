import type { AutoMovieArchetypeDog } from "../../animals/domestic/AutoMovieArchetypeDog";

/** Optional collar and lead dimensions read from the dog's authored tack. */
export const DOG_RECIPE_COLLAR_DIMENSIONS: readonly (keyof AutoMovieArchetypeDog.ICollar)[] =
  ["width", "thickness", "leadLength", "leadRadius"];
