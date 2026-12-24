import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieResolvedStatement,
  IAutoMovieTolerance,
} from "@automovie/interface";

import type { IMeasureBounds } from "../motion-measuring/IMeasureBounds";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { ITrackReader } from "../motion-measuring/ITrackReader";
import { StatementWalk } from "../motion-measuring/StatementWalk";
import { boundNumber } from "../motion-measuring/boundNumber";
import { resolveDirection } from "../motion-measuring/resolveDirection";
import { sourceMeasure } from "../motion-measuring/sourceMeasure";
import { walkBounds } from "../motion-measuring/walkBounds";
import type { IAskedMeasure } from "./IAskedMeasure";
import { momentSide } from "./momentSide";
import { nameMoment } from "./nameMoment";
import { statementBodies } from "./statementBodies";

const DIRECTIONS: readonly (keyof IAutoMovieDirections)[] = [
  "x",
  "y",
  "z",
  "turnX",
  "turnY",
  "turnZ",
];

/**
 * Take the six directions of a relation or of a goal of place, with what each has to be.
 *
 * One that is not stated is held at 0. One that keeps the value of a moment has that value
 * from the finished motion. One that keeps a value which the solve chose has it from the
 * begin of the statement, so the answer tells whether it stayed.
 *
 * @param begin Second at which the statement begins in the motion.
 */
export function walkDirections(
  context: IMeasureContext,
  resolved: IAutoMovieResolvedStatement,
  hold: AutoMovieResolvedNumbers<IAutoMovieDirections> | undefined,
  tolerance: Partial<IAutoMovieTolerance> | undefined,
  begin: number,
): readonly IAskedDirection[] {
  const { schedule: { seconds }, staging } = context;
  const walk: StatementWalk = new StatementWalk(resolved);
  walk.window();
  const found: IAskedDirection[] = [];
  for (const direction of DIRECTIONS) {
    const stated: AutoMovieResolvedNumbers<IAutoMovieDirections>[typeof direction] = hold?.[direction];
    if (stated?.type === "open") continue;
    const reader: ITrackReader = resolveDirection(resolved, direction)!;
    const own: number | null = (direction.startsWith("turn") ? tolerance?.angle : tolerance?.distance) ??
      null;
    const at = (bounds: IMeasureBounds | string): IAskedMeasure | string => (typeof bounds === "string"
      ? bounds
      : { reader, bounds, tolerance: own });
    const add = (bounds: IMeasureBounds | string): void => {
      found.push({ direction, asked: at(bounds) });
    };
    if (stated === undefined)
      add({ least: boundNumber(0), most: boundNumber(0) });
    else if (stated.type === "bounded") add(walkBounds(walk, seconds, stated));
    else if (stated.type === "held") {
      const { least } = walkBounds(walk, seconds, { least: stated.value });
      add({ least, most: least });
    } else if (stated.type === "kept") {
      const moment: number = walk.moment();
      add(
        readValue(context, resolved, reader, seconds[moment]!) ?? nameMoment(staging, moment),
      );
    } else {
      // The moment that it names tells which value is nearest to rest, and not which one was taken.
      if (stated.at !== undefined) walk.moment();
      add(
        readValue(context, resolved, reader, begin) ?? nameMoment(staging, resolved.from),
      );
    }
  }
  return found;
}

/** One direction that a statement does not leave open. */
interface IAskedDirection {
  readonly direction: keyof IAutoMovieDirections;

  /** What is wanted of it, or the name of what its value waits for. */
  readonly asked: IAskedMeasure | string;
}

/** The value of a direction at a second as both of its bounds, what it lacks, or `null` outside of the motion. */
function readValue(
  context: IMeasureContext,
  resolved: IAutoMovieResolvedStatement,
  reader: ITrackReader,
  second: number,
): IMeasureBounds | string | null {
  const { start, end } = context.motion.interval;
  if (!(second >= start && second <= end)) return null;
  const value = sourceMeasure(context, reader, { start: second, end: second }, null, 0)!
    .read(second, momentSide(context.motion, statementBodies(resolved), second));
  if (value.type === "open") return value.missing;
  const bound = boundNumber(value.first);
  return { least: bound, most: bound };
}
