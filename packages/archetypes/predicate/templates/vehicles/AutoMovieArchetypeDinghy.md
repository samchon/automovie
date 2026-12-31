# src/templates/vehicles/AutoMovieArchetypeDinghy.ts#AutoMovieArchetypeDinghy.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Restored in pure two-layer code (`src/internal/templates/dinghy/declareDinghyPart.ts` and `src/templates/vehicles/AutoMovieArchetypeDinghy.ts`) with: RS Feva Mk2 `BANDS`, `BUILD`, `COLORS`, `REFERENCE`, `UNITS` and `EXTENSION`, two-half lofted hull shells with `chainplate` ports, keel slabs, transom/stem caps, daggerboard case, extruded cockpit floor with case hole, mast, forestay, sheet post/block, rudder pintles, `boom` hinge carrying lower/upper mainsail lofts and `clew`, sliding `daggerboard` with `boardHead`, `rudder`/`extensionSwing`/`extensionLift` with `tiller` grip, `sheetSwing`/`sheetLift` with free `mainSheet` tail, optional forestay-hanked `jib` with `jibClew`, `leftShroud`/`rightShroud`/`mainSheetReturn` lines, `mirrorSides` opposed rig symmetry, `sailLuff`/`sheetReach`/`stayLean` laws via `uses.drawn`, conditional `jibClewAhead`/`jibClewHeight`/`jibSwing` limits and bindings when `jib === "fitted"`, and `totalKg`. Note: `uses.drawn` is retained because `IAutoMoviePartAssembly` has no assembly-level `bindings` field. No `models/` or `internal/part-templates/` imports, no legacy wrappers, and no type assertions.

Unresolved path: `src/internal/templates/dinghy/declareDinghyPart.ts:159` computes a hull coordinate with host `Math.min`; owner: Archetypes templates; repair: replace with symbolic declarations or public primitives and re-review.

- satisfied: false
