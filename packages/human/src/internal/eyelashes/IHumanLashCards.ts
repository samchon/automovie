import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import type { IHumanHairPicture } from "../scalp-hair/IHumanHairPicture";
import type { IHumanLashSet } from "./IHumanLashSet";

/** Bent cards that stand for the lashes of one side in a picture. */
export interface IHumanLashCards {
  /**
   * Edges and middles of the cards, three to a card from left to right.
   *
   * The three are bound where the lash nearest to the card's middle is bound, so
   * a card turns with the lid as one piece.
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
