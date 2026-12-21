# src/models/nature/AutoMovieArchetypeFireRing.ts#AutoMovieArchetypeFireRing.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeFireRing.create` forwards to `createFireRingArchetype`, returning an `IAutoMovieModelDeclaration` directly with `FIRE_RING_BANDS`, tube plate geometry, `rim` and `fire` sites and steel mass; the model compiler computes all draws, geometry, mass properties and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helpers `createFireRingArchetype` and `declareFireRing` emit plain declaration nodes and arithmetic expressions over named dimensions only, with no local draw, derive or compile calls.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The factory `AutoMovieArchetypeFireRing.create` declares the campground steel fire ring with `rim` on the top edge and `fire` at the ring centre; `archetypeFamilies.test.ts` checks its default, bands and refusals, `outdoorCases.ts` checks rim height and fire centre, and `structureModels.test.ts` checks diameter, height, wall thickness, rim position, fire centre and mass across seeds.

# src/models/nature/AutoMovieArchetypeFlower.ts#AutoMovieArchetypeFlower.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createFlower` declares the flower family's dimensions as model data, copies the selected bands and compiles through the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeFlower.create` path through `createFlower` contains no local geometry or solver; it reaches only genuine model-compiler services.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeFlower.create` builds the oxeye daisy with its hinged stem and bloom; `natureModels.test.ts` checks the unseeded band middles and the stem's -90 to 90 degree travel with refusal beyond, `outdoorCases.ts`'s "flower-stem-bends" checks a 30 degree turn leaning the bloom toward +Z, `plantCases.ts` checks the `flower-daisy-stem-stands`, `flower-daisy-stem-leans` and `flower-daisy-ground` cases, and `archetypeFamilies.test.ts` checks default, bands and refusals.

# src/models/nature/AutoMovieArchetypeGrass.ts#AutoMovieArchetypeGrass.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createGrass` declares the grass family's dimensions and parts and delegates drawing, own-dimension derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeGrass.create` path through `createGrass` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeGrass.create` builds the little bluestem clump with five `culm0`-`culm4` hinges; `natureModels.test.ts` checks the unseeded band middles and each hinge's -90 to 90 degree travel and refusal beyond, `plantCases.ts` checks the `grass-bluestem-*` stand and lean cases for all five culms, and `archetypeFamilies.test.ts` checks default, bands and refusals.

# src/models/nature/AutoMovieArchetypeRock.ts#AutoMovieArchetypeRock.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createRockArchetype` declares the rock family's dimensions, parts, sites, materials and mass properties and uses the model compiler for drawing, derivation, seeded shape data and compilation.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeRock.create` path through `createRockArchetype` reaches only genuine model-compiler services; its seeded shape parameters are declaration data, with no moved calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The factory `AutoMovieArchetypeRock.create` declares diameter and specific gravity for each cobble and boulder. In `natureModels.test.ts`, both the ball and irregular shapes retain their span, floor contact, mass and sites when friction against concrete is unavailable. Both contact orders report an unsupported request. [Badika et al., section 2.2.1 and Figure 6](https://www.mdpi.com/2076-3417/12/11/5643) fit peak and residual shear envelopes to prepared concrete–granite interfaces. These slopes do not establish static and kinetic coefficients for loose stones.

# src/models/nature/AutoMovieArchetypeShrub.ts#AutoMovieArchetypeShrub.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createShrub` declares the shrub family's dimensions and parts and delegates drawing, own-dimension derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeShrub.create` path through `createShrub` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeShrub.create` builds the boxwood crown with `stem0`-`stem2` hinges; `natureModels.test.ts` checks the unseeded band middles and each hinge's -90 to 90 degree travel and refusal beyond, `shrub.test.ts` checks the drawn, maximum-height and maximum-width inputs stand, `plantCases.ts` checks the `shrub-*` stand and lean cases for each stem, and `archetypeFamilies.test.ts` checks default, bands and refusals.

# src/models/nature/AutoMovieArchetypeTent.ts#AutoMovieArchetypeTent.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeTent.create` forwards to `createTentArchetype`, returning an `IAutoMovieModelDeclaration` directly with `TENT_BANDS`, wall, roof-plate and vestibule geometry, outer and inner door apertures and mass; the model compiler computes all draws, geometry, mass properties and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helpers `createTentArchetype` and `declareTent` emit plain declaration nodes and arithmetic expressions over named dimensions only, with no local draw, derive or compile calls.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The factory `AutoMovieArchetypeTent.create` declares UNHCR's relief family tent with vestibule doors and inner doors; `structureModels.test.ts` checks frame span, wall height, vestibule length, ridge height, mass and door apertures across 50 seeds, `outdoorCases.ts` checks outer doors at the vestibule ends, `plantCases.ts` checks grounding and ridge height, and `archetypeFamilies.test.ts` checks default, bands and refusals.

# src/models/nature/AutoMovieArchetypeTree.ts#AutoMovieArchetypeTree.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The helper `createTreeArchetype` declares the tree family's dimensions, parts, connections, joints, fragments, sites, materials and mass properties and delegates drawing, derivation and compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeTree.create` path through `createTreeArchetype` reaches only genuine model-compiler services and keeps no hidden calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeTree.create` builds a white oak or Douglas-fir with its breast-height trunk contact, optional lower branches and rupture loads; `treeCases.ts` checks grounded trees, the trunk face at breast height facing +Z and refusal of a fractional branch count, `natureModels.test.ts` checks species bands, allometric mass and balance, branch rupture loads and omission of unasked branches (currently reporting the white-oak balance mismatch), `archetypeFamilies.test.ts` checks default, bands and refusals, and `AutoMovieArchetypeEnvironmentTerrain.test.ts` checks planted trees' placement, species, variation, clearing and lean.
