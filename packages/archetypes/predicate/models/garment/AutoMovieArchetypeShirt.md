# src/models/garment/AutoMovieArchetypeShirt.ts#AutoMovieArchetypeShirt.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The cut declares four measured arcs per level, sleeve and collar seams, optional pocket overlays and button stations.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The compiler resolves wearer sections, side widths and the sleeve cap against the armhole.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The shirt suite measures the sewn chest, intermediate widths and collar fold. It checks button solids, open armholes and the finding for an invalid hem band.

A direct caller is `src/models/garment/AutoMovieArchetypeShirt.test.ts#cuts a shirt from a body's measures`.

The sleeveless case for `declareShirt` passed locally at `018df2b6652` with working changes for a sewn front and a button opening. The facing and button pairs also stayed independent on both overlapping fronts. Archetypes still needs the complete shirt suite on the revised engine.

- satisfied: false

# src/models/garment/AutoMovieArchetypeShirt.ts#AutoMovieArchetypeShirt.block

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The four ports follow the lower stitch loops. Both fronts end at centre when a lower panel replaces the hem.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The ports identify whole runs for length constraints and oriented spans for sewing. The compiler measures and joins them.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/garment/AutoMovieArchetypeShirt.test.ts#fits and sews four asymmetric tabs to the scoped waist in chart order` calls `block` with unequal chest and waist arcs. Its tab areas and joined particles check the scoped quarter ports. The gauze patch fits each stand alone. Earlier layered checks failed on both 0.17 m and 0.18 m stands.

On `211fd058ed8` with working changes, `fits the $id vest alone on the $width stand` passed for both vests on the 0.17 m stand and the open outer vest on the 0.18 m stand. With the first button shut on the 0.18 m stand, the inner vest covered all 0.04864 m² with zero unresolved area and a positive skin gap of 2.25 mm. Physics reported four self-intersections at second zero in `thinMeshes`.

The isolated rerun on the same revision traced all four crossing pairs to the left and right placket triangles at `shell.placket.0`. `AutoMovieGeometryMeshCrossingQuery.prepareSelf` found them in the physical coordinates and none in the rounded drawing. In Physics, `listGarmentTies` sends the fastened pair through the same point holds as stitches in `requestGarment`. The hold joins the points during settling, but the finished plackets still have distinct particles. Physics must preserve separation at the fastener. Archetypes must recheck each vest and all six contact pairs and three coverage areas of the layered case.

- satisfied: false
