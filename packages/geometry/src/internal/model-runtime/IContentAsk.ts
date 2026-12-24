import type { ContentDemand } from "./ContentDemand";
import type { IModelContents } from "./IModelContents";

/** A demand for a computed product, with what the product reads. */
export type IContentAsk = { [Type in ContentDemand["type"]]: {
  readonly type: Type;
  readonly content: IModelContents[Type];
  readonly demand: Extract<ContentDemand, { readonly type: Type }>;
} }[ContentDemand["type"]];
