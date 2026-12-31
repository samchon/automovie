import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

import { declareDraft } from "../../internal/primitives/garment-draft/declareDraft";

/** Assemble garment contributions and blocks into one declaration in metres. */
export namespace AutoMovieArchetypeGarmentDraft {
  /** One part's contribution to a garment declaration. */
  export interface IPart
    extends Partial<
      Omit<IAutoMovieGarmentDeclaration, "type" | "id" | "location" | "name" | "density" | "fabric" | "spacing">
    > {
    /** Public ports carried by a scoped block; ignored in the declaration output. */
    readonly ports?: Readonly<Record<string, IAutoMovieGarmentDeclaration.IPort>>;
  }

  /** Named edges, figures, groups and chart additions available to joins and callers. */
  export interface IParams extends IPart, Pick<IAutoMovieGarmentDeclaration, "id" | "density" | "fabric" | "spacing"> {
    /** Readable garment name. Defaults to the declaration id. */
    readonly name?: string;

    /** Contributions in output order. Pass each returned block directly. */
    readonly parts: readonly IPart[];
  }

  /** Assemble pieces, seams, closures, sites and limits into one garment declaration. */
  export function draft(location: IAutoMovieCompilerLocation | undefined, params: IParams): IAutoMovieGarmentDeclaration {
    return declareDraft(location, params);
  }
}
