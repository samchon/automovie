import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { IBoatModels } from "./IBoatModels";

/**
 * The read boats by kind, each whole, and the options a canoe is built in.
 *
 * Rowboats, at their designers' pages: the Selway-Fisher 14 ft Thames skiff (14
 * ft, beam 4 ft 2 in, mid depth 1 ft 6 in, draft 5 in, about 85 lb;
 * https://selway-fisher.com/Rowskiffs.htm), the Duckworks 15 ft 6 in Whitehall
 * skiff (beam 4 ft 5.5 in, mid depth 1 ft 6.5 in, draft 7 in, 95 lb;
 * https://duckworks.com/15-6-whitehall-skiff) and the Glen-L 17 ft Whitehall
 * (16 ft 11 in, beam 4 ft 6 in, depth amidships 1 ft 10 in, about 350 lb;
 * https://www.glen-l.com/17-Whitehall-traditional-rowing-craft/products/190/).
 * The Glen-L page gives no draft: no law gives a hull's draft from these
 * figures, so its draft is the other two rowboats' 5 to 7 in, borrowed
 * (`AutoMovieArchetypeBoat.BANDS`), provisional.
 *
 * Each rowboat's blades are those of Fyne Boat Kits' standard oar nearest the
 * length Shaw and Tenney's rule gives its beam, the 8 ft oar for the Thames
 * skiff and the 8 ft 6 in oar for the other two, both with a 600 by 115 mm
 * blade (https://fyneboatkits.co.uk/accessories/oars/oars-standard).
 *
 * Canoes, at their makers' pages, the gunwale width taken as the beam and the
 * bow's depth as the ends' height: the Nova Craft Prospector 16 (16 ft, 36 in,
 * centre 15 in, ends 23 in; https://novacraft.com/?p=3460), the Old Town
 * Discovery 169 (16 ft 9 in, 37 in, 15 in, bow 23 in;
 * https://kayaksandpaddles.co.uk/canoes/old-town-discovery-169, a retailer,
 * secondary), the Wenonah Spirit II (17 ft, gunwale 35 in, centre 14 in, bow 22
 * in; https://wenonah.com/products/spirit-ii) and Minnesota II (18 ft 6 in,
 * gunwale 33.5 in, centre 13.5 in, bow 20.5 in;
 * https://wenonah.com/products/minnesota-ii).
 */
export const BOAT_MODELS: Readonly<IBoatModels> = {
  rowboat: {
    thamesSkiff: {
      length: 168 * AutoMovieArchetypeUnits.INCH,
      beam: 50 * AutoMovieArchetypeUnits.INCH,
      depth: 18 * AutoMovieArchetypeUnits.INCH,
      draft: 5 * AutoMovieArchetypeUnits.INCH,
      bladeLength: 0.6,
      bladeWidth: 0.115,
      mass: 85 * AutoMovieArchetypeUnits.POUND,
    },
    whitehallSkiff: {
      length: 186 * AutoMovieArchetypeUnits.INCH,
      beam: 53.5 * AutoMovieArchetypeUnits.INCH,
      depth: 18.5 * AutoMovieArchetypeUnits.INCH,
      draft: 7 * AutoMovieArchetypeUnits.INCH,
      bladeLength: 0.6,
      bladeWidth: 0.115,
      mass: 95 * AutoMovieArchetypeUnits.POUND,
    },
    whitehall17: {
      length: 203 * AutoMovieArchetypeUnits.INCH,
      beam: 54 * AutoMovieArchetypeUnits.INCH,
      depth: 22 * AutoMovieArchetypeUnits.INCH,
      bladeLength: 0.6,
      bladeWidth: 0.115,
      mass: 350 * AutoMovieArchetypeUnits.POUND,
    },
  },
  canoe: {
    prospector16: {
      length: 192 * AutoMovieArchetypeUnits.INCH,
      beam: 36 * AutoMovieArchetypeUnits.INCH,
      depth: 15 * AutoMovieArchetypeUnits.INCH,
      endHeight: 23 * AutoMovieArchetypeUnits.INCH,
      layups: {
        fiberglass: 64 * AutoMovieArchetypeUnits.POUND,
        tuffStuff: 54 * AutoMovieArchetypeUnits.POUND,
        tuffStuffExpedition: 60 * AutoMovieArchetypeUnits.POUND,
        aramidLite: 44 * AutoMovieArchetypeUnits.POUND,
        blueSteel: 47 * AutoMovieArchetypeUnits.POUND,
      },
    },
    discovery169: {
      length: 201 * AutoMovieArchetypeUnits.INCH,
      beam: 37 * AutoMovieArchetypeUnits.INCH,
      depth: 15 * AutoMovieArchetypeUnits.INCH,
      endHeight: 23 * AutoMovieArchetypeUnits.INCH,
      layups: { polyethylene: 91 * AutoMovieArchetypeUnits.POUND },
    },
    spiritII: {
      length: 204 * AutoMovieArchetypeUnits.INCH,
      beam: 35 * AutoMovieArchetypeUnits.INCH,
      depth: 14 * AutoMovieArchetypeUnits.INCH,
      endHeight: 22 * AutoMovieArchetypeUnits.INCH,
      layups: {
        flexCore: 58 * AutoMovieArchetypeUnits.POUND,
        aramidUltraLight: 42 * AutoMovieArchetypeUnits.POUND,
        superLite: 36.5 * AutoMovieArchetypeUnits.POUND,
        intekPolyester: 44 * AutoMovieArchetypeUnits.POUND,
        intekCarbon: 44 * AutoMovieArchetypeUnits.POUND,
      },
    },
    minnesotaII: {
      length: 222 * AutoMovieArchetypeUnits.INCH,
      beam: 33.5 * AutoMovieArchetypeUnits.INCH,
      depth: 13.5 * AutoMovieArchetypeUnits.INCH,
      endHeight: 20.5 * AutoMovieArchetypeUnits.INCH,
      layups: {
        flexCore: 58 * AutoMovieArchetypeUnits.POUND,
        aramidUltraLight: 42 * AutoMovieArchetypeUnits.POUND,
        superLite: 36.5 * AutoMovieArchetypeUnits.POUND,
        intek: 44 * AutoMovieArchetypeUnits.POUND,
        intekCarbon: 42 * AutoMovieArchetypeUnits.POUND,
      },
    },
  },
};
