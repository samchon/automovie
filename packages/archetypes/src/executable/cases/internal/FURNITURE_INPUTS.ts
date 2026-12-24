/** Synthetic display specimens. Dimensions in metres, mass in kg per place or unit. */
export const FURNITURE_INPUTS = {
  seat: {
    dining: { mass: 5 },
    office: { mass: 15, seatWidth: 0.48 },
    armchair: { mass: 20, seatWidth: 0.48 },
    stool: { mass: 3, seatHeight: 0.45, seatWidth: 0.32 },
    barStool: { mass: 6, seatHeight: 0.78, seatWidth: 0.32, footrestDrop: 0.45 },
    bench: { places: 2, mass: 9 },
    backlessBench: { places: 2, mass: 9 },
    sofa: { places: 2, mass: 20, seatDepth: 0.55, backHeight: 0.4, armHeight: 0.25 },
  },
  bed: {
    single: { mass: 40, thickness: 0.2 },
    double: { mass: 60, thickness: 0.2 },
    mattress: { mass: 20, thickness: 0.2 },
    hospital: { mass: 200, thickness: 0.15 },
    gurney: { mass: 100 },
    crib: { mass: 25 },
    bunk: { mass: 55, thickness: 0.15 },
  },
  storage: {
    wardrobe: { mass: 70, height: 2 },
    chest: { mass: 35, height: 0.9 },
    filingCabinet: { mass: 50, width: 0.381, depth: 0.635, height: 1.3208, travel: 0.5969 },
    locker: { mass: 35 },
    bookcase: { mass: 34 },
  },
} as const;
