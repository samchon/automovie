# src/models/garment/AutoMovieArchetypeShirt.ts#AutoMovieArchetypeShirt.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The cut declares four measured arcs per level, sleeve and collar seams, optional pocket overlays and button stations.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The compiler resolves wearer sections, side widths and the sleeve cap against the armhole.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The shirt suite measures the sewn chest, intermediate widths and collar fold. It checks button solids, open armholes and the finding for an invalid hem band.

- satisfied: true

# src/models/garment/AutoMovieArchetypeShirt.ts#AutoMovieArchetypeShirt.block

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The four ports follow the lower stitch loops. Both fronts end at centre when a lower panel replaces the hem.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The ports identify whole runs for length constraints and oriented spans for sewing. The compiler measures and joins them.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The asymmetric quarter panels pass the area and sewn particle checks. The gauze patch fits each stand on its own. The layered cases failed in CI on both the 0.17 m and 0.18 m stands. Capture the failing assertions and verify separate fastenings on both vests, coverage of all three regions and every surface gap with all layers together.

- satisfied: false
