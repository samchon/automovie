import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";

const INCH: number = AutoMovieArchetypeUnits.INCH;

/** A wooden top and the strip of its front edge a person perches on. */
const TOP = { top: 0.04, perchDepth: 0.15 } as const;

/** Four round legs near the corners, and the grips past them. */
const LEGS = {
  ...TOP,
  leg: 0.05,
  legInset: 0.05,
  gripInset: 0.03,
  gripOffset: 0.1,
} as const;

/**
 * The sizes each kind has until its author states others. A figure no source
 * below states is estimated.
 *
 * @reference 2010 ADA Standards 902.3, https://www.access-board.gov/ada/, and
 *   NKBA Kitchen Planning Guidelines with Access Standards,
 *   https://kb.nkba.org/uploads/2022/05/Kitchen-Planning-Guidelines.pdf: dining
 *   surfaces from 28 to 30 in, of which this is the middle; 36 in counters up to
 *   635 mm deep; 42 in counters with 12 in of knee space before them.
 * @reference Approved Document M Volume 1, Appendix D furniture schedule,
 *   https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/540330/BR_PDF_AD_M1_2015_with_2016_amendments_V3.pdf:
 *   dining tables 800 mm deep and 800 to 1650 mm long, coffee tables of 500 by
 *   1050 mm.
 * @reference EN 527-1:2011 Table 1,
 *   https://cdn.standards.iteh.ai/samples/26022/6cc3729a004c4ce9a231c68a38e8620c/SIST-EN-527-1-2012.pdf:
 *   desks 740 mm high and at least 800 mm deep.
 * @reference Delfield, Shelleysteel SCS mobile cashier's counter,
 *   https://cdn.restaurantsupply.com/pdf/9/6/4/9644b43a-1127-42c0-87fa-1935fe9071fa.pdf:
 *   30 in deep and 36 in high.
 * @reference IKEA, RIMFORSA work bench 903.992.84,
 *   https://www.ikea.com/gb/en/p/rimforsa-work-bench-stainless-steel-bamboo-90399284:
 *   120 by 63.5 by 92 cm.
 * @reference Smith System, Silhouette student desk #01601,
 *   https://smithsystem.com/wp-content/uploads/2017/10/ss_01601_2018.pdf: a top
 *   of 18 by 24 in, 5/8 in thick, and 33 lb.
 * @reference Woerner Industries, Church and Funeral Furniture Catalog 2023, p.
 *   09, https://store.occatholic.com/Images/Woerner_Catalog.pdf: the 5061 altar
 *   of 72 by 30 by 40 in.
 */
export const TABLE_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeTable.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeTable.Dimension, number>>>
  >
> = {
  dining: { ...LEGS, height: 29 * INCH, length: 1.2, depth: 0.8 },
  desk: { ...LEGS, height: 0.74, depth: 0.8 },
  coffee: { ...LEGS, length: 1.05, depth: 0.5 },
  workbench: { ...LEGS, height: 0.92, length: 1.2, depth: 0.635 },
  pupilDesk: {
    ...LEGS,
    top: (5 / 8) * INCH,
    length: 24 * INCH,
    depth: 18 * INCH,
    mass: 33 * AutoMovieArchetypeUnits.POUND,
  },
  counter: { ...TOP, height: 0.914, depth: 0.635, knee: 0.05, panel: 0.018 },
  serviceCounter: {
    ...TOP,
    height: 36 * INCH,
    depth: 30 * INCH,
    knee: 0.05,
    panel: 0.018,
  },
  bar: { ...TOP, height: 1.067, depth: 0.94, knee: 0.305, panel: 0.018 },
  altar: {
    ...TOP,
    height: 40 * INCH,
    length: 72 * INCH,
    depth: 30 * INCH,
    pedestalWidth: 0.36,
    pedestalDepth: 0.53,
    pedestalInset: 0.05,
    panel: 0.025,
    gripInset: 0.03,
    gripOffset: 0.1,
  },
};
