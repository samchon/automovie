# src/templates/props/AutoMovieArchetypeCookingPot.ts#AutoMovieArchetypeCookingPot.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`src/internal/templates/cookingpot/declareCookingPotPart.ts#declareCookingPotPart` takes `SIZES`, `BUILDS`, `COLORS` and the public `lid` factory from `part`. It selects the saucepan by default. The chosen diameter and height fall back to the size row. `AutoMovieArchetypeTurned.vessel` receives the two radius stations, the supplied wall or `POT_WALL.wall`, and the fixed floor. The vessel base joins the rig floor, exposed as `base`. The body supplies `rest`, `inside`, `mouth` and `edge`.

The saucepan fixes one hollow `AutoMovieArchetypeBar.straight` at the inner radius and exports `grip`. The stockpot uses one signed path for the two `AutoMovieArchetypeBar.bent` handles and exports `leftGrip` and `rightGrip`. Both branches use the authored length and diameter or their own defaults. `AutoMovieArchetypeMeasure` relates the grip level to height and the selected build (or authored `grip` override), the centreline to the vessel and the span to the handle dimensions.

`matterOf` applies the merged body and handle colours and the selected matter, steel by default. An explicit `kg` or `mass` takes precedence. With no geometry or matter overrides (and not `sizes: "specimen"`) the size row supplies the total. Both totals select shared matter. Otherwise weighed matter leaves the mass to Geometry. `AutoMovieArchetypeDraw.draw` attaches `diameter`/`height`/`mass` units, numeric `fixed` bindings, and required positive limits (`"The specimen has a <dim>."`) when `sizes: "specimen"` is supplied.

An absent or false lid omits the mount, use, slide, control and grip. True calls `lid` with the diameter, wall, matter and lid and knob colours. A supplied use passes through and a supplied part gets one use. `AutoMovieArchetypePart.slide` connects the mount at height less lip to the lid base with travel from zero to the supplied lift or build lift. The pot exports `controls.lid` and `lidGrip`. The seat stays on the lid.

The public primitives and lid callback produce declarations without a reverse call, local draw, fit verdict, store or solved placement. `packages/geometry/src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.assemblePart` resolves the assembly, measures, mass, mounts and sites. The slide declares limits for pose evaluation and supplies no motion or clearance result. There are no garment layers or drape inputs.

- satisfied: true

# src/templates/props/AutoMovieArchetypeCookingPot.ts#AutoMovieArchetypeCookingPot.lid

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`lid` passes the caller's measures, matter, colours and mass with `BUILDS.saucepan.lid` and `COLORS.saucepan` to `src/internal/templates/cookingpot/declarePotLidPart.ts#declarePotLidPart`. Lip height defaults to the build lip, wall to `POT_WALL.wall` and plate thickness to `LID_PLATE`. The half diameter sets the plate radius. Subtracting wall and build slack gives the lip's outer radius. Both stations share the bore expression that subtracts plate thickness from it.

`AutoMovieArchetypeMeasure.product` retains the half factor, neck ratio and knob diameter as separate operands for the stem. The knob uses half its diameter. `AutoMovieArchetypeTurned.solid` declares each of the four profiles once. `matterOf` assigns the selected matter or steel to the lip and plate and plastic to the stem and knob, taking each pair's colour from the override or palette. With `kg`, the assembly carries that total and the solids share it. Otherwise each uses weighed matter.

`AutoMovieArchetypePart.fixed` joins the four bases to the rig at the floor, lip height, plate top and stem top. The assembly exposes the floor as `base`, the plate's downward round `seat` and the knob's mid-height span as `lidGrip`. Only the enclosing `declareCookingPotPart` adds a slide. The standalone lid has no optional slot, control, coupling, garment or motion.

The helper calls only public primitives. `src/internal/primitives/turned/declareTurnedSolid.ts#declareTurnedSolid` maps each profile to tube stations. `packages/geometry/src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.assemblePart` evaluates the symbolic dimensions, placement, mass and sites. The helper performs no draw, fit or clearance check, correction, caching or numerical solve.

- satisfied: true
