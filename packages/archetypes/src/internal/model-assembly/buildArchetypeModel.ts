import { AutoMovieCoreModelMaterial } from "@automovie/core";
import type {
  AutoMovieAcousticMaterial,
  IAutoMovieAffordance,
  IAutoMovieModelFriction,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeFracture } from "../../core/AutoMovieArchetypeFracture";
import type { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import type { IAutoMovieArchetypeRecord } from "../../core/IAutoMovieArchetypeRecord";
import type { IResolvedArchetypeMasses } from "../physical-properties/IResolvedArchetypeMasses";
import { resolveArchetypeMasses } from "../physical-properties/resolveArchetypeMasses";
import type { IArchetypeBuilderParts } from "./IArchetypeBuilderParts";

/** Prepare the recorded parts, physical properties and contact fields of a model. */
export function buildArchetypeModel<Id extends string, Dimension extends string>(
  props: AutoMovieArchetypeBuilder.IProps<Dimension>,
  inventory: IArchetypeBuilderParts,
  affordances: (IAutoMovieAffordance & { id: Id })[],
  spans: AutoMovieArchetypeSpan.ISpan[],
  fractures: AutoMovieArchetypeFracture.ISet[],
  record: IAutoMovieArchetypeRecord | undefined,
  mass: number,
  contact?: AutoMovieArchetypeBuilder.IBuildContact,
  prepared?: IResolvedArchetypeMasses,
): AutoMovieArchetype<Id, Dimension> {
  const acoustic: AutoMovieAcousticMaterial | null =
    props.acoustic ?? AutoMovieCoreModelMaterial.ACOUSTIC[props.material];
  const pair: IAutoMovieModelFriction | null =
    contact?.rests === undefined
      ? null
      : AutoMovieCoreModelMaterial.friction(
          contact.rests,
          contact.ground ?? "concrete",
        );
  const resolvedMasses: IResolvedArchetypeMasses = prepared ?? resolveArchetypeMasses(
    inventory.parts,
    mass,
    inventory.density,
    inventory.shares,
    inventory.cells,
  );
  return new AutoMovieArchetype<Id, Dimension>({
    archetype: props.draw.archetype,
    id: props.id ?? props.draw.archetype,
    name: props.name,
    parts: inventory.parts,
    cells: inventory.cells,
    affordances,
    materials: [...inventory.materials.values()],
    properties: resolvedMasses.properties,
    friction: pair === null ? null : middle(pair.static),
    kineticFriction:
      pair === null || pair.kinetic === null ? null : middle(pair.kinetic),
    surfaces: inventory.surfaces,
    material: props.material,
    ...(acoustic === null ? {} : { acoustic }),
    restitution: contact?.restitution ?? null,
    drag: contact?.drag ?? null,
    contact: contact?.outcome ?? null,
    fractures,
    masses: resolvedMasses.masses,
    dimensions: props.draw.values,
    provenance: props.draw.provenance,
    spans,
    ...(record === undefined ? {} : { record }),
  });
}

/** A coefficient, or the middle of the range its source measured. */
function middle(value: number | readonly [number, number]): number {
  return typeof value === "number" ? value : (value[0] + value[1]) / 2;
}
