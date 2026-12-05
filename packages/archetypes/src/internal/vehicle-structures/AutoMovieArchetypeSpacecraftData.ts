/**
 * The capsule's blunt taper and distinct hatch inform the silhouette.
 */
const CAPSULE: string =
  "Smithsonian National Air and Space Museum, Apollo 11 Command Module Columbia (https://airandspace.si.edu/collection-media/NASM-A19700102000-NASM2016-04272)";

/**
 * The crew entrance and flight deck give the set two distinct staging
 * destinations.
 */
const CREW_COMPARTMENT: string =
  "NASA, The Space Shuttle, Flight Deck and Middeck (https://www.nasa.gov/reference/the-space-shuttle/)";

/**
 * The connecting passage informs the route between the outer walkway and cabin.
 */
const PASSAGE: string =
  "Smithsonian National Air and Space Museum, Airlock Module, Skylab (https://airandspace.si.edu/collection-objects/airlock-module-skylab/nasm_A19761035000)";

export const AutoMovieArchetypeSpacecraftData = {
  CAPSULE,
  CREW_COMPARTMENT,
  PASSAGE,
} as const;
