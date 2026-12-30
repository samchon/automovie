import type { IHumanLimbRest } from "./IHumanLimbRest";
import type { IHumanMound } from "./IHumanMound";

/** Skin of a trunk or a limb, in millimetres along the side and the front axes from the bone. */
export interface IHumanLimbSkin {
  /** Middle of the skin at a place in bones. Directions turn about it. */
  middle: {
    (place: number): readonly [side: number, front: number];
    /** Write the section centre into a private pair for a contact query. */
    into?(place: number, out: [number, number]): void;
  };
  /** From the middle to the skin in a direction in degrees. */
  radius(place: number, direction: number): number;
  /** Angular derivative of a fitted section in millimetres per degree. */
  angular?(place: number, direction: number): number;
  /** Breadth of a trunk over its ribs, without the breasts and the muscles beside them. */
  ribs?(place: number): number;
  /** The breasts that its radius already holds. */
  readonly mound?: IHumanMound;
  /** Where its fit came to rest. */
  readonly rest?: IHumanLimbRest;
}
