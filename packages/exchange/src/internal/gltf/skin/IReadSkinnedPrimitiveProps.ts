import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IAccessorSource } from "../accessor/IAccessorSource";

/** One primitive and the size of the skin that moves it. */
export interface IReadSkinnedPrimitiveProps {
  source: IAccessorSource;
  primitive: Record<string, unknown>;
  path: string;
  /** Number of joints in the skin. */
  joints: number;
  findings: IAutoMovieGltfInspection.IFinding[];
}
