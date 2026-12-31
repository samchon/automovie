import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCart } from "../support/AutoMovieArchetypeCart";
import type { ICartFigures } from "./ICartFigures";

/** Rows by the names their articles go by. */
type Named<T> = Readonly<Record<string, T>>;

/**
 * The read carriers by kind, each whole, with the options picked on their own
 * axes and the range of horses a cart is made for.
 *
 * - A trolley's castors: Wanzl's EL series rolls on "castor wheels with 100 or
 *   125 mm diameters", not tied to a model, so the castor is its own axis.
 * - A horse's two-wheeled cart: the multi-use cart for 14.2 to 16.3 hh horses, 43
 *   in wheels set 57 in apart hub to hub, its shafts 89.5 or 93.5 in, the
 *   shafts its own axis (https://www.gypsyhorses.com/sales/cart.htm); and the
 *   Dennett gig at York Castle Museum, wheels 4 ft 5 in, its horse not stated
 *   (https://www.thecarriagefoundation.org.uk/item/dennett-gig). A cart made
 *   for a stated range of horses draws its horse's withers height inside that
 *   range where it meets the horse's own band (`ranges`), and with the withers
 *   height fixed only the carts made for it are picked.
 * - A rickshaw: the Edo-Tokyo Museum's 89210382 (102 x 213 x 197 cm, wheels 108
 *   cm; https://www.edohakuarchives.jp/detail-103045.html) and 90360001 (183 x
 *   107 x 198 cm; https://museumcollection.tokyo/en/works/6541188), and the
 *   Powerhouse's 245268 (1350 x 900 x 2150 mm;
 *   https://collection.powerhouse.com.au/object/245268), the longest unlabelled
 *   size taken as the length and the width as the side-to-side one.
 * - A chariot: Carter's six from the tomb of Tutankhamun, Griffith Institute TAA
 *   i.3.8.17
 *   (https://tutankhamun.griffith.ox.ac.uk/scientific-notes/taa-i38-chariots/taa-i3817):
 *   the body's greatest width and height, the floor's depth, the pole and the
 *   wheels. The notes' rows leave cells blank and the transcription collapses
 *   them, so where a row has a gap the column of each later figure is inferred
 *   from its position: the pole of 121, 161 and 332, and 333's wheel, are
 *   inferred. A figure a row lacks is drawn from Crouwel's stated ranges over
 *   the six (`BANDS`).
 * - A carriage: the Brewster brougham of 1893 (H 78.5 in, W 68, L 145.5,
 *   wheelbase 91.5, wheels 36.5 and 48.25 in) and the Miner, Stevens brougham
 *   of 1840-1860 (H 79, W 69, L 153, wheelbase 105, wheels 42 and 50 in) at The
 *   Henry Ford
 *   (https://www.thehenryford.org/collections/explore/artifact/33937,
 *   https://www.thehenryford.org/collections/explore/artifact/7881), and the
 *   Peters bow-fronted double brougham of 1880 at York Castle Museum (H 6 ft 2
 *   in, L 11 ft 7 in, W 5 ft 5 in, wheels 3 ft and 3 ft 8 in;
 *   https://thecarriagefoundation.org.uk/item/bow-fronted-double-brougham); the
 *   smaller wheel is taken as the front.
 */
export const CART_MODELS = {
  figures: {
    cart: {
      multiUse: {
        wheelDiameter: 43 * AutoMovieArchetypeUnits.INCH,
        track: 57 * AutoMovieArchetypeUnits.INCH,
      },
      dennettGig: { wheelDiameter: 53 * AutoMovieArchetypeUnits.INCH },
    },
    rickshaw: {
      edo89210382: {
        length: 213 * AutoMovieArchetypeUnits.CENTIMETRE,
        width: 102 * AutoMovieArchetypeUnits.CENTIMETRE,
        wheelDiameter: 108 * AutoMovieArchetypeUnits.CENTIMETRE,
      },
      edo90360001: {
        length: 198 * AutoMovieArchetypeUnits.CENTIMETRE,
        width: 107 * AutoMovieArchetypeUnits.CENTIMETRE,
      },
      powerhouse245268: { length: 2.15, width: 0.9 },
    },
    chariot: {
      carter120: {
        floorWidth: 105 * AutoMovieArchetypeUnits.CENTIMETRE,
        railHeight: 78 * AutoMovieArchetypeUnits.CENTIMETRE,
        floorDepth: 46 * AutoMovieArchetypeUnits.CENTIMETRE,
        wheelDiameter: 93 * AutoMovieArchetypeUnits.CENTIMETRE,
      },
      carter121: {
        floorWidth: 100 * AutoMovieArchetypeUnits.CENTIMETRE,
        poleLength: 243 * AutoMovieArchetypeUnits.CENTIMETRE,
        wheelDiameter: 94 * AutoMovieArchetypeUnits.CENTIMETRE,
      },
      carter122: {
        floorWidth: 102 * AutoMovieArchetypeUnits.CENTIMETRE,
        railHeight: 75 * AutoMovieArchetypeUnits.CENTIMETRE,
        floorDepth: 44 * AutoMovieArchetypeUnits.CENTIMETRE,
        poleLength: 256 * AutoMovieArchetypeUnits.CENTIMETRE,
        wheelDiameter: 92 * AutoMovieArchetypeUnits.CENTIMETRE,
      },
      carter161: {
        floorWidth: 107 * AutoMovieArchetypeUnits.CENTIMETRE,
        railHeight: 71 * AutoMovieArchetypeUnits.CENTIMETRE,
        floorDepth: 50 * AutoMovieArchetypeUnits.CENTIMETRE,
        poleLength: 250 * AutoMovieArchetypeUnits.CENTIMETRE,
        wheelDiameter: 97 * AutoMovieArchetypeUnits.CENTIMETRE,
      },
      carter332: {
        poleLength: 260 * AutoMovieArchetypeUnits.CENTIMETRE,
        wheelDiameter: 84 * AutoMovieArchetypeUnits.CENTIMETRE,
      },
      carter333: {
        floorWidth: 96 * AutoMovieArchetypeUnits.CENTIMETRE,
        floorDepth: 38.5 * AutoMovieArchetypeUnits.CENTIMETRE,
        wheelDiameter: 80 * AutoMovieArchetypeUnits.CENTIMETRE,
      },
    },
    carriage: {
      brewster: {
        height: 78.5 * AutoMovieArchetypeUnits.INCH,
        width: 68 * AutoMovieArchetypeUnits.INCH,
        length: 145.5 * AutoMovieArchetypeUnits.INCH,
        wheelbase: 91.5 * AutoMovieArchetypeUnits.INCH,
        frontWheelDiameter: 36.5 * AutoMovieArchetypeUnits.INCH,
        wheelDiameter: 48.25 * AutoMovieArchetypeUnits.INCH,
      },
      minerStevens: {
        height: 79 * AutoMovieArchetypeUnits.INCH,
        width: 69 * AutoMovieArchetypeUnits.INCH,
        length: 153 * AutoMovieArchetypeUnits.INCH,
        wheelbase: 105 * AutoMovieArchetypeUnits.INCH,
        frontWheelDiameter: 42 * AutoMovieArchetypeUnits.INCH,
        wheelDiameter: 50 * AutoMovieArchetypeUnits.INCH,
      },
      peters: {
        height: 74 * AutoMovieArchetypeUnits.INCH,
        width: 65 * AutoMovieArchetypeUnits.INCH,
        length: 139 * AutoMovieArchetypeUnits.INCH,
        frontWheelDiameter: 36 * AutoMovieArchetypeUnits.INCH,
        wheelDiameter: 44 * AutoMovieArchetypeUnits.INCH,
      },
    },
  },
  castors: {
    trolley: {
      mm100: { wheelDiameter: 0.1 },
      mm125: { wheelDiameter: 0.125 },
    },
  },
  shafts: {
    multiUse: {
      in89: { shaftLength: 89.5 * AutoMovieArchetypeUnits.INCH },
      in93: { shaftLength: 93.5 * AutoMovieArchetypeUnits.INCH },
    },
  },
  ranges: {
    multiUse: {
      withersHeight: AutoMovieArchetypeDraw.band("m", 
        58 * AutoMovieArchetypeUnits.INCH,
        67 * AutoMovieArchetypeUnits.INCH,
        {
          type: "web",
          title: "Gypsy Horses, multi-use cart",
          address: "https://www.gypsyhorses.com/sales/cart.htm",
          reads: "horses of 14.2 to 16.3 hh, 58 to 67 in at four inches to the hand",
        },
      ),
    },
  },
} satisfies {
  readonly figures: Readonly<Partial<Record<AutoMovieArchetypeCart.Kind, Named<ICartFigures>>>>;
  readonly castors: Readonly<Partial<Record<AutoMovieArchetypeCart.Kind, Named<ICartFigures>>>>;
  readonly shafts: Named<Named<ICartFigures>>;
  readonly ranges: Named<Readonly<Partial<Record<AutoMovieArchetypeCart.Dimension, IAutoMovieModelBand>>>>;
};
