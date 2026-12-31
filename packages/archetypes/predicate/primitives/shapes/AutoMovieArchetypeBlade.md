# src/primitives/shapes/AutoMovieArchetypeBlade.ts#AutoMovieArchetypeBlade.single

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`single` delegates once to `src/internal/primitives/blade/declareBladeSingle.ts#declareBladeSingle`. The public file imports only `@automovie/interface`, its own helper directory and `IAutoMovieArchetypeSolid`; the helper imports the public `AutoMovieArchetypeMeasure`, public `AutoMovieArchetypeContact` and its own `declareBladeRisingStations`, with no template, models or other builder's private import.

The helper maps authored stations, edge thickness, ridge, spine thickness and optional fuller into one `loft` shape in the leaf's frame, a `base` port at the first station and `edge`/`tip` sites built through `Contact.of`. Every station coordinate, face interpolation, fuller width, depth runout, ridge-slot selection and profile blend is written as a `Measure` AST node (`sum`, `difference`, `product`, `ratio`, `least`, `greatest`, `gt`); no authored expression is evaluated, compared numerically, clamped, rounded or repaired here. Fixed row topology preserves the original profile: a ridge before the rear or after the front shoulder occupies its own slot, a strictly interior ridge moves the valley to the ridge, and a ridge exactly on a shoulder stays at that shoulder with the valley at the authored centre and no duplicate vertex. `packages/geometry` owns symbolic evaluation of the expressions and loft geometry, volume, inertia, closure and site projection; the compiler owns binding and findings at authored paths.

`src/primitives/shapes/blade.test.ts#blade single volume with edge thickness and ridge`, `#blade fuller recesses both faces symbolically without changing its ports`, `#blade fuller runout fades to the original profile at the last station`, `#blade fuller retains an off-centre ridge and a ridge on the shoulder`, `#blade fuller compiles in mirrored and rotated occurrences`, and `#blade single reports its source station out of order and keeps a valid double sibling` are written cases covering ordinary, symbolic, fading, retained-ridge, mirrored/rotated and faulty inputs. They have not been executed here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeBlade.ts#AutoMovieArchetypeBlade.double

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`double` delegates once to `src/internal/primitives/blade/declareBladeDouble.ts#declareBladeDouble`. The helper imports only the interface, public `AutoMovieArchetypeMeasure`, public `AutoMovieArchetypeContact` and its own `declareBladeRisingStations`; the public wrapper imports only the interface, its own helpers and `IAutoMovieArchetypeSolid`.

The helper composes the same symbolic `loft` contract for a double-edged blade: stations map to fixed-order outer rows, default and authored ridges are retained, the optional fuller uses symbolic `Measure` arithmetic for its centre, shoulders, ridge slots and valley, and runout fades depth to zero while returning the original profile at zero depth. A ridge strictly inside the recess moves the valley; equality at a shoulder keeps the shoulder and the authored centre without a duplicate vertex. Ports and `edge`/`falseEdge`/`tip` sites are declarations only. All expression binding, shape construction, hull closure, mass and inertia belong to `@automovie/geometry`, and compiler findings are reported at the authored station paths.

`src/primitives/shapes/blade.test.ts#blade single and double volumes and centres across ridge`, `#blade fuller retains an off-centre ridge and a ridge on the shoulder`, `#blade fuller compiles in mirrored and rotated occurrences`, and `#blade double reports its source station out of order and keeps a valid single sibling` are written cases for valid, symbolic ridge/fuller, mirrored/rotated and faulty inputs; they have not been run here.

- satisfied: true
