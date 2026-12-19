import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { IDoorSizes } from "./IDoorSizes";

const { FOOT, INCH } = AutoMovieArchetypeUnits;

/**
 * The door sizes read, metres, each a standard's or a maker's closed list: the
 * leaf's width and height from ANSI/SDI A250.8-2017
 * (https://steeldoor.org/wp-content/uploads/2020/02/A250_8-1.pdf) Table 1's
 * nominal sizes (2 ft 10 in and 3 ft 0 in, the widths whose clear opening meets
 * the 32 in of ADA 404.2.3; 6 ft 8 in and 7 ft 0 in), its thickness from its
 * section 1.4 (1-3/8 and 1-3/4 in), a cylindrical lock's backset from the
 * Schlage ND Series data sheet
 * (https://allegion.ca/content/dam/allegion-us-2/web-files/schlage/information-documents/Schlage_ND_Series_Data_Sheet_106486.pdf)
 * (2-3/8 or 2-3/4 in), which a lever and a knob share and a sliding door's pull
 * is set at, and each Schlage ND lever style's length and projection from its
 * cut sheet
 * (https://cdn.shopify.com/s/files/1/0610/8813/7372/files/Schlage_ND_Series_Cut_Sheet.pdf?v=1717757895).
 */
export const DOOR_SIZES: Readonly<IDoorSizes> = {
  width: {
    "2ft10in": { figures: { width: 2 * FOOT + 10 * INCH } },
    "3ft0in": { figures: { width: 3 * FOOT } },
  },
  height: {
    "6ft8in": { figures: { height: 6 * FOOT + 8 * INCH } },
    "7ft0in": { figures: { height: 7 * FOOT } },
  },
  thickness: {
    "1-3/8in": { figures: { thickness: (1 + 3 / 8) * INCH } },
    "1-3/4in": { figures: { thickness: (1 + 3 / 4) * INCH } },
  },
  backset: {
    "2-3/8in": { figures: { backset: (2 + 3 / 8) * INCH } },
    "2-3/4in": { figures: { backset: (2 + 3 / 4) * INCH } },
  },
  lever: {
    ATH: {
      figures: { grip: (4 + 9 / 16) * INCH, projection: (3 + 5 / 16) * INCH },
    },
    BRK: {
      figures: { grip: (4 + 15 / 16) * INCH, projection: (3 + 1 / 16) * INCH },
    },
    BRW: {
      figures: { grip: (4 + 1 / 2) * INCH, projection: (3 + 1 / 16) * INCH },
    },
    LAT: {
      figures: { grip: (4 + 1 / 2) * INCH, projection: (3 + 1 / 8) * INCH },
    },
    LON: {
      figures: { grip: (4 + 15 / 16) * INCH, projection: (3 + 1 / 8) * INCH },
    },
    OME: {
      figures: { grip: (5 + 1 / 16) * INCH, projection: (3 + 5 / 16) * INCH },
    },
    RHO: {
      figures: { grip: (4 + 9 / 16) * INCH, projection: (2 + 15 / 16) * INCH },
    },
    SPA: {
      figures: { grip: (4 + 15 / 16) * INCH, projection: (3 + 1 / 2) * INCH },
    },
    TLR: {
      figures: { grip: (4 + 15 / 16) * INCH, projection: 3 * INCH },
    },
  },
};
