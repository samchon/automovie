import type {
  IAutoMovieRigCoordinate,
  IAutoMovieRigCouplingSum,
  IAutoMovieRigCouplingTable,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { readJointLaw } from "../articulated-rig/readJointLaw";

type Law = IAutoMovieGeometryPartCompiled.ILaw;

/**
 * Read a coupling of a rig as what a pose of a part-model does with it, or null where a pose
 * alone cannot tell: it binds only at times, it counts from where it engages, it reads its
 * follower by a table, or it names something else than a joint of one axis or a channel.
 *
 * The first term of a sum follows the others. Unequal bounds leave it room, and so does a
 * table that goes one way.
 *
 * @param name The joint or channel of a coordinate, or null for anything else.
 */
export function readPartLaw(
  coupling: IAutoMovieRigCouplingSum | IAutoMovieRigCouplingTable,
  name: (coordinate: IAutoMovieRigCoordinate) => string | null,
): Law | null {
  if (coupling.while || coupling.at) return null;
  if (coupling.type === "table") {
    const { oneWay, repeats, ...plain } = coupling;
    const law: IJointLaw | null = readJointLaw(plain, name);
    if (law === null) return null;
    return {
      id: law.id,
      reversible: law.reversible && !oneWay && !repeats,
      terms: law.terms.map((term) =>
        term.type === "table" && repeats ? { ...term, repeats } : term,
      ),
      ...(oneWay && {
        slack: oneWay.toward === "greater"
          ? ([0, null] as const)
          : ([null, 0] as const),
        ...(oneWay.pitch !== undefined && oneWay.pitch > 0
          ? { pitch: oneWay.pitch }
          : {}),
      }),
    };
  }
  // A sum keeps its bounds beside its one way, so a pose reads the bounds alone.
  const { oneWay: _, range, terms, ...plain } = coupling;
  const [first, ...others] = terms;
  if (
    !first?.factor ||
    (first.count && !(Number.isSafeInteger(first.factor) && first.factor > 0))
  )
    return null;
  const law: IJointLaw | null = others.length > 0
    ? readJointLaw(
        {
          ...plain,
          range: { least: 0, most: 0 },
          terms: terms.map(({ table, ...term }) => ({
            ...term,
            ...(table && { table: { rows: table.rows } }),
          })),
        },
        name,
      )
    : alone(first);
  if (law === null) return null;
  const ends: readonly number[] = [range.least, range.most]
    .map((end) => end / first.factor || 0)
    .sort((a, b) => a - b);
  const exact: boolean = range.least === range.most;
  return {
    id: law.id,
    reversible: law.reversible && exact &&
      others.every(({ table }) => !table?.repeats),
    terms: law.terms.map((term, index) =>
      term.type === "table" && others[index]!.table?.repeats
        ? { ...term, repeats: true }
        : term,
    ),
    ...((ends[0] !== 0 || ends[1] !== 0) && { slack: [ends[0]!, ends[1]!] }),
  };

  /** A sum of one coordinate, which bounds it by numbers. */
  function alone(
    { coordinate, table, times }: IAutoMovieRigCouplingSum.ITerm,
  ): IJointLaw | null {
    const id: string | null = table || times ? null : name(coordinate);
    return id === null ? null : { id, reversible: false, terms: [] };
  }
}
