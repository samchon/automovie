import type { IRenderMaterialRefused } from "./IRenderMaterialRefused";
import type { IRenderMaterialResolved } from "./IRenderMaterialResolved";

/** The outcome of resolving one cross-model material id. */
export type IRenderMaterialResolution =
  | IRenderMaterialResolved
  | IRenderMaterialRefused;
