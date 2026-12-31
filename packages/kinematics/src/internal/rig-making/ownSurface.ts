import type {
  IAutoMovieModelFriction,
  IAutoMovieModelSubstance,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";

/**
 * Give each part that measured its own friction or gives way under a load a material of
 * its own, `<part>#surface`.
 *
 * One id means one matter in all rigs, so what a part measured cannot stand under the
 * name of its material. Its pairs come before those of the material, which it keeps for
 * every other opponent, whichever of the two states them. A pair that only a matter outside
 * this model states for the common material does not reach it.
 *
 * A line has no solid. Its cord names the material of the line.
 */
export function ownSurface(source: IModelSource): IModelSource {
  const substances: Record<string, IAutoMovieModelSubstance> = {
    ...source.substances,
  };
  const names: Map<string, string> = new Map();
  /** The material that each surface of a part is of, by the id of the surface. */
  const matters: Map<string, string> = new Map();
  const lines: ReadonlySet<string> = new Set(
    source.lines.map((line) => line.id),
  );
  const pressed: readonly string[] = Object.entries(source.yields).filter((
    [, give],
  ) => give.type === "squeeze").map(
    ([part]) => part,
  );
  for (const part of new Set([...Object.keys(source.frictions), ...pressed])) {
    const rows: readonly IAutoMovieModelFriction[] = Object.hasOwn(
      source.frictions,
      part,
    )
      ? source.frictions[part]!
      : [];
    const shapes: readonly IAutoMoviePhysicalShape[] = source.solids[part] ??
      [];
    if (shapes.length === 0 && !lines.has(part)) continue;
    const common: IAutoMovieModelSubstance | undefined = shapes.length === 0
      ? undefined
      : source.substances[shapes[0]!.material];
    const measured = new Set(rows.map((row) => row.against));
    const others = (common?.friction ?? []).filter((row) => !measured.has(row.against));
    const id: string = `${part}#surface`;
    substances[id] = { ...common, id, friction: [...rows, ...others] };
    if (common !== undefined) matters.set(id, common.id);
    for (const shape of shapes) names.set(shape.id, id);
  }
  // What another matter states against the material holds against each surface of it too.
  // Snapshot the original rows in declaration order. A reverse pair
  // inherited by one surface cannot in turn supply another surface.
  const incoming = new Map<string, (readonly [string, IAutoMovieModelFriction])[]>();
  for (const matter of matters.values()) incoming.set(matter, []);
  if (incoming.size)
    for (const { id, friction } of Object.values(substances))
      for (const row of friction ?? [])
        incoming.get(row.against)?.push([id, row]);
  for (const [id, matter] of matters) {
    const known: Map<string, IAutoMovieModelFriction> = new Map(
      (substances[id]!.friction ?? []).map((row) => [row.against, row]),
    );
    for (const [of, row] of incoming.get(matter)!)
      if (!known.has(of)) known.set(of, { ...row, against: of });
    substances[id] = { ...substances[id]!, friction: [...known.values()] };
  }
  const { entity } = source;
  return {
    ...source,
    substances,
    solids: Object.fromEntries(
      Object.entries(source.solids).map(([part, shapes]) => [
        part,
        shapes.map(rename),
      ]),
    ),
    entity: entity === null
      ? null
      : {
          ...entity,
          bodies: entity.bodies.map((body) => ({
            ...body,
            shapes: body.shapes.map(rename),
          })),
        },
  };

  function rename(shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape {
    const material: string | undefined = names.get(shape.id);
    return material === undefined ? shape : { ...shape, material };
  }
}
