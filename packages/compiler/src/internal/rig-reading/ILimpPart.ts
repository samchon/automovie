import type { IAutoMovieModelYield } from "@automovie/interface";

/** A limp part of the declaration, and the parts that it is in the model, one for each solid. */
export interface ILimpPart<Type extends IAutoMovieModelYield["type"]> {
  /** Id of the part of the model where it is one, else the name in the declaration. */
  readonly id: string;

  /** Ids of its parts in the model, in the order in which the shape makes them. */
  readonly parts: readonly string[];

  /** What the declaration states of it. */
  readonly give: Extract<IAutoMovieModelYield, { readonly type: Type }>;
}
