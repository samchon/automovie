import type { IAutoMovieStagingLayer } from "@automovie/interface";

import { onPart } from "../../../internal/statement/onPart";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { LAID } from "./LAID";

/**
 * A tool with earth on its blade: the layer `load`. Each load comes upon it in its time. Nothing takes it off, so it leaves
 * where what is laid down elsewhere names this layer as the one that it comes `of`.
 */
export function laden({ body, ...model }: IPlacedModel, { site, part, loads }: laden.ILoads): IPlacedModel {
  return {
    ...model, body: {
      ...body, layers: [{ ...LAID.clod, id: "load", on: site, parts: [part], by: [], lays: loads.map((load) => ({ ...load, at: onPart(body.id, site) })) }],
    },
  };
}
export namespace laden {
  /** What comes upon a blade. */
  export interface ILoads {
    /** The site of the face that bears it. */
    readonly site: string;

    /** The part of the model that is the blade. */
    readonly part: string;

    /** When, how wide, and how much. */
    readonly loads: readonly Omit<IAutoMovieStagingLayer.ILay, "at">[];
  }
}
