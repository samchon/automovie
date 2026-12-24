import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieRigMass,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import {
  AutoMoviePhysicsContentsWeighing,
  AutoMoviePhysicsMassAssuming,
} from "@automovie/physics";

import { findPieces } from "./findPieces";

/**
 * Weigh each link of a body at a second, in the order of its resolved links.
 *
 * What the links hold counts as full as it is then. A link without a stated mass weighs what its
 * solids would in water. A body without a movement there has the values with which it begins, or
 * those of rest.
 */
export function massesOfLinks(
  { bodies }: Pick<IAutoMovieResolvedStaging, "bodies">,
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  second: number,
): readonly IAutoMovieRigMass[] {
  const { rig, start } = bodies[body]!;
  const own: IAutoMovieResolvedPieces | null = findPieces(
    pieces,
    body,
    second,
    "right",
  );
  return AutoMoviePhysicsContentsWeighing.weigh({
    rig,
    masses: rig.links.map(({ id }) => {
      const { mass, solids } = rig.rig.links.find((link) => link.id === id)!;
      return mass ?? AutoMoviePhysicsMassAssuming.assume({ solids });
    }),
    read: (coordinate) => {
      if (own === null)
        return start?.values[coordinate] ?? rig.coordinates[coordinate]!.rest;
      const curve: IAutoMovieStagedCurve | null = own.coordinates[coordinate] ?? null;
      if (curve === null) return own.still[coordinate]!;
      const value: Float64Array = new Float64Array(1);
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
