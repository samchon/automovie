import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieRigMass,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import { AutoMoviePhysicsContentsWeighing } from "@automovie/physics";

import { findPieces } from "../pose-joining/findPieces";
import { weighLinks } from "../tree-sweep/weighLinks";

/**
 * Weigh each link of a body at a second, in the order of its resolved links.
 *
 * What the links hold counts as full as it is then. A link without a stated mass weighs what its
 * solids would in water. A body without a movement there has the values with which it begins, or
 * those of rest.
 *
 * @param masses The masses of its links without what they hold, where the request has weighed
 *   them already.
 */
export function massesOfLinks(
  { bodies }: Pick<IAutoMovieResolvedStaging, "bodies">,
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  second: number,
  masses?: readonly IAutoMovieRigMass[],
): readonly IAutoMovieRigMass[] {
  const { rig, start } = bodies[body]!;
  let own: IAutoMovieResolvedPieces | null | undefined;
  let value: Float64Array | undefined;
  return AutoMoviePhysicsContentsWeighing.weigh({
    rig,
    masses: masses ?? weighLinks(rig).masses,
    read: (coordinate) => {
      if (own === undefined) own = findPieces(pieces, body, second, "right");
      if (own === null)
        return start?.values[coordinate] ?? rig.coordinates[coordinate]!.rest;
      const curve: IAutoMovieStagedCurve | null = own.coordinates[coordinate] ?? null;
      if (curve === null) return own.still[coordinate]!;
      value ??= new Float64Array(1);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(
        curve,
        second,
        "right",
        value,
      );
      return value[0]!;
    },
  });
}
