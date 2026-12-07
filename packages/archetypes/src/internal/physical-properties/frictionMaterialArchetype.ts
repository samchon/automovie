import { AutoMovieArchetypeMaterial } from "../../core/AutoMovieArchetypeMaterial";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/** Finds the catalogued friction for two surfaces in either order. */
export function frictionMaterialArchetype(a: AutoMovieArchetypeMaterial.Kind, b: AutoMovieArchetypeMaterial.Kind, archetype: string): AutoMovieArchetypeMaterial.IFriction {
  const key: string = a < b ? `${a}/${b}` : `${b}/${a}`;
  const row: AutoMovieArchetypeMaterial.IFriction | undefined = AutoMovieArchetypeMaterial.FRICTION[key];
  if (row !== undefined) return row;
  throw new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype,
    axis: "friction",
    value: key,
    feasible: {
      kind: "alternatives",
      values: Object.keys(AutoMovieArchetypeMaterial.FRICTION),
    },
    reason: `no source read here measured the friction of ${a} on ${b}`,
    fix: "declare surfaces whose pair a source measured, or read a source for this pair and add its row",
  });
}
