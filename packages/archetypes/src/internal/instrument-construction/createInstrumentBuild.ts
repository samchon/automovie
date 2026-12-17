import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";
import { drawInstrument } from "./drawInstrument";

/**
 * Build one instrument in the original seed namespace and return its local
 * parts and contacts.
 */
export function createInstrumentBuild<Id extends AutoMovieArchetypeInstrument.Affordance>(
  kind: AutoMovieArchetypeInstrument.Kind,
  name: string,
  params: Readonly<
    Partial<Omit<AutoMovieArchetypeInstrument.IParams, "kind">>
  >,
  seed: number | undefined,
  construct: (
    builder: AutoMovieArchetypeBuilder<
      Id,
      AutoMovieArchetypeInstrument.Dimension
    >,
    dimensions: Partial<
      Record<AutoMovieArchetypeInstrument.Dimension, number>
    >,
  ) => void,
): AutoMovieArchetype.IConstruction<Id, AutoMovieArchetypeInstrument.Dimension> {
  const admitted: ReturnType<typeof drawInstrument> = drawInstrument(
    kind,
    params,
    seed,
  );
  if (!admitted.success) return admitted;
  const { draw, dimensions } = admitted.value;
  const builder: AutoMovieArchetypeBuilder<
    Id,
    AutoMovieArchetypeInstrument.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: kind === "bugle" ? "metal" : "wood",
    id: params.id,
    name,
    draw,
  });
  construct(builder, dimensions);
  return { success: true, value: builder.build(dimensions.mass!) };
}
