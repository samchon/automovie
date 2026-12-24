import type { IStoryLayer } from "./IStoryLayer";

/** A layer of a named route, before stages and scope are applied. */
export interface IStoryRouteLayer extends Omit<
  IStoryLayer,
  "root" | "stage" | "outlineStage"
> {
  /** Whether its folders divide the work into parts that a pilot selects. */
  partitioned?: boolean;
}
