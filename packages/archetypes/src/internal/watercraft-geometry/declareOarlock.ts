import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/**
 * An oarlock: two horns on a saddle under the oar, on a shank that turns in the
 * boat with the oar's sweep. The oar lifts between the horns.
 *
 * @returns The lock's parts, all of which the sweep's joint carries, and how deep they
 *   are forged into each other.
 */
export function declareOarlock<D extends string>({
  name,
  about,
  rise,
  loom,
  thick,
  shank,
  closed,
  color,
}: IOarlock<D>): {
  parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[];
  fit: IAutoMovieModelDeclaration.INode<IAutoMovieModelFit, D>;
} {
  const around = sum<D>(scaled<D>(0.5, loom), thick);
  const under = scaled<D>(-1, around);
  const horn = scaled<D>(0.5, thick);
  const bar = (
    id: string,
    radius: IAutoMovieModelDeclaration.IBind<number, D>,
    from: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, D>,
    to: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, D>,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D> => ({
    id: `lock-${name}-${id}`,
    shape: { type: "strut", radius, from, to },
    color,
    surface: "steel",
  });
  const parts = [
    bar(
      "shank",
      scaled<D>(0.5, shank),
      about(scaled<D>(-1, rise), 0),
      about(under, 0),
    ),
    bar("saddle", horn, about(under, under), about(under, around)),
    bar("horn-0", horn, about(under, under), about(around, under)),
    bar("horn-1", horn, about(under, around), about(around, around)),
    ...(closed ? [bar("keeper", horn, about(around, under), about(around, around))] : []),
  ];
  return { parts, fit: { parts: parts.map(({ id }) => id), depth: horn } };
}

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

  /** Diameter of the saddle and the horns, which leave half of it free round the oar. */
  thick: IAutoMovieModelDeclaration.IBind<number, D>;

  /** Diameter of the shank. */
  shank: IAutoMovieModelDeclaration.IBind<number, D>;

  /** Whether a keeper closes the horns over the oar. */
  closed: boolean;

  color: string;
}
