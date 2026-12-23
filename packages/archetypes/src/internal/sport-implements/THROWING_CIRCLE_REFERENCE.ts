import type { AutoMovieArchetypeThrowingCircle } from "../../models/sport/field/AutoMovieArchetypeThrowingCircle";

/** What every circle has, metres and degrees. */
const CIRCLE = {
  sunk: 0.02,
  rim: 0.006,
  line: 0.05,
  lineLength: 0.75,
  tape: 0.002,
  sector: 34.92,
  sectorLength: 5,
} as const;

/**
 * What a throwing place measures where its author says nothing.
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
 * across. A line's thickness, where the sector's lines begin beside a circle and
 * how far they are laid are authored: on a field they run to the longest throw.
 */
export const THROWING_CIRCLE_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeThrowingCircle.Event,
    Readonly<Partial<Record<AutoMovieArchetypeThrowingCircle.Shape, number>>>
  >
> = {
  shot: {
    ...CIRCLE,
    sectorNear: 1.3,
    stopSpan: 69.05,
    stopWidth: 0.112,
    stopHeight: 0.1,
  },
  hammer: { ...CIRCLE, sectorNear: 1.2 },
  discus: { ...CIRCLE, sectorNear: 1.4 },
  javelin: {
    width: 4,
    radius: 8,
    arcWidth: 0.07,
    line: 0.05,
    lineLength: 0.75,
    tape: 0.002,
    sector: 28.96,
    sectorLength: 5,
  },
};
