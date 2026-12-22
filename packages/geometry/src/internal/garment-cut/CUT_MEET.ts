/**
 * Metres within which a drawn line and a station are one place. Stations closer
 * than 2e-12 m share one vertex, so a line can pass its vertex by that much, and
 * the placing of the line adds as much again.
 */
export const CUT_MEET: number = 4e-12;
