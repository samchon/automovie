import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagingRelation,
  IAutoMovieStagingScalar,
} from "@automovie/interface";

/**
 * Find the first moment of a scalar at the end of a relation.
 *
 * In STATEMENT_FIELDS the lead, load and place on the cord name the last moments,
 * in that order. Each curve names one per key. A constant or absent field starts
 * where the next one starts.
 */
export function relationMomentStart(
  { lead, load, cord }: AutoMovieResolvedNumbers<IAutoMovieStagingRelation>,
  moments: Int32Array,
  field: "lead" | "load",
): number {
  const beforeCord: number = moments.length - count(cord?.at);
  const beforeLoad: number = beforeCord -
    count(load?.type === "share" ? load.share : load?.normal);
  return field === "load" ? beforeLoad : beforeLoad - count(lead);
}

function count(
  scalar: AutoMovieResolvedNumbers<IAutoMovieStagingScalar> | undefined,
): number {
  return scalar === undefined || typeof scalar === "number"
    ? 0
    : scalar.keys.length;
}
