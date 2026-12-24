import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/**
 * An oarlock: two horns on a saddle under the oar, on a shank that turns in the
 * boat with the oar's sweep. The oar lifts between the horns.
 *
 * @returns The lock's parts, all of which the sweep's joint carries.
 */
export function declareOarlock<D extends string>({
  name,
  about,
  rise,
  loom,
  closed,
  color,
}: IOarlock<D>): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[] {
  const around = sum<D>(scaled<D>(0.5, loom), 2 * HORN);
  const under = scaled<D>(-1, around);
  const bar = (
    id: string,
    radius: number,
    from: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, D>,
    to: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, D>,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D> => ({
    id: `lock-${name}-${id}`,
    shape: { type: "strut", radius, from, to },
    color,
    surface: "steel",
  });
  return [
    bar("shank", 1.5 * HORN, about(scaled<D>(-1, rise), 0), about(under, 0)),
    bar("saddle", HORN, about(under, under), about(under, around)),
    bar("horn-0", HORN, about(under, under), about(around, under)),
    bar("horn-1", HORN, about(under, around), about(around, around)),
    ...(closed ? [bar("keeper", HORN, about(around, under), about(around, around))] : []),
  ];
}

/** Radius of the lock's saddle and horns, and their gap to the oar, metres. */
const HORN: number = 0.004;

/** One lock about an oar's pivot. */
interface IOarlock<D extends string> {
  /** What its part ids carry: `lock-<name>-shank` and the like. */
  name: string;

  /** A place about the pivot, metres up and along the boat, in the model's axes. */
  about: (
    up: IAutoMovieModelDeclaration.IBind<number, D>,
    fore: IAutoMovieModelDeclaration.IBind<number, D>,
  ) => IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, D>;

  /** How far under the pivot its shank stands on the boat. */
  rise: IAutoMovieModelDeclaration.IBind<number, D>;

  /** The oar's diameter where it lies in the lock. */
  loom: IAutoMovieModelDeclaration.IBind<number, D>;

  /** Whether a keeper closes the horns over the oar. */
  closed: boolean;

  color: string;
}
