import type { IAutoMovieAffordance } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

/*
 * The units of saved architectural recipes and the dimension-only draw used by
 * wall-backed fixtures.
 */
export namespace FixtureDraw {
  /*
   * The part of a fixture builder that writes a particular set of contacts.
   */
  export interface IContactWriter<Id extends string> {
    /*
     * Record an affordance with one of this helper's contact identifiers.
     * Parameter contact: The frame and fields produced for the stated identifier.
     */
    affordance(
      contact: IAutoMovieAffordance & {
        id: Id;
      },
    ): void;
  }
  /*
   * The values installed accepts at this place in its signature.
   */
  export type InstalledFamily = "appliance" | "sanitary";
  /*
   * Draw the measured bands and build one composite appliance or plumbing
   * fixture.
   * Parameter family: The existing seed namespace.
   * Parameter name: The displayed model name.
   * Parameter units: The original unit record.
   * Parameter bands: The selected producer's bands.
   * Parameter familyBands: The original bands used to refuse fields belonging to a
   * different variant.
   * Parameter params: The fixed dimensions and optional id.
   * Parameter seed: The seed for unfixed dimensions.
   * Parameter construct: The selected producer's construction.
   * Returns: The fixture and its contact frames.
   * For a fixed dimension outside the
   * selected fixture's bands.
   */
  export function installed<Id extends string, D extends string>(
    family: InstalledFamily,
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
}
