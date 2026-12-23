import type { IAnimationOutput } from "../../gltf/animation/IAnimationOutput";

/** One property of the document that a track writes. */
export interface IGltfOutput {
  /** JSON pointer of the property. */
  readonly address: `/${string}`;

  /** Storage of its values. */
  readonly type: IAnimationOutput["type"];
}
