import { AutoMovieGeometrySweep } from "@automovie/geometry";

/**
 * Run the size of a limb from station to station, and straight on beyond both ends.
 *
 * A station is where a person is measured, and a waist or a hip is measured at the least or the
 * greatest section. So the line turns at no other place than at a station: it is level at one that is
 * less or greater than both its neighbours, and between two it stays between their sizes.
 *
 * @param places Places of the stations, upwards, at least two on each side of a corner.
 * @param corner The station at which two forms meet at an angle, as the breastbone and the throat do. One line ends there
 *   and another begins.
 * @reference Fritsch and Carlson (1980), "Monotone piecewise cubic interpolation", SIAM J Numer Anal 17:238-246.
 */
export function lineHumanStations(places: readonly number[], sizes: readonly number[], corner?: number): (place: number) => number {
  if (corner !== undefined) {
    const before: (place: number) => number = lineHumanStations(places.slice(0, corner + 1), sizes.slice(0, corner + 1));
    const after: (place: number) => number = lineHumanStations(places.slice(corner), sizes.slice(corner));
    return (place: number): number => (place < places[corner]! ? before(place) : after(place));
  }
  const line: (place: number) => number = AutoMovieGeometrySweep.interpolateMonotone({ knots: places, values: sizes });
  const last: number = places.length - 1;
  const straight = (from: number, to: number, place: number): number =>
    sizes[from]! + (place - places[from]!) * (sizes[to]! - sizes[from]!) / (places[to]! - places[from]!);
  return (place: number): number =>
    place < places[0]! ? straight(0, 1, place) : place > places[last]! ? straight(last, last - 1, place) : line(place);
}
