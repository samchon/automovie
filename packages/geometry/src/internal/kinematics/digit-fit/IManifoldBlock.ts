import type { IManifoldCustomBlock } from "./IManifoldCustomBlock";
import type { IManifoldEuclideanBlock } from "./IManifoldEuclideanBlock";
import type { IManifoldSe3Block } from "./IManifoldSe3Block";
import type { IManifoldSo3Block } from "./IManifoldSo3Block";

/**
 * Manifold parameter block descriptor for Ceres-style local tangent-space
 * optimization (`Plus` / `Minus`).
 *
 * Source: `ceres-solver/ceres-solver@70d6efc7c7` (BSD-3-Clause),
 * `include/ceres/manifold.h:126-180`.
 */
export type IManifoldBlock =
  | IManifoldEuclideanBlock
  | IManifoldSo3Block
  | IManifoldSe3Block
  | IManifoldCustomBlock;
