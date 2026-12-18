# src/animals/equine/AutoMovieArchetypeEquine.ts#AutoMovieArchetypeEquine.equid

## @evidence ../../../../src/animals/equine/AutoMovieArchetypeEquine.ts#AutoMovieArchetypeEquine.equid

The shared equid producer wraps the supplied profile as the sole breed option and returns an equine `AutoMovieArchetype.IConstruction`. In `src/internal/equine-equipment/createEquidArchetype.ts#createEquidArchetype`, local `optionsOf` lists the seat and rein figures. `AutoMovieCoreModelCompiler.draw` selects the tack and profile and admits the fixed and seeded dimensions. The profile's optional tempo band reaches the model in those dimensions. This path sets no gait clock.

In the same file, `declareEquid` takes the selected profile. `src/internal/equine-equipment/lengthenEquid.ts#lengthenEquid` substitutes supplied bone fractions. Core's `derive` evaluates missing girth, the fallback mass law in `src/internal/equine-body-placement/massEquineArchetype.ts#massEquineArchetype` and total mass with tack.

`src/internal/equine-equipment/declareEquineTack.ts#declareEquineTack` selects saddle, pillion, trick, harness, bareback, side saddle, surcingle or pack forms, including the lead and mane where worn. For a riding saddle, `src/internal/equine-equipment/declareEquineSaddleTree.ts#declareEquineSaddleTree` groups back anchors and downward casts into convex point lists. The bar and stock widths are fixed. Core derives the seat-dependent stations and resolves the panel contacts on the trunk. The pack dimensions come from compiler laws in `src/internal/equine-equipment/saddleEquinePack.ts#saddleEquinePack`. `src/internal/equine-equipment/declareEquineSites.ts#declareEquineSites` supplies attachment declarations. Local `carriedBy` groups the declared part ids by bone.

`src/internal/quadruped-anatomy/declareQuadrupedBody.ts#declareQuadrupedBody` combines the head, limb, skin, joint and entity declarations. Its scale, ratio and sum laws run through Core's `derive`. `src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` submits the complete model declaration for construction, placement and physical evaluation by the model compiler.
