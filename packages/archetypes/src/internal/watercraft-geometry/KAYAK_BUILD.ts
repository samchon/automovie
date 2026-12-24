import type { AutoMovieArchetypeKayak } from "../../models/vehicles/water/AutoMovieArchetypeKayak";

/** The making of a kayak. All of it is authored: none was measured. */
export const KAYAK_BUILD: AutoMovieArchetypeKayak.IBuild = {
  stern: { half: 0.008, high: 0.06 },
  aft: { along: 0.7, half: 0.31, keel: 0.68 },
  cockpit: { aft: 0.46, fore: 0.44, straight: 0.78 },
  fore: { along: 0.7, half: 0.26, keel: 0.59 },
  bow: { half: 0.008, high: 0.05 },
  section: { rim: 0.94, flat: 0.56, chine: 0.46, inner: 0.93 },
  back: { wide: 0.84, thick: 0.064, sunk: 0.02, behind: 0.45, recline: 9 },
  brace: { thick: 0.024, rail: 0.02, spare: 0.05 },
  paint: { hull: "#e67e28", fittings: "#353b40" },
};
