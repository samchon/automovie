import type { IModelPartReading } from "../IModelPartReading";

/** A part's shapes with their frames in a site's. */
export type IModelRelated = Pick<IModelPartReading, "solids" | "drawn">;
