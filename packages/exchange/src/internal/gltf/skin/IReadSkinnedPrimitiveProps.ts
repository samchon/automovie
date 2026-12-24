import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IAccessorSource } from "../accessor/IAccessorSource";

/** One primitive and the skin that moves it. */
export interface IReadSkinnedPrimitiveProps {
  source: IAccessorSource;
  primitive: Record<string, unknown>;
  path: string;
  /** Node of every joint in the skin, -1 for one that is no node. */
  joints: readonly number[];
  findings: IAutoMovieGltfInspection.IFinding[];
}
