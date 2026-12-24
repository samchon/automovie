/**
 * What each part of a throwing place measures where its author says nothing,
 * metres and degrees.
 *
 * World Athletics' Technical Rules, 2020 edition
 * (https://athletics.lv/file/download/61151), give the interior 20 mm below the
 * rim, a rim at least 6 mm thick, lines 50 mm wide that run 0.75 m to either
 * side and a sector of 34.92 degrees (TR32.6 to 32.12), a stop board whose arc
 * is the circle's with a chord of 1.21 m, 0.112 m wide at its narrowest and
 * 0.10 m high above the interior (TR33.4), and for the javelin lines 4 m apart,
 * an arc of 8 m radius and 70 mm width, and a sector from the arc's centre
 * through its ends (TR32.9, 32.12.2).
 *
 * `stopSpan` is the angle that a chord of 1.21 m takes on a circle 2.135 m
 * across. A line's thickness and how far the sector's lines are laid are
 * authored: on a field they run to the longest throw.
 */
export const THROWING_CIRCLE_REFERENCE = {
  /** The lines beside every place and those of its landing sector. */
  lines: { line: 0.05, lineLength: 0.75, tape: 0.002, sectorLength: 5 },
  circle: { sunk: 0.02, rim: 0.006, sector: 34.92 },
  stopBoard: { stopSpan: 69.05, stopWidth: 0.112, stopHeight: 0.1 },
  runway: { width: 4, radius: 8, arcWidth: 0.07, sector: 28.96 },
} as const;
