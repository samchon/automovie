/** Public providers added after the migration. Keep predecessor identities separate. */
export const COMMON_BUILDERS = {
  "primitives/physics/AutoMovieArchetypeContactSurface.ts": ["of"],
  "primitives/garment/AutoMovieArchetypeGarmentChart.ts": ["panel"],
  "primitives/garment/AutoMovieArchetypeGarmentBand.ts": ["strip"],
  "primitives/garment/AutoMovieArchetypeGarmentDart.ts": ["dart"],
  "primitives/garment/AutoMovieArchetypeGarmentStrap.ts": ["strap"],
  "primitives/garment/AutoMovieArchetypeSeamJoin.ts": ["join"],
  "primitives/garment/AutoMovieArchetypeGarmentFastening.ts": ["hardware", "lacing"],
  "templates/architecture/AutoMovieArchetypePanelLeaf.ts": ["part"],
  "templates/garments/AutoMovieArchetypeUnderwearBlock.ts": ["block"],
  "templates/garments/AutoMovieArchetypeTrousersBlock.ts": ["block"],
  "templates/garments/AutoMovieArchetypeSkirtBlock.ts": ["block"],
  "templates/sport/equipment/AutoMovieArchetypeJumpCrossbar.ts": ["part"],
  "templates/vehicles/AutoMovieArchetypeRunningWheel.ts": ["tyre", "hub", "spokedRing"],
  "templates/vehicles/AutoMovieArchetypeWheelAssembly.ts": ["compose"],
  "templates/props/AutoMovieArchetypePotLid.ts": ["part"],
  "templates/props/AutoMovieArchetypeTabletopCard.ts": ["part"],
} as const;
