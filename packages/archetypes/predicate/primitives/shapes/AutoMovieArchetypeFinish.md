# src/primitives/shapes/AutoMovieArchetypeFinish.ts#AutoMovieArchetypeFinish.turned

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`turned` delegates once to `src/internal/primitives/finish/declareFinishTurned.ts#declareFinishTurned`. The helper imports only the public Finish namespace type and maps the authored meridian points, arcs, optional rise/flare, axis and derived perpendicular unit into one Interface `finish` body without evaluating values. Geometry's finish/drawing forms evaluate the meridian shares and produce the surface, while the compiler reports invalid finish inputs.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeFinish.ts#AutoMovieArchetypeFinish.ring

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ring` calls only `src/internal/primitives/finish/declareFinishRing.ts#declareFinishRing`. It constructs the closed section profile and Interface turned body in shares, using `AutoMovieArchetypeMeasure` symbolic sum/difference/product nodes for bore/wall mapping and closing the section by repeating its first point. No numeric evaluation, bore fitting or ring tessellation occurs in the helper; Geometry evaluates the finished surface.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeFinish.ts#AutoMovieArchetypeFinish.eased

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`eased` delegates once to `src/internal/primitives/finish/declareFinishEased.ts#declareFinishEased`, mapping edge, optional corner and axis into an Interface `block` finish with symbolic `Measure.product` doubling of whole-side shares. It rounds no corners and checks no sizes; Geometry owns edge rounding and bounds.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeFinish.ts#AutoMovieArchetypeFinish.edged

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`edged` calls only `src/internal/primitives/finish/declareFinishEdged.ts#declareFinishEdged`, translating authored station shares and inset/corner shares into Interface `drawn` rectangle sections and start scales with symbolic `Measure` difference/product nodes. It does not compute insets, fit stations or validate ordering; Geometry evaluates and builds the shape.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeFinish.ts#AutoMovieArchetypeFinish.cut

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`cut` delegates once to `src/internal/primitives/finish/declareFinishCut.ts#declareFinishCut`, mapping stations and optional round into the Interface `edge` finish with symbolic `Measure.product` shares and omitting the optional round only when absent. It performs no edge working or boundary validation; Geometry owns the cut surface and findings.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeFinish.ts#AutoMovieArchetypeFinish.plate

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`plate` calls only `src/internal/primitives/finish/declareFinishPlate.ts#declareFinishPlate`. It maps authored outline and hole definitions to Interface polygon or supplied section values, attaches the first section and station scale values without evaluating points, and forwards stations unchanged. Geometry owns outline triangulation, thin plate construction and vendored errors; no local geometry or repair occurs here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeFinish.ts#AutoMovieArchetypeFinish.ribbed

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ribbed` delegates once to `src/internal/primitives/finish/declareFinishRibbed.ts#declareFinishRibbed`. It maps the authored rib count, pitch and stations into Interface `ribs` sections with symbolic `Measure` interpolation of body/rib heights, chooses the stated axis or Y default and marks the bore open about Y. It evaluates no profile, rib direction or tessellation; Geometry owns ribs, bore handling and geometry.

- satisfied: true
