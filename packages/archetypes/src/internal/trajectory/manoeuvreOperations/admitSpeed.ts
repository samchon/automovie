import { AutoMovieArchetypeRefusal } from "../../../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeUnits } from "../../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeManoeuvre } from "../../../core/AutoMovieArchetypeManoeuvre";

/**
 * Refuse a radius whose even speed, or that of a line `width` beyond it, leaves
 * the range; name the radii it allows.
 */
export function admitSpeed(
  archetype: string,
  axis: string,
  radius: number,
  omega: number,
  range: AutoMovieArchetypeManoeuvre.ISpeedRange,
  width: number,
): void {
  const least: number = range.minimum / omega;
  const most: number = range.maximum / omega - width;
  if (radius >= least && radius <= most) return;
  throw new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype,
    axis,
    value: radius,
    feasible: { kind: "range", minimum: least, maximum: most, unit: "m" },
    reason: `at ${omega / AutoMovieArchetypeUnits.DEGREE} degrees a second a radius of ${radius} m${width > 0 ? ` and a line ${width} m wide` : ""} leaves the gait's ${range.minimum} to ${range.maximum} m/s`,
    fix: "change the radius, the sweep or its time so every file keeps the gait's speeds",
  });
}
