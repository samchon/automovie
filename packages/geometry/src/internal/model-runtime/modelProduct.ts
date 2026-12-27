import type {
  IAutoMovieCompilerModel,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import type { ContentDemand } from "./ContentDemand";
import type { IContentAsk } from "./IContentAsk";
import type { IModelRecord } from "./IModelRecord";
import { MODEL_CONTENTS } from "./MODEL_CONTENTS";
import { MODEL_PRODUCTS } from "./MODEL_PRODUCTS";
import { ModelIssues } from "./ModelIssues";
import { contentProduct } from "./contentProduct";

/**
 * Read one product of a model.
 *
 * The two tables name what a model holds. Every other product belongs to a provider,
 * and a drawing holds nothing of it.
 */
export function modelProduct(
  record: IModelRecord,
  demand: Demand,
  issues: ModelIssues = new ModelIssues(),
): Product {
  const { type } = demand;
  if (Object.hasOwn(MODEL_CONTENTS, type))
    return contentProduct({
      type,
      content: MODEL_CONTENTS[type as ContentDemand["type"]](record),
      demand,
    } as IContentAsk, issues);
  // The key of the table is the type of the demand, so the reader takes this demand.
  const read = (
    Object.hasOwn(MODEL_PRODUCTS, type) ? MODEL_PRODUCTS[type] : undefined
  ) as
    | ((record: IModelRecord, demand: Demand, issues: ModelIssues) => Product)
    | undefined;
  if (!read)
    throw new RangeError(`No evidence for ${type} on ${record.model.id}`);
  return read(record, demand, issues);
}
type Demand = IAutoMovieCompilerModel.IProduct[1];

type Product = IAutoMovieModelProducts[keyof IAutoMovieModelProducts];
