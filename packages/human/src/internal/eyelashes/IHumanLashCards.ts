import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import type { IHumanHairPicture } from "../scalp-hair/IHumanHairPicture";
import type { IHumanLashSet } from "./IHumanLashSet";

/** Crossed strips that stand for the lashes of one side in a picture. */
export interface IHumanLashCards {
  /**
   * Edges of the strips, left and right. Each lash has two strips, one after the
   * other.
   *
   * All four are bound where their lash is bound, so a strip leaves the lid at
   * the root of its lash in every pose.
   */
  readonly rails: IHumanLashSet;

  /** Place in the picture, two per point of each rail. */
  readonly uvs: Float32Array;

  /** Triangles, three points of the rails each. */
  readonly indices: Uint32Array;

  /**
   * Draw the lashes of every card.
   *
   * @param blend Pigmented lashes of a mixture, null for a single colour.
   */
  draw(blend: IHumanHairBlend | null): IHumanHairPicture;
}
