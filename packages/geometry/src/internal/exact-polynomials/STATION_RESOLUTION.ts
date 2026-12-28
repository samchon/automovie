/**
 * The least step worth taking towards a station, as a share of its source interval.
 *
 * A picture four thousand pixels wide that shows one interval alone tells a four-thousandth of it
 * apart. This leaves over two hundred times that to the calculations that take the station up. A
 * height beside its extremum misses by no more than about the square of it.
 */
export const STATION_RESOLUTION: number = 1e-6;
