import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

export const BOAT_MODELS = {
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
} as const;
