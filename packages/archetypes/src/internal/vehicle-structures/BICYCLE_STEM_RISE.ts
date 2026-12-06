/**
 * The stem's rise from the steering axis's perpendicular, degrees: the common
 * road stem's -6 degrees, so the stem climbs from the head of the fork to the
 * handlebar at `90 - headAngle + BICYCLE_STEM_RISE` degrees above the
 * horizontal (BikeRadar, Bike stems explained,
 * https://www.bikeradar.com/advice/buyers-guides/bike-stems; Syncros RR 2.0
 * road stem, 70 to 130 mm at -6 degrees,
 * https://bike-components.de/en/Syncros/RR-2-0-31-8-Stem-p87132).
 */
export const BICYCLE_STEM_RISE: number = -6;
