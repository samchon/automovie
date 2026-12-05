import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

import { AutoMovieArchetypeMaterialData } from "./AutoMovieArchetypeMaterialData";

import type { AutoMovieArchetypeMaterial } from "../../core/AutoMovieArchetypeMaterial";

/** Requires a recognized physical material name. */
export function admitMaterialArchetype(material: AutoMovieArchetypeMaterial.Kind | undefined, archetype: string): AutoMovieArchetypeMaterial.Kind {
  if (
    material !== undefined &&
    AutoMovieArchetypeMaterialData.KINDS.includes(material)
  )
    return material;
  throw new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype,
    axis: "material",
    value: material,
    feasible: {
      kind: "alternatives",
      values: [...AutoMovieArchetypeMaterialData.KINDS],
    },
    reason: "a body needs an explicitly declared physical material",
    fix: "declare the body's physical material; use composite for an actually mixed construction",
  });
}
