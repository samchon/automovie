import type { AutoMovieArchetypePanel } from "./AutoMovieArchetypePanel";
import type { IAutoMoviePartLeaf } from "@automovie/interface";
import { declarePanelLeaf } from "../../internal/templates/AutoMovieArchetypePanel/declarePanelLeaf";

/** Shared declarations for panel leaf composition. */
export namespace AutoMovieArchetypePanelLeaf {
  /** Declare a replaceable solid door or panel leaf with hinge, guide, carrier and push declarations. */
  export function part(params?: AutoMovieArchetypePanel.ILeafParams): IAutoMoviePartLeaf {
    return declarePanelLeaf(params);
  }
}
