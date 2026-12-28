import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { AutoMovieKinematicsFindingPlacing } from "../../services/AutoMovieKinematicsFindingPlacing";

/**
 * Prepare which statements of a reading a finding speaks of.
 *
 * Every pass of a cycle has the place of its one declaration, and what lies within a statement speaks of
 * it and of all that hold it. The statements are located once, when the first finding asks.
 *
 * @returns Gives the numbers of the statements in which some segments lie, in their order.
 */
export function preparePlaces(
  staging: Pick<IAutoMovieResolvedStaging, "statements" | "staging">,
): (segments: Segments) => readonly number[] {
  // Two steps lead to a statement of the staging itself, and all that it holds lies behind them.
  let lists: ReadonlyMap<string, readonly IPlaced[]> | undefined;
  return (segments) => (lists ??= locate()).get(nameOf(segments))?.flatMap((
    { number, place },
  ) =>
    place.every((step, index) => segments[index] === step) ? [number] : []) ?? [];

  function locate(): ReadonlyMap<string, readonly IPlaced[]> {
    const found: Map<string, IPlaced[]> = new Map();
    for (const [number, { address }] of staging.statements.entries()) {
      const place: Segments = AutoMovieKinematicsFindingPlacing.locateStatement(
        staging.staging.statements,
        address,
      );
      if (place.length === 0) continue;
      const name: string = nameOf(place);
      const list: IPlaced[] | undefined = found.get(name);
      if (list === undefined) found.set(name, [{ number, place }]);
      else list.push({ number, place });
    }
    return found;
  }
}

function nameOf(segments: Segments): string {
  return `${segments[0]}/${segments[1]}`;
}

/** Steps from a staging to something in it. */
type Segments = readonly (string | number)[];

/** A statement with where its author wrote it. */
interface IPlaced {
  readonly number: number;
  readonly place: Segments;
}
