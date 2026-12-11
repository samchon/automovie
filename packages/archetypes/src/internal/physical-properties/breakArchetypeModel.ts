import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFracture } from "../../core/AutoMovieArchetypeFracture";
import { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";

/** Convert an admitted fracture into posed archetypes with their fragment velocities. */
export function breakArchetypeModel<Id extends string, Dimension extends string>(rest: AutoMovieArchetype.IProps<Id, Dimension, AutoMovieArchetypeMass.IProperties | null>, hit: AutoMovieArchetypeFracture.IHit): AutoMovieArchetypeFracture.IPieces<Id, Dimension> | null {
  const properties: AutoMovieArchetypeMass.IProperties | null =
    rest.properties;
  if (properties === null) return null;
  const split: AutoMovieArchetypeFracture.IBroken<Id, Dimension> | null =
    readArchetypeOperation(AutoMovieArchetypeFracture.split({ ...rest, properties }, hit));
  if (split === null) return null;
  return {
    remainder:
      split.remainder === null
        ? null
        : new AutoMovieArchetype<Id, Dimension>(split.remainder),
    fragments: split.fragments.map(
      (
        f: AutoMovieArchetypeFracture.IFragment<Dimension, Id>,
      ): AutoMovieArchetypeFracture.IPiece<Dimension, Id> => ({
        id: f.id,
        archetype: new AutoMovieArchetype<Id, Dimension>(f.props),
        velocity: f.velocity,
      }),
    ),
  };
}
