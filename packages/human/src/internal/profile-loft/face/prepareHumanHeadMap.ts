import { AutoMovieGeometryScatteredFieldOperations, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { IHumanHead } from "./IHumanHead";

type ISites = Omit<IHumanHead["landmarks"], "pronasale" | "alare">;
/** `along` places it on the outline of the median plane, up the front and down the back. A place beside that plane has none. */
type IPair = readonly [from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple, along?: number, label?: string, weight?: number];

/**
 * How far a held place moves the skin round it, as a share of the widest gap between two that
 * follow each other on the median outline.
 *
 * Halfway across that gap each of the two then still moves the skin by a third of its own way, so
 * that it runs over from one to the other. A shorter reach would leave the skin between them where
 * it was and bend it at both. No skin turns over while the longest way stays below 0.23 of the reach.
 */
const REACH: number = 1.5;
/**
 * All measured sites occur in every field. For a short neck interpolate the
 * nested sets of stationary holds in order of their activation. At equal
 * weights the intervening field has zero share, whichever hold entered first.
 * Each set uses its own median reach, so even a change of the widest gap is
 * continuous. Ordinary necks require only the single fully held field.
 */
export function prepareHumanHeadMap(
  pairs: readonly IPair[],
  names: readonly (keyof ISites)[],
  notes: IAutoMovieConstructionDiagnostic[],
): { readonly fit: IMap; readonly refused: boolean } {
  const weights: number[] = [1];
  let released = false;
  for (const pair of pairs) {
    const weight: number = pair[4] ?? 1;
    if (weight <= 0) released = true;
    if (weight > 0 && weight < 1 && !weights.includes(weight)) weights.push(weight);
  }
  let refused: boolean = false;
  const reject = (findings: IAutoMovieConstructionDiagnostic[]): void => {
    if (!refused) notes.push(...findings);
    refused = true;
  };
  const prepare = (held: readonly IPair[]): IMap =>
    prepareCarry(held, names, REACH * widestGap(held), reject);
  const fields: IMap[] = weights.length === 1 && !released
    ? [prepare(pairs)]
    : weights.sort((a, b) => b - a).map((weight) =>
        prepare(pairs.filter((pair) => (pair[4] ?? 1) >= weight)));
  const fit: IMap = fields.length === 1 ? fields[0]! : (sites) => {
    const maps: IHumanHead["carry"][] = fields.map((field) => field(sites));
    if (refused) return (point) => point;
    return (point) => {
      const result: AutoMovieVector3Tuple = maps[maps.length - 1]!(point);
      for (let i: number = maps.length - 2; i >= 0; --i) {
        const other: AutoMovieVector3Tuple = maps[i]!(point);
        const ratio: number = weights[i + 1]! / weights[i]!;
        for (let k: number = 0; k < 3; ++k)
          result[k] = other[k]! + ratio * (result[k]! - other[k]!);
      }
      return result;
    };
  };
  return { fit, get refused(): boolean { return refused; } };
}

/** Widest way between two held places that follow each other on the median outline of the form. */
function widestGap(pairs: readonly IPair[]): number {
  const outline: AutoMovieVector3Tuple[] = pairs
    .flatMap(([from, , along]) => along === undefined ? [] : [{ from, along }])
    .sort((a, b) => a.along - b.along).map(({ from }) => from);
  return Math.max(
    ...outline.slice(1).map((from, i) => AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(from, outline[i]!))),
  );
}

/** The map with the named sites taken to other places than those of their pairs, if any are given. */
type IMap = (sites?: Partial<ISites>) => IHumanHead["carry"];

/** The smooth map that takes the first place of each pair and its reflection to the second one, and nothing beyond the reach. */
function prepareCarry(
  pairs: readonly IPair[],
  names: readonly (keyof ISites)[],
  reach: number,
  reject: (findings: IAutoMovieConstructionDiagnostic[]) => void,
): IMap {
  const places: AutoMovieVector3Tuple[] = [];
  const shifts: AutoMovieVector3Tuple[] = [];
  const labels: string[] = [];
  for (const [from, to, , label = "site"] of pairs) {
    const [x, y, z]: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(to, from);
    for (const side of Math.abs(from[0]) < 1e-6 ? [1] : [1, -1]) {
      places.push([side * from[0], from[1], from[2]]);
      shifts.push([side * x, y, z]);
      labels.push(side < 0 ? `${label}.right` : label);
    }
  }
  const prepared = AutoMovieGeometryScatteredFieldOperations.prepareScatteredField(
    { places, reach },
  );
  const indices = places.map((_, i) => i);
  // Refitting the cheek changes only the right-hand sides. The sites,
  // reach, index order and Cholesky factor stay fixed for every trial.
  let refused = false;
  return (sites) => {
    if (refused) return (point) => point;
    if (sites) {
      let i = 0;
      for (const [k, name] of names.entries()) {
        const from = pairs[k]![0];
        const to = sites[name];
        const both = Math.abs(from[0]) >= 1e-6;
        if (to) {
          const shift = AutoMovieGeometrySolidVector.sub(to, from);
          shifts[i] = shift;
          if (both) shifts[i + 1] = [-shift[0], shift[1], shift[2]];
        }
        i += both ? 2 : 1;
      }
    }
    const solved = prepared.success
      ? prepared.value.solve(indices, shifts)
      : prepared;
    if (solved.success) return (point) => {
      const mapped: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(point, solved.value.at(point));
      return point[0] === 0 ? [0, mapped[1], mapped[2]] : mapped;
    };
    refused = true;
    // Only a refused solve needs the closest pair. Record the requested
    // shifts and site names too, since coincident sites can prescribe different motions.
    let closest: number = Infinity;
    let pair: string = "";
    for (let i = 1; i < places.length; ++i) for (let j = 0; j < i; ++j) {
      const gap = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(places[i]!, places[j]!));
      if (gap < closest) {
        closest = gap;
        pair =
          `#${j} (${labels[j]}) ${places[j]} and #${i} (${labels[i]}) ${places[i]}, shifts ${shifts[j]} and ${shifts[i]}`;
      }
    }
    reject(solved.errors.map(({ reason }) => ({
      node: "head", contract: "a map from the form to the person",
      detail: `${reason} The form is drawn without the map. Its landmarks are unmeasured. Reach ${reach} mm, closest sites ${closest} mm apart: ${pair}.`,
    })));
    return (point) => point;
  };
}
