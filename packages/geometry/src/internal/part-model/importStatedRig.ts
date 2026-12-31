import type {
  IAutoMovieModelProducts,
  IAutoMovieRigCoordinate,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

import type { ModelIssues } from "../model-runtime/ModelIssues";
import { mapCoupling } from "../model-runtime/mapCoupling";

type Path = readonly (string | number)[];

/**
 * State the couplings and the ends of a supplied rig in the names and frames of its part.
 *
 * A row that names something the supplied rig lacks is told and left out, and the others stay.
 *
 * @param stated What the supplied rig states.
 * @param names What its names stand for in the part.
 * @param path The place of the supplied entity in the declaration.
 */
export function importStatedRig(
  { couplings, ends }: Pick<IAutoMovieModelProducts.IStatedRig, "couplings" | "ends">,
  names: IImportedNames,
  path: Path,
  issues: ModelIssues,
): {
  readonly couplings: readonly { readonly row: IAutoMovieRigCoupling; readonly path: Path }[];
  readonly ends: readonly IAutoMovieModelProducts.IStatedEnd[];
} {
  return {
    couplings: (couplings ?? []).flatMap((coupling, index) => {
      const place: Path = [...path, "couplings", index];
      const row: IAutoMovieRigCoupling | undefined = issues.attempt("model.assembly", place, () =>
        stateCoupling(coupling, place),
      );
      return row ? [{ row, path: place }] : [];
    }),
    ends: (ends ?? []).flatMap((end) => {
      const place: Path = [...path, "ends", names.endIndex(end.id)];
      const row: IAutoMovieModelProducts.IStatedEnd | undefined = issues.attempt(
        "model.assembly",
        place,
        () => stateEnd(end, place),
      );
      return row ? [row] : [];
    }),
  };

  function stateCoupling(coupling: IAutoMovieRigCoupling, place: Path): IAutoMovieRigCoupling {
    return mapCoupling(
      coupling,
      coupling.id,
      (name) => coupling.type === "swing"
        ? names.ball(name) ?? lack("ball", name, [...place, "ball"])
        : names.frame(name) ?? lack("link or site", name, place),
      (coordinate) => names.coordinate(coordinate) ?? issues.fail(
        "model.assembly",
        "reference",
        place,
        `The imported rig has no coordinate "${coordinate.of}"${coordinate.axis === undefined ? " that needs no axis" : ` with the axis "${coordinate.axis}"`}.`,
        coordinate.of,
      ),
    );
  }

  function stateEnd(
    end: IAutoMovieModelProducts.IStatedEnd,
    place: Path,
  ): IAutoMovieModelProducts.IStatedEnd {
    if (end.bend && !names.joint(end.bend.joint))
      lack("joint", end.bend.joint, [...place, "bend", "joint"]);
    return {
      ...names.carried(end),
      site: names.site(end.site) ?? lack("site", end.site, [...place, "site"]),
    };
  }

  function lack(what: string, name: string, place: Path): never {
    return issues.fail(
      "model.assembly",
      "reference",
      place,
      `The imported rig has no ${what} "${name}".`,
      name,
    );
  }
}

/** What the names of a supplied rig stand for in its part. Null is a name that it lacks. */
interface IImportedNames {
  readonly coordinate: (coordinate: IAutoMovieRigCoordinate) => IAutoMovieRigCoordinate | null;
  readonly ball: (joint: string) => string | null;

  /** Whether a joint has this id, which the part keeps on the link that carries its contents. */
  readonly joint: (id: string) => boolean;

  /** A link or a site by its own frame. */
  readonly frame: (id: string) => string | null;
  readonly site: (id: string) => string | null;

  /** An end in the frame of the link of the part from which its chain begins. */
  readonly carried: (end: IAutoMovieModelProducts.IStatedEnd) => IAutoMovieModelProducts.IStatedEnd;

  /** The place of an end in the declaration, which may list others before it. */
  readonly endIndex: (id: string) => number;
}
