import type { AutoMovieArchetypeMaterial } from "../../core/AutoMovieArchetypeMaterial";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { MATERIAL_KINDS } from "./MATERIAL_KINDS";

/** Requires a recognized physical material name. */
export function admitMaterialArchetype(material: AutoMovieArchetypeMaterial.Kind | undefined, archetype: string): AutoMovieArchetypeMaterial.Kind {
  if (material !== undefined) return material;
  throw new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype,
    axis: "material",
    value: material,
    feasible: {
      kind: "alternatives",
      values: [...MATERIAL_KINDS],
    },
    reason: "a body needs an explicitly declared physical material",
    fix: "declare the body's physical material; use composite for an actually mixed construction",
  });
}
