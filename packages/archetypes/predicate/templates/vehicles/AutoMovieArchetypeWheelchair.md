# src/templates/vehicles/AutoMovieArchetypeWheelchair.ts#AutoMovieArchetypeWheelchair.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWheelchair.part` delegates once to `src/internal/templates/transport/part-templates/land/declareWheelchairPart.ts#declareWheelchairPart`. The public file and its helpers under `src/internal/templates/transport/` import only `@automovie/interface`, public primitives, public templates, and transport-local helpers with no cycles and no imports from another builder's private directory.

`declareWheelchairPart` loads wheelchair defaults and ranges from `WHEELCHAIR_REFERENCE`, `WHEELCHAIR_RECIPE_MODELS`, `WHEELCHAIR_RECIPE_RANGES`, `WHEELCHAIR_RECIPE_UNITS`, `WHEELCHAIR_COLORS`, and `WHEELCHAIR_RIMS`, builds directly onto `AutoMovieArchetypePart`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `MATERIAL_FINISH`, `defaultPartDrawing`, `placedPort`, `repeatedRow`, `statedCounts` and an assembly-level drawn use, and forwards symbolic clearance constraints (`constraintsOf`), wheel-lock release formulas (`wheelLockRelease`), frame rails, seat, backrest, footrests, trailing casters (`trailingCastor`), spoked rear wheels (`spokeCount`, `rollingWheel`), optional push rims, optional wheel locks (`braking`), side pairs (`sidePairs`), grip/seat/pad/round sites, and optional `drawings` unchanged. Note: `uses.drawn` is retained through the assembly drawn use because `IAutoMoviePartAssembly` has no assembly-level `bindings` field. Zero legacy wrappers and zero type assertions.

- satisfied: true
