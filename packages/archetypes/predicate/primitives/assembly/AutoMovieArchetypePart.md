# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.leaf

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`leaf` delegates once to `src/internal/primitives/part/declarePartLeaf.ts#declarePartLeaf`, which spreads the authored declaration and adds only `type: "leaf"`. Element shape, material, weight, ports, sites, drawing, yields, form, layers, flight and part laws pass unchanged as interface values, including symbolic expressions and invalid numbers. The public file imports only `@automovie/interface` and its own `src/internal/primitives/part/` helpers; no template or other builder helper is read. `packages/geometry/src/internal/part-model/assemblePartModel.ts` binds the leaf draw, builds its solid and mass, resolves projections and reports findings.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.frame

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`frame` delegates once to `src/internal/primitives/part/declarePartFrame.ts#declarePartFrame`, returning `{ type: "frame", ports }` and adding `sites` only when the caller states them. Port frames and site declarations pass by reference without validation or repair; the public file imports only `@automovie/interface` and its own helper directory. `packages/geometry/src/internal/part-model/assemblePartModel.ts` reads the empty frame as a rigid link without geometry or mass and resolves its ports and sites.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.supplied

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`supplied` delegates once to `src/internal/primitives/part/declarePartSupplied.ts#declarePartSupplied`, which adds only `type: "import"` to the authored source, ports, sites, controls and boundaries. It performs no link lookup, asset decoding or frame calculation; the public file imports only `@automovie/interface` and its own helper. `packages/geometry/src/internal/part-model/assemblePartModel.ts` resolves imported links, joints and features against the supplied model and reports missing names.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.use

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`use` delegates once to `src/internal/primitives/part/declarePartUse.ts#declarePartUse`, which returns `{ ...options, part }` or `{ part }`. All occurrence fields, including `when`, `enabled`, `detail`, `coats`, `seed`, `values`, `choices`, `draw`, `bindings`, `copies`, `course`, `mirror`, `share`, `scale`, `slot`, `ground`, `attach` and law fields, pass unchanged with no merging, defaulting or repair. `packages/compiler/src/internal/session/part-model/bindPartTree.ts` applies the effective occurrence draw and structure, `packages/geometry/src/internal/part-model/assemblePartModel.ts` binds and places descendants, and `packages/compiler/src/internal/session/part-model/registerPartModelQueries.ts#registerPartModelQueries` applies look overlays.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.repeat

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`repeat` delegates once to `src/internal/primitives/part/declarePartRepeat.ts#declarePartRepeat`, returning `{ ...use, copies }`. It replaces `copies` with the authored list, leaves every other use field and any existing `course` untouched, and preserves empty or invalid copy lists for the compiler to report. No count is derived or rounded. `packages/compiler/src/internal/session/part-model/bindPartTree.ts` and `packages/geometry/src/internal/part-model/assemblePartModel.ts` expand keyed copies and report duplicate keys and copy/course conflicts.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.course

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`course` delegates once to `src/internal/primitives/part/declarePartCourse.ts#declarePartCourse`, returning `{ ...use, course }`. Symbolic course binding, count, least bound, spacing, fill, pattern, keys, ordinals, chain, scatter and travels pass unchanged; existing `copies` are preserved so any conflict stays visible to the compiler. No count, placement, frame or clearance is computed here. `packages/geometry/src/internal/part-model/expandPartCourse.ts` expands courses and `packages/compiler/src/internal/session/part-model/bindPartTree.ts` reports invalid counts and copy conflicts.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.ref

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ref` delegates once to `src/internal/primitives/part/declarePartRef.ts#declarePartRef`, returning `{ use, name }` and adding `key` only when stated. It resolves no use, port, site, boundary or copy and validates no key. `packages/compiler/src/internal/session/part-model/bindPartTree.ts` resolves local references during binding and `packages/geometry/src/internal/part-model/assemblePartModel.ts` resolves them against bound children, reporting unknown names and keys.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.fixed

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`fixed` delegates once to `src/internal/primitives/part/declarePartFixed.ts#declarePartFixed`, returning `{ ...options, type: "fixed", from, to }`. Port references and optional choice gating pass unchanged with no relative transform, alignment or compatibility calculation. `packages/geometry/src/internal/part-model/assemblePartModel.ts` binds fixed joins and aligns the two port frames through `packages/geometry/src/internal/part-model/partFrameToTransform.ts`.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.hinge

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`hinge` delegates once to `src/internal/primitives/part/declarePartHinge.ts#declarePartHinge`, returning `{ ...options, type: "hinge", from, to, range }`. Port references, `"endless"` or closed expression ranges, and optional `home`, `drive`, `stops` and `when` pass unchanged without evaluating limits or angles. `packages/geometry/src/internal/part-model/assemblePartModel.ts` binds the axis joint and validates limits, home and stops through `parseAxisJoin`; `@automovie/kinematics` and `@automovie/compiler` evaluate motion.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.slide

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`slide` delegates once to `src/internal/primitives/part/declarePartSlide.ts#declarePartSlide`, returning `{ ...options, type: "slide", from, to, range }`. Finite closed limits, port references and optional `home`, `drive`, `stops` and `when` pass unchanged with no local distance, stop or placement calculation. `packages/geometry/src/internal/part-model/assemblePartModel.ts` and `parseAxisJoin` resolve slide travel along port `+Y` and report invalid ranges or stops.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.ball

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ball` delegates once to `src/internal/primitives/part/declarePartBall.ts#declarePartBall`, returning `{ ...input, type: "ball", from, to }`. Axis, side, freedom bounds, optional border, twist samples, drive mode and gating pass unchanged with no vector normalization, swing/twist conversion, range check or contact solve. `packages/geometry/src/internal/part-model/parseBallJoin.ts#parseBallJoin` validates and binds the declared ball join, and `packages/geometry/src/internal/part-model/assemblePartModel.ts` applies it to the port graph.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.assemble

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`assemble` delegates once to `src/internal/primitives/part/declarePartAssemble.ts#declarePartAssemble`, which adds only `type: "assembly"`. Base, uses, groups, forward groups, child drawings, joins, exports, seams, cages, webs, covers, lines, lights, bands, mass, balance, flight, guides, bends, rig, outputs, fragments, variants, draw and law fields pass unchanged with no lineage, solve or optimization performed locally. `packages/geometry/src/internal/part-model/assemblePartModel.ts` builds the link graph and `packages/compiler/src/internal/session/part-model/bindPartTree.ts` binds active branches and scoped draws.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.seam

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`seam` delegates once to `src/internal/primitives/part/declarePartSeam.ts#declarePartSeam`, returning `{ a, b, policy }` with optional choice gating spread first. Boundary references and continuity, distance and angle policy pass unchanged with no boundary matching, resampling or visual geometry computation. `packages/geometry/src/internal/part-model/assemblePartModel.ts` resolves boundary references and its appearance path realizes compatible high-detail seams.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.model

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`model` delegates once to `src/internal/primitives/part/declarePartModel.ts#declarePartModel`, returning `{ type: "part-model", id, root }` and adding `location` only when stated. The root occurrence and source location pass unchanged with no ID generation, registration or validation in the builder. `packages/compiler/src/internal/session/part-model/bindPartTree.ts` and `packages/compiler/src/internal/session/part-model/registerPartModelQueries.ts` register and bind the declaration in the session model ID space.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.slot

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`slot` delegates once to `src/internal/primitives/part/declarePartSlot.ts#declarePartSlot`, returning a shallow copy of the authored slot or an empty object when absent. Demand capabilities, size bounds and caller name maps pass unchanged with no capability matching, resizing or defaulting. `packages/compiler/src/internal/session/part-model/bindPartTree.ts` validates slot demands and name maps when binding uses, and `packages/geometry/src/internal/part-model/assemblePartModel.ts` places fillings without resizing them.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.coat

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`coat` delegates once to `src/internal/primitives/part/declarePartCoat.ts#declarePartCoat`, turning a colour string into `{ color }` and shallow-copying a partial coat without altering its fields. It performs no colour conversion, blending, validation or geometry edit. `packages/compiler/src/internal/session/part-model/registerPartModelQueries.ts` collects occurrence coats and `packages/compiler/src/internal/session/part-model/applyPartLookMap.ts#applyPartLookMap` overlays only the look while preserving structure and mass.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.attach

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`attach` delegates once to `src/internal/primitives/part/declarePartAttach.ts#declarePartAttach`, returning a shallow copy of the interface `IAutoMoviePartMount`. Carrier reference, target kind and ID, bindable frame, optional clearance parts, direction and gap pass unchanged with no frame alignment, ray, clearance or fallback computation. `packages/geometry/src/internal/part-laws/mountPart.ts#mountPart` resolves the carrier target, composes the frame and settles the requested clearance, reporting misses while retaining the stated frame.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.ground

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ground` delegates once to `src/internal/primitives/part/declarePartGround.ts#declarePartGround`, returning a shallow copy of the authored ground with an empty default object. Stands selection and bindable origin anchor pass unchanged with no support height, centre or translation measurement or application. `packages/geometry/src/internal/part-laws/groundPart.ts#groundPart` projects selected supports and moves the assembled frame, and `packages/geometry/src/internal/part-laws/bindPartLaws.ts` binds its anchor in the occurrence scope.

- satisfied: true
