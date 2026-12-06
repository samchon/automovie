import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IBoatModels } from "./IBoatModels";

/**
 * The read boats by kind, each whole, and the options a canoe is built in and
 * the oars a rowboat is rowed with.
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
 * Canoes, at their makers' pages, the gunwale width taken as the beam and the
 * bow's depth as the ends' height: the Nova Craft Prospector 16 (16 ft, 36 in,
 * centre 15 in, ends 23 in; https://novacraft.com/?p=3460), the Old Town
 * Discovery 169 (16 ft 9 in, 37 in, 15 in, bow 23 in;
 * https://kayaksandpaddles.co.uk/canoes/old-town-discovery-169, a retailer,
 * secondary), the Wenonah Spirit II (17 ft, gunwale 35 in, centre 14 in, bow 22
 * in; https://wenonah.com/products/spirit-ii) and Minnesota II (18 ft 6 in,
 * gunwale 33.5 in, centre 13.5 in, bow 20.5 in;
 * https://wenonah.com/products/minnesota-ii). Each canoe's mass is its layup's
 * (`LAYUPS`), picked with it.
 *
 * Oars, Fyne Boat Kits' standard oars by length, each blade's size
 * (https://fyneboatkits.co.uk/accessories/oars/oars-standard): a rowboat rows
 * with the oar whose length is nearest the one Shaw and Tenney's rule gives its
 * span (`BoatOars`), so its blade is that oar's.
 */
export const BOAT_MODELS: Readonly<IBoatModels> = {
  hulls: {
    rowboat: {
      thamesSkiff: {
        length: 168 * AutoMovieArchetypeUnits.INCH,
        beam: 50 * AutoMovieArchetypeUnits.INCH,
        depth: 18 * AutoMovieArchetypeUnits.INCH,
        draft: 5 * AutoMovieArchetypeUnits.INCH,
        mass: 85 * AutoMovieArchetypeUnits.POUND,
      },
      whitehallSkiff: {
        length: 186 * AutoMovieArchetypeUnits.INCH,
        beam: 53.5 * AutoMovieArchetypeUnits.INCH,
        depth: 18.5 * AutoMovieArchetypeUnits.INCH,
        draft: 7 * AutoMovieArchetypeUnits.INCH,
        mass: 95 * AutoMovieArchetypeUnits.POUND,
      },
      whitehall17: {
        length: 203 * AutoMovieArchetypeUnits.INCH,
        beam: 54 * AutoMovieArchetypeUnits.INCH,
        depth: 22 * AutoMovieArchetypeUnits.INCH,
        mass: 350 * AutoMovieArchetypeUnits.POUND,
      },
    },
    canoe: {
      prospector16: {
        length: 192 * AutoMovieArchetypeUnits.INCH,
        beam: 36 * AutoMovieArchetypeUnits.INCH,
        depth: 15 * AutoMovieArchetypeUnits.INCH,
        endHeight: 23 * AutoMovieArchetypeUnits.INCH,
      },
      discovery169: {
        length: 201 * AutoMovieArchetypeUnits.INCH,
        beam: 37 * AutoMovieArchetypeUnits.INCH,
        depth: 15 * AutoMovieArchetypeUnits.INCH,
        endHeight: 23 * AutoMovieArchetypeUnits.INCH,
      },
      spiritII: {
        length: 204 * AutoMovieArchetypeUnits.INCH,
        beam: 35 * AutoMovieArchetypeUnits.INCH,
        depth: 14 * AutoMovieArchetypeUnits.INCH,
        endHeight: 22 * AutoMovieArchetypeUnits.INCH,
      },
      minnesotaII: {
        length: 222 * AutoMovieArchetypeUnits.INCH,
        beam: 33.5 * AutoMovieArchetypeUnits.INCH,
        depth: 13.5 * AutoMovieArchetypeUnits.INCH,
        endHeight: 20.5 * AutoMovieArchetypeUnits.INCH,
      },
    },
    launch: {},
  },
  layups: {
    prospector16: {
      fiberglass: { mass: 64 * AutoMovieArchetypeUnits.POUND },
      tuffStuff: { mass: 54 * AutoMovieArchetypeUnits.POUND },
      tuffStuffExpedition: { mass: 60 * AutoMovieArchetypeUnits.POUND },
      aramidLite: { mass: 44 * AutoMovieArchetypeUnits.POUND },
      blueSteel: { mass: 47 * AutoMovieArchetypeUnits.POUND },
    },
    discovery169: { polyethylene: { mass: 91 * AutoMovieArchetypeUnits.POUND } },
    spiritII: {
      flexCore: { mass: 58 * AutoMovieArchetypeUnits.POUND },
      aramidUltraLight: { mass: 42 * AutoMovieArchetypeUnits.POUND },
      superLite: { mass: 36.5 * AutoMovieArchetypeUnits.POUND },
      intekPolyester: { mass: 44 * AutoMovieArchetypeUnits.POUND },
      intekCarbon: { mass: 44 * AutoMovieArchetypeUnits.POUND },
    },
    minnesotaII: {
      flexCore: { mass: 58 * AutoMovieArchetypeUnits.POUND },
      aramidUltraLight: { mass: 42 * AutoMovieArchetypeUnits.POUND },
      superLite: { mass: 36.5 * AutoMovieArchetypeUnits.POUND },
      intek: { mass: 44 * AutoMovieArchetypeUnits.POUND },
      intekCarbon: { mass: 42 * AutoMovieArchetypeUnits.POUND },
    },
  },
  oars: [
    {
      length: 6 * AutoMovieArchetypeUnits.FOOT,
      bladeLength: 0.54,
      bladeWidth: 0.112,
    },
    {
      length: 6.5 * AutoMovieArchetypeUnits.FOOT,
      bladeLength: 0.54,
      bladeWidth: 0.112,
    },
    {
      length: 7 * AutoMovieArchetypeUnits.FOOT,
      bladeLength: 0.58,
      bladeWidth: 0.112,
    },
    {
      length: 7.5 * AutoMovieArchetypeUnits.FOOT,
      bladeLength: 0.58,
      bladeWidth: 0.112,
    },
    {
      length: 8 * AutoMovieArchetypeUnits.FOOT,
      bladeLength: 0.6,
      bladeWidth: 0.115,
    },
    {
      length: 8.5 * AutoMovieArchetypeUnits.FOOT,
      bladeLength: 0.6,
      bladeWidth: 0.115,
    },
    {
      length: 9 * AutoMovieArchetypeUnits.FOOT,
      bladeLength: 0.6,
      bladeWidth: 0.115,
    },
    {
      length: 10 * AutoMovieArchetypeUnits.FOOT,
      bladeLength: 0.7,
      bladeWidth: 0.12,
    },
  ],
};
