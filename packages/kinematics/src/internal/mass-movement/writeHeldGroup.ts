import type { IAutoMovieResolvedMass, IAutoMovieStagingResult, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IHeldModel } from "./IHeldModel";
import type { IHeldPiece } from "./IHeldPiece";
import type { IMassLevel } from "./IMassLevel";
import type { IMassPiece } from "./IMassPiece";
import type { IWrittenPiece } from "./IWrittenPiece";
import { derivePolynomial } from "./derivePolynomial";
import { enterMassFlight } from "./enterMassFlight";
import { readPolynomial } from "./readPolynomial";
import { stateMassPiece } from "./stateMassPiece";
import { stepMassPiece } from "./stepMassPiece";
import { writeMassPiece } from "./writeMassPiece";

/**
 * Put the records of one group in order and write its flights between them.
 *
 * Each piece is written from its own numbers, so no error grows along the phases. The
 * angular momentum of a flight is carried from its begin on.
 *
 * @param cells Records of each piece that something bears, by its number.
 * @returns The records, and the angular momentum at the end where it is known.
 */
export function writeHeldGroup(
  { groups, size }: IHeldModel,
  number: number,
  values: readonly number[],
  cells: readonly (readonly IAutoMovieResolvedMass[])[],
  bodies: Int32Array,
  tolerance: number,
): IAutoMovieStagingResult<{ readonly masses: readonly IAutoMovieResolvedMass[]; readonly turning: Vector | null }> {
  const { level, pieces, knots, pushes }: IHeldModel.IGroup = groups[number]!;
  const masses: IAutoMovieResolvedMass[] = [];
  let turning: Vector | null = null;
  let before: { readonly centre: Vector; readonly velocity: Vector } = level.start;
  for (const [index, piece] of pieces.entries()) {
    if (piece.rest) break;
    const h: number = piece.end - piece.begin;
    const [x, vx, z, vz]: readonly number[] = [0, 1, 2, 3].map((more) => values[knots[index]! + more]!);
    const rise = (at: number): readonly [number, number] => [readPolynomial(piece.height, at), readPolynomial(derivePolynomial(piece.height), at)];
    const own: readonly [number, number, number, number] | null = pushes[index]!;
    if (own) {
      masses.push(...cells[index]!);
      const [ax, bx, az, bz]: readonly number[] = own.map((unknown) => values[unknown]!);
      const [y, vy] = rise(h);
      before = {
        centre: { x: x! + h * vx! + ((h * h) / 6) * (2 * ax! + bx!), y, z: z! + h * vz! + ((h * h) / 6) * (2 * az! + bz!) },
        velocity: { x: vx! + (h / 2) * (ax! + bx!), y: vy, z: vz! + (h / 2) * (az! + bz!) },
      };
      turning = null;
      continue;
    }
    const last: IHeldPiece | undefined = pieces[index - 1];
    const flight: IMassPiece = stateMassPiece(level, piece);
    if (!piece.sides[0].inside)
      turning = enterMassFlight(level, last && { ...last, length: last.end - last.begin }, flight, turning, before, { x: x!, y: rise(0)[0], z: z! });
    const step: IMassLevel = { pieces: [flight], steps: [stepMassPiece(flight, tolerance)], bounds: [null], presses: [null], states: [] };
    const written: IAutoMovieStagingResult<IWrittenPiece> = writeMassPiece(level, bodies, step, 0, [x!, vx!, z!, vz!], turning, size.length, tolerance);
    if (!written.success) return written;
    masses.push(...written.value.records);
    turning = written.value.turning;
    const [y, vy] = rise(h);
    const [xe, vxe, ze, vze]: readonly number[] = written.value.state;
    before = { centre: { x: xe!, y, z: ze! }, velocity: { x: vxe!, y: vy, z: vze! } };
  }
  return { success: true, value: { masses, turning } };
}
