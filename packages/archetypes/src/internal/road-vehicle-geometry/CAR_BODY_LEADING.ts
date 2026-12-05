/*
 * A car's body: the layout every part is placed from, and the shell, bonnet and
 * road wheels built on it; `CarRear` builds the boot, the van body and the
 * pickup bed on the same layout.
 *
 * `AutoMovieArchetypeCar` lays the car out once and hands the layout to this
 * module and to `CarCabin`, so every part reads one set of planes: the floor,
 * the belt line, the bulkhead, the pillars and the roof.
 */
/**
 * A sedan's bonnet leading edge above the ground, metres: below the 76.9 cm
 * the new-car fleet averaged before bonnets rose to 83.8 cm by 2024
 * (Transport & Environment, as the IET reports,
 * https://engx.theiet.org/b/articles/posts/call-to-cap-rising-car-bonnet-heights-amid-pedestrian-safety-fears,
 * read through a search summary), a sedan standing below the SUVs that raised
 * that average; provisional.
 */
export const CAR_BODY_LEADING: number = 0.75;
