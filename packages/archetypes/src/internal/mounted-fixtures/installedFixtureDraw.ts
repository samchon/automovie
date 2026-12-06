import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

import type { FixtureDrawInstalledFamily } from "./FixtureDrawInstalledFamily";

/**
 * Draw the measured bands and build one composite appliance or plumbing
 * fixture.
 *
 * @param family The existing seed namespace.
 * @param name The displayed model name.
 * @param units The original unit record.
 * @param bands The selected producer's bands.
 * @param familyBands The original bands used to refuse fields belonging to a
 *   different variant.
 * @param params The fixed dimensions and optional id.
 * @param seed The seed for unfixed dimensions.
 * @param construct The selected producer's construction.
 * @returns The fixture and its contact frames.
 * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside the
 *   selected fixture's bands.
 */
export function installedFixtureDraw<Id extends string, D extends string>(
  family: FixtureDrawInstalledFamily,
  name: string,
  units: Readonly<Record<D, AutoMovieArchetypeDrawSession.Unit>>,
  bands: Readonly<Partial<Record<D, IAutoMovieArchetypeBand>>>,
  familyBands: Readonly<
    Record<string, Readonly<Partial<Record<D, IAutoMovieArchetypeBand>>>>
  >,
  params: Partial<Record<D, number>> & {
    id?: string;
  },
  seed: number | undefined,
  construct: (
    builder: AutoMovieArchetypeBuilder<Id, D>,
    dimensions: Partial<Record<D, number>>,
  ) => void,
): AutoMovieArchetype<Id, D> {
  const draw: AutoMovieArchetypeDrawSession<D> =
    new AutoMovieArchetypeDrawSession(family, units, seed, params);
  const measured: Partial<Record<D, number>> & {
    mass?: number;
  } = draw.dimensions(bands, familyBands);
  const builder: AutoMovieArchetypeBuilder<Id, D> =
    new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "metal",
      id: params.id,
      name,
      draw,
    });
  construct(builder, measured);
  return builder.build(measured.mass!);
}
