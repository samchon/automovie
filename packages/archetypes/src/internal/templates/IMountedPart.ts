import type {
  IAutoMoviePart,
  IAutoMoviePartAxis,
  IAutoMoviePartRef,
  IAutoMoviePartSlot,
  IAutoMoviePartUse,
} from "@automovie/interface";

/** A filling at one port, or a keyed copy at each of several ports. */
export interface IMountedPart {
  readonly part: IAutoMoviePart | IAutoMoviePartUse;
  readonly demand: IAutoMoviePartSlot.IDemand & { readonly mount: string };
  readonly at: IAutoMoviePartRef | { readonly copies: Readonly<Record<string, IAutoMoviePartRef>> };
  readonly joint?: Omit<IAutoMoviePartAxis, "from" | "to">;
  readonly joinName?: string;
  /** Publish local names under these keys, suffixed by the copy key for a row. */
  readonly publish?: Partial<Record<"controls" | "sites" | "ports" | "bands", Readonly<Record<string, string>>>>;
}
