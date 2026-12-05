import type { AutoMovieVector3Tuple, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";

import { field } from "./field";

/**
 * Read a relief's declared direction field and its partials.
 *
 * Throws for a field without a turn direction or with a net of the wrong size.
 */
export function bearing(
  relief: IAutoMovieLoftRelief,
  s: number,
  t: number,
): AutoMovieVector3Tuple[] {
  const declared: IAutoMovieLoftRelief.IBearing | undefined = relief.bearing;
  const b: AutoMovieVector3Tuple | undefined = relief.turn;
  const size: number = relief.rows * relief.columns;
  if (declared === undefined || b === undefined)
    throw new AutoMovieEngineLoftAdmissionError(
      `relief ${relief.name}: a direction field needs its turn direction`,
    );
  if (
    declared.turn.length !== size ||
    (declared.tilt !== undefined && declared.tilt.length !== size)
  )
    throw new AutoMovieEngineLoftAdmissionError(
      `relief ${relief.name}: a direction field's nets hold ${size} values each`,
    );
  const a: AutoMovieVector3Tuple = relief.axis;
  const c: AutoMovieVector3Tuple = [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  // Read inside the window as the heights are; outside it the height is zero and the direction unread.
  const phi: number[] = field(relief, declared.turn, s, t);
  const psi: number[] =
    declared.tilt === undefined
      ? [0, 0, 0, 0, 0, 0]
      : field(relief, declared.tilt, s, t);
  const [cf, sf, cp, sp] = [
    Math.cos(phi[0]!),
    Math.sin(phi[0]!),
    Math.cos(psi[0]!),
    Math.sin(psi[0]!),
  ];
  const g: AutoMovieVector3Tuple = combine([cf, a], [sf, b]);
  const h: AutoMovieVector3Tuple = combine([-sf, a], [cf, b]);
  // Partials in order: station 1, phase 2; second partials ss 3, st 4, tt 5.
  const first = (x: number): AutoMovieVector3Tuple =>
    combine([-sp * psi[x]!, g], [cp * phi[x]!, h], [cp * psi[x]!, c]);
  const second = (x: number, y: number, xy: number): AutoMovieVector3Tuple =>
    combine(
      [-cp * (psi[x]! * psi[y]! + phi[x]! * phi[y]!) - sp * psi[xy]!, g],
      [cp * phi[xy]! - sp * (psi[x]! * phi[y]! + psi[y]! * phi[x]!), h],
      [cp * psi[xy]! - sp * psi[x]! * psi[y]!, c],
    );
  return [
    combine([cp, g], [sp, c]),
    first(1),
    first(2),
    second(1, 1, 3),
    second(1, 2, 4),
    second(2, 2, 5),
  ];
}

/** Sum scaled vectors. */
function combine(
  ...terms: [number, AutoMovieVector3Tuple][]
): AutoMovieVector3Tuple {
  const out: AutoMovieVector3Tuple = [0, 0, 0];
  for (const [k, v] of terms)
    for (let i: number = 0; i < 3; i++) out[i] += k * v[i]!;
  return out;
}
