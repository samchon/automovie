import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigSolid,
} from "@automovie/interface";

/** All solids of a rig in the order in which it states them, each with the number of its link. */
export function listSolids(
  rig: IAutoMovieResolvedRig,
): readonly IPlacedSolid[] {
  const numbers: ReadonlyMap<string, number> = new Map(
    rig.links.map(({ id }, link) => [id, link]),
  );
  return rig.rig.links.flatMap(({ id, solids }) =>
    solids.map((solid) => ({ solid, link: numbers.get(id)! })),
  );
}

/** A solid of a rig with the number of its link. */
interface IPlacedSolid {
  readonly solid: IAutoMovieRigSolid;
  readonly link: number;
}
