import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeStorage } from "../../../templates/furniture/AutoMovieArchetypeStorage";

const INCH: number = AutoMovieArchetypeUnits.INCH;

/** A bar on two feet, estimated. */
const PULL = {
  pullLength: 0.12,
  pullDiameter: 0.012,
  pullClearance: 0.03,
} as const;

/** How a drawer's box, front and slides stand in their bay. */
const DRAWER = {
  ...PULL,
  leaf: 0.02,
  wall: 0.012,
  reveal: 0.01,
  boxRoom: 0.03,
  rearGap: 0.01,
  slideSpace: 0.0127,
  slideHeight: 0.0457,
  slideMember: 0.004,
} as const;

/**
 * The sizes each kind has until its author states others. The wardrobe's and
 * the chest's height and every mass are the author's to state, and a named
 * model gives the rest. A figure no source below states is estimated.
 *
 * @reference [Approved Document M Volume 1, Appendix D furniture schedule](https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/540330/BR_PDF_AD_M1_2015_with_2016_amendments_V3.pdf):
 *   a double wardrobe of 600 by 1200 mm and a chest of drawers of 450 by 750 mm.
 * @reference [2010 ADA Standards 404.2.7](https://www.access-board.gov/ada/chapter/ch04/):
 *   door hardware from 865 to 1220 mm above the floor, whose middle the pulls stand
 *   at.
 * @reference [Accuride, 3832E technical sheet](https://res.cloudinary.com/amerhart/image/upload/Documents/Product/3832E%20Technical%20Sheet.pdf):
 *   a side space of 12.7 mm and a height of 45.7 mm.
 * @reference [Lyon, standard steel lockers specification sheet](https://www.directools.com/documents/all/LYON_5042_Specification_Sheet.pdf):
 *   a 72 in single tier on 6 in legs.
 * @reference [Penco, Vanguard specification](https://www.pencoproducts.com/media/3677/vanguard-snapshot-specs_jan2019.pdf):
 *   a hat shelf 48 in over the locker's bottom.
 * @reference [IKEA, BILLY bookcase](https://www.ikea.com/de/en/p/billy-bookcase-white-00263850):
 *   80 by 28 by 202 cm.
 */
export const STORAGE_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeStorage.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeStorage.Dimension, number>>>
  >
> = {
  wardrobe: {
    ...PULL,
    width: 1.2,
    depth: 0.6,
    panel: 0.02,
    leaf: 0.02,
    pullHeight: 1.0425,
    pullInset: 0.04,
  },
  chest: { ...DRAWER, width: 0.75, depth: 0.45, panel: 0.02 },
  filingCabinet: {
    ...DRAWER,
    width: 15 * INCH,
    depth: 25 * INCH,
    height: 52 * INCH,
    travel: 23.5 * INCH,
    panel: 0.02,
  },
  locker: {
    ...PULL,
    height: 72 * INCH,
    legs: 6 * INCH,
    legWidth: 0.03,
    shelfHeight: 48 * INCH,
    panel: 0.02,
    leaf: 0.02,
    pullHeight: 1.0425,
    pullInset: 0.04,
    swing: 120,
  },
  bookcase: { width: 0.8, depth: 0.28, height: 2.02, panel: 0.02, plinth: 0.12 },
};
