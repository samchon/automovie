import type {
  IAutoMovieModelFriction,
  IAutoMovieModelSubstance,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";

/**
 * Give each part that measured its own friction a material of its own, `<part>#surface`.
 *
 * One id means one matter in all rigs, so the pairs of a part cannot stand under the name
 * of its material. They come before those of the material, which it keeps for every other
 * opponent. A pair that only the opponent states for the common material does not reach
 * it, and a solve that needs that pair refuses.
 */
export function ownFriction(source: IModelSource): IModelSource {
  const substances: Record<string, IAutoMovieModelSubstance> = { ...source.substances };
  const names: Map<string, string> = new Map();
  for (const [part, rows] of Object.entries(source.frictions)) {
    const shapes: readonly IAutoMoviePhysicalShape[] = source.solids[part] ?? [];
    if (shapes.length === 0) continue;
    const common: IAutoMovieModelSubstance | undefined = source.substances[shapes[0]!.material];
    const others: readonly IAutoMovieModelFriction[] = (common?.friction ?? []).filter(
      (row) => rows.every((own) => own.against !== row.against),
    );
    const id: string = `${part}#surface`;
    substances[id] = { ...common, id, friction: [...rows, ...others] };
    for (const shape of shapes) names.set(shape.id, id);
  }
  if (names.size === 0) return source;
  const { entity } = source;
  return {
    ...source,
    substances,
    solids: Object.fromEntries(Object.entries(source.solids).map(([part, shapes]) => [part, shapes.map(rename)])),
    entity: entity === null ? null : {
      ...entity,
      bodies: entity.bodies.map((body) => ({ ...body, shapes: body.shapes.map(rename) })),
    },
  };

  function rename(shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape {
    const material: string | undefined = names.get(shape.id);
    return material === undefined ? shape : { ...shape, material };
  }
}
