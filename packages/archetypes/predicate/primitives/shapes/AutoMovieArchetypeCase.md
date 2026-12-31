# src/primitives/shapes/AutoMovieArchetypeCase.ts#AutoMovieArchetypeCase.open

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`open` delegates once to `src/internal/primitives/case/declareCaseOpen.ts#declareCaseOpen`. The public file imports interface types, its own case helpers, the public outline type and `IAutoMovieArchetypeSolid`; the helper imports only interface types, public `AutoMovieArchetypeMeasure`, public `AutoMovieArchetypePart` and the public case namespace type. It structures an open box as a floor `loft` leaf and a wall `loft` or u-shaped `loft` leaf joined by `fixed`, with face, floor, rest, inside and mouth declarations. All offsets, floor/wall bands, openings and rectangle site sizes are built from symbolic `Measure.product`, `sum` and `difference` expression nodes over authored width, height, depth, wall, floor and face choice; no numeric evaluation, containment solve, overlap repair or fallback occurs. Geometry owns loft cell construction, volume, interior extents and site patches; the compiler owns binding and findings. Written cases `src/primitives/shapes/case.test.ts#case open volumes, missing wall and overlapping boards control`, `#case open front keeps volume, moves mass behind and faces mouth to +Z`, `#case open exposes all face ports, floor and free inside sizes`, `#case open composes a lid on the rim without entering the wall`, `#case open mounted by top hangs below a ceiling carrier` and `#case open shared mass divides totalKg while weighed matter ignores it` cover ordinary, oriented, composed and shared-mass behavior; they remain unexecuted here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeCase.ts#AutoMovieArchetypeCase.around

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`around` delegates once to `src/internal/primitives/case/declareCaseAround.ts#declareCaseAround`. It returns one `extrusion` leaf with the authored outline, wall thickness and height, and back, front and selectable base facing ports using symbolic `Measure.product` half-depth expressions. Outline sampling, wall shell construction, volume and bounds belong to Geometry; the builder evaluates nothing, rounds nothing and applies no tolerance. Written case `src/primitives/shapes/case.test.ts#case around runs inward along Z and closes with a plate end` checks ordinary volume, ports and composition with a plate and has not been run here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeCase.ts#AutoMovieArchetypeCase.flared

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`flared` delegates once to `src/internal/primitives/case/declareCaseFlared.ts#declareCaseFlared`. It emits one closed hollow square/cut-corner `loft` leaf with outer and inner point sections built from symbolic `Measure.product`, `sum` and `difference` expressions, the authored wall inset on each side, and an integrated `floorThickness` expression equal to the authored first-to-second station height difference. The helper adds only `base`, `bottom`, `rim` and `floor` ports framed from authored stations, `rest`, `inside` and `mouth` rectangle sites, and the `rising` station-name list; it constructs no cells, computes no volume, repairs no order or overlap, and invokes no template. Geometry owns ordered loft cells, floor plug and wall solid, site patches, bounds and mass; the compiler owns binding, ridge/order findings and nearest results. Written cases `src/primitives/shapes/case.test.ts#case flared volumes with cut corners, sites and shifted middle`, `#case flared and oval bind symbolic sizes and follow rotated and mirrored parents`, `#case flared composes a hopper on a block stand with a plate hatch` and `#case flared reports station order at the leaf rising path and keeps a 1 kg sibling` cover ordinary, symbolic, transformed, composed and faulty inputs and have not been executed here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeCase.ts#AutoMovieArchetypeCase.oval

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`oval` delegates once to `src/internal/primitives/case/declareCaseOval.ts#declareCaseOval`. It emits one closed hollow `loft` leaf from outer and inner round loft sections; each section radius is a symbolic `Measure.product` half extent or subtraction of wall thickness, each station's authored `middle` is forwarded unchanged, and `floorThickness` is the symbolic difference of the first two authored station heights. Ports `base`, `bottom`, `rim` and `floor` follow station heights and middles, and `rising` carries authored station heights for compiler order checks. No geometry, sampling, volume, order check or repair happens here; Geometry and the compiler evaluate the declaration and report findings. Written cases `src/primitives/shapes/case.test.ts#case oval volume lies in its round interval and keeps the thin leaf mass low`, `#case oval passes off-axis middles to sections, ports and rising checks`, `#case flared and oval bind symbolic sizes and follow rotated and mirrored parents` and `#case oval reports station order at the leaf rising path and keeps a 1 kg sibling` are written and unexecuted here.

- satisfied: true
