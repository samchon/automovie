/** Roughness of the surfaces of household things. Estimates by eye, not measured data. */
export const SURFACE_ROUGHNESS = {
  glass: 0.05,
  glazedCeramic: 0.15,
  polishedSteel: 0.2,
  lacquer: 0.25,
  brushedSteel: 0.3,
  mouldedPlastic: 0.4,
  wornGrip: 0.5,
  cookedFood: 0.5,
  printedCard: 0.6,
  smoothWood: 0.65,
  tautNylon: 0.7,
  bristles: 0.7,
  bareCard: 0.85,
  sawnWood: 0.85,
  strikingSurface: 0.9,
  wovenCloth: 0.95,
} as const satisfies Readonly<Record<string, number>>;
