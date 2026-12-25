import type {
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { frameNeeds } from "./frameNeeds";

/**
 * The bodies that a statement reads or moves, each with the moment as in a frame.
 *
 * Groups of solids are left out. They may name all bodies of a staging, and count those
 * that exist.
 */
export function statementNeeds({
  frames,
  bodies,
  coordinates,
}: IAutoMovieResolvedStatement): readonly (readonly [body: number, moment: number])[] {
  return [
    ...frames.flatMap((frame: IAutoMovieResolvedFrame) => frameNeeds(frame)),
    ...[...bodies].map((body: number): readonly [number, number] => [body, -1]),
    ...coordinates.map((
      { body }: IAutoMovieResolvedCoordinateUse,
    ): readonly [number, number] => [body, -1]),
  ];
}
