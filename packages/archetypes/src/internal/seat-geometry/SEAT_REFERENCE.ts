import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";

/** A slab on four round legs. */
const LEGGED = { slab: 0.04, leg: 0.04 } as const;

/** A hand's place on the edges of a seat two people carry. */
const LIFTED = { gripInset: 0.03, gripOffset: 0.1 } as const;

/** Upholstered arms and back, and the seats turned out of the corners. */
const SOFT = { panel: 0.03, arm: 0.05, cornerGap: 0.005 } as const;

const BENCH = {
  ...LEGGED,
  ...LIFTED,
  seatHeight: 0.4575,
  seatDepth: 0.56,
  seatWidth: 0.61,
} as const;

/**
 * The sizes each kind has until its author states others. Inside a range a
 * source states, the figure is near its middle. A figure no source below
 * states, such as every thickness, is estimated.
 *
 * @reference Blackler et al. 2018, Seating in aged care, SAGE Open Medicine,
 *   https://pmc.ncbi.nlm.nih.gov/articles/PMC5758957: chair seats 430 mm and
 *   lounge seats 380 to 457 mm high, 380 to 480 mm deep and 409 mm wide, and
 *   arms 250 mm over the seat.
 * @reference EN 1335-1:2020 Table 2,
 *   https://www.bureaustoel.nl/wp-content/uploads/2022/01/NEN-EN-1335-1-april-2020.pdf:
 *   office seats 425 to 485 mm deep, arms 200 to 250 mm high, at least 50 mm
 *   wide and 460 to 510 mm apart, a back at least 360 mm high and an underframe
 *   reaching 415 mm at most.
 * @reference ANSI/HFES 100-2007, as summarised by WELL v2,
 *   https://standard.wellcertified.com/v8/node/24535: office seats adjustable
 *   within 38 to 56 cm.
 * @reference 2010 ADA Standards 903, https://www.access-board.gov/ada/: bench
 *   seats 430 to 485 mm high and 510 to 610 mm deep, with a back to 455 mm.
 * @reference NKBA Kitchen Planning Guidelines with Access Standards, Guideline
 *   9, https://kb.nkba.org/uploads/2022/05/Kitchen-Planning-Guidelines.pdf: 610
 *   mm of width for each seated diner, and the 42 in counter that a bar stool
 *   stands 10 to 12 in below.
 * @reference Approved Document M Volume 1, Appendix D furniture schedule,
 *   https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/540330/BR_PDF_AD_M1_2015_with_2016_amendments_V3.pdf:
 *   settees 850 mm deep that grow 550 mm with each place.
 */
export const SEAT_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeSeat.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeSeat.Dimension, number>>>
  >
> = {
  dining: {
    ...LEGGED,
    seatHeight: 0.445,
    seatDepth: 0.43,
    seatWidth: 0.43,
    backHeight: 0.41,
    panel: 0.03,
  },
  office: {
    slab: 0.04,
    panel: 0.03,
    arm: 0.05,
    seatHeight: 0.45,
    seatDepth: 0.455,
    seatWidth: 0.48,
    backHeight: 0.42,
    armHeight: 0.225,
    base: 0.3,
    hub: 0.08,
    column: 0.06,
    spoke: 0.04,
    caster: 0.05,
    casterWidth: 0.024,
    post: 0.024,
    tube: 0.002,
    recline: 25,
  },
  armchair: {
    ...LEGGED,
    ...LIFTED,
    ...SOFT,
    seatHeight: 0.42,
    seatDepth: 0.43,
    seatWidth: 0.48,
    backHeight: 0.41,
    armHeight: 0.25,
  },
  stool: { ...LEGGED, seatHeight: 0.45, seatWidth: 0.32 },
  barStool: {
    ...LEGGED,
    seatHeight: 0.79,
    seatWidth: 0.32,
    footrestDrop: 0.445,
    footrest: 0.024,
    tube: 0.002,
  },
  bench: { ...BENCH, backHeight: 0.455, panel: 0.03 },
  backlessBench: BENCH,
  sofa: {
    ...LEGGED,
    gripOffset: LIFTED.gripOffset,
    ...SOFT,
    seatHeight: 0.42,
    seatDepth: 0.55,
    seatWidth: 0.55,
    backHeight: 0.4,
    armHeight: 0.25,
    lip: 0.04,
    board: 0.03,
    handRoom: 0.05,
  },
};
