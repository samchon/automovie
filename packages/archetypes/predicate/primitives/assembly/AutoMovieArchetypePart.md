# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.leaf

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`leaf` delegates once to `src/internal/primitives/part/declarePartLeaf.ts#declarePartLeaf`, which spreads the authored declaration and adds only `type: "leaf"`. The element shape, material, weight, ports, sites, drawing, yields, form, layers, flight and part laws pass unchanged as interface values, including symbolic expressions and faulty numbers. The public file imports only `@automovie/interface` and its own `src/internal/primitives/part/` helpers; no template or other builder helper is read.

`packages/geometry/src/internal/part-model/assemblePartModel.ts` binds the leaf draw, builds its solid and mass, resolves projections and reports findings; the builder performs no shape evaluation, mass derivation, projection or repair. `src/primitives/assembly/part.test.ts#part constructors keep ordinary declarations, slots, coats, mounts and grounds unchanged` and `src/primitives/assembly/part.test.ts#part declarations compile symbolic sizes, rotated joints, mirrored uses and repeated courses` check the declared payload and a symbolic compiled block; `src/primitives/assembly/part.test.ts#part operations pass faulty authored values unchanged for compiler findings` checks a negative width reaches the compiler unchanged. These cases and independent review are outstanding here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.frame

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`frame` delegates once to `src/internal/primitives/part/declarePartFrame.ts#declarePartFrame`, returning `{ type: "frame", ports }` and adding `sites` only when the caller states them. Port frames and site declarations are passed by reference without validation or repair; the public file imports only `@automovie/interface` and its own helper directory.

`packages/geometry/src/internal/part-model/assemblePartModel.ts` reads the empty frame as a rigid link without geometry or mass and resolves its ports and sites. `src/primitives/assembly/part.test.ts#part constructors keep ordinary declarations, slots, coats, mounts and grounds unchanged` checks the ports-only and ports-with-sites shapes. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.supplied

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`supplied` delegates once to `src/internal/primitives/part/declarePartSupplied.ts#declarePartSupplied`, which adds only `type: "import"` to the authored supplied source, ports, sites, controls and boundaries. It performs no link lookup, asset decoding or frame calculation; the public file imports only the interface and its own helper.

`packages/geometry/src/internal/part-model/assemblePartModel.ts` resolves imported links, joints and features against the supplied model and reports missing names. `src/primitives/assembly/part.test.ts#part constructors keep ordinary declarations, slots, coats, mounts and grounds unchanged` checks the source and import discriminant are preserved; `src/primitives/assembly/part.test.ts#part declarations compile symbolic sizes, rotated joints, mirrored uses and repeated courses` covers the assembly path that uses declared parts. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.use

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`use` delegates once to `src/internal/primitives/part/declarePartUse.ts#declarePartUse`, which returns `{ ...options, part }` or `{ part }`. All occurrence fields, including `when`, `enabled`, `detail`, `coats`, `seed`, `values`, `choices`, `draw`, `bindings`, `copies`, `course`, `mirror`, `share`, `scale`, `slot`, `ground`, `attach`, and the law fields, pass unchanged; no option is merged, defaulted or repaired. The public file imports only the interface and its own helper.

`packages/compiler/src/internal/session/part-model/bindPartTree.ts` applies the effective occurrence draw and structure, `packages/geometry/src/internal/part-model/assemblePartModel.ts` binds and places descendants, Look overlays are applied in `packages/compiler/src/internal/session/part-model/registerPartModelQueries.ts#registerPartModelQueries`. `src/primitives/assembly/part.test.ts#part constructors keep ordinary declarations, slots, coats, mounts and grounds unchanged` checks the spread fields, and `src/primitives/assembly/part.test.ts#part declarations compile symbolic sizes, rotated joints, mirrored uses and repeated courses` checks draw, mirror and repeated occurrence inputs through the compiler. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.repeat

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`repeat` delegates once to `src/internal/primitives/part/declarePartRepeat.ts#declarePartRepeat`, returning `{ ...use, copies }`. It replaces the copies with the authored list, leaves every other use field and any existing course untouched, and preserves invalid or empty copy lists for the compiler to judge. No count is derived or rounded.

`packages/compiler/src/internal/session/part-model/bindPartTree.ts` and `packages/geometry/src/internal/part-model/assemblePartModel.ts` expand keyed copies and report duplicate keys and copy/course conflicts. `src/primitives/assembly/part.test.ts#part declarations compile symbolic sizes, rotated joints, mirrored uses and repeated courses` checks keyed copies with rotated and translated frames, and `src/primitives/assembly/part.test.ts#part operations pass faulty authored values unchanged for compiler findings` checks that a repeated use retaining both copies and course reaches the compiler as an authored conflict. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.course

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`course` delegates once to `src/internal/primitives/part/declarePartCourse.ts#declarePartCourse`, returning `{ ...use, course }`. The symbolic course binding, count, least bound, spacing, fill, pattern, keys, ordinals, chain, scatter and travels pass unchanged; existing copies are not removed, so a conflicting declaration remains visible to the compiler. No count, placement, frame or clearance is computed.

`packages/geometry/src/internal/part-model/expandPartCourse.ts` expands valid courses and `packages/compiler/src/internal/session/part-model/bindPartTree.ts` reports invalid counts and copy conflicts. `src/primitives/assembly/part.test.ts#part declarations compile symbolic sizes, rotated joints, mirrored uses and repeated courses` checks a two-copy line course, while `src/primitives/assembly/part.test.ts#part operations pass faulty authored values unchanged for compiler findings` checks fractional counts and copy/course conflicts are preserved. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.ref

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ref` delegates once to `src/internal/primitives/part/declarePartRef.ts#declarePartRef`, returning `{ use, name }` and adding `key` only when stated. It resolves no use, port, site, boundary or copy and validates no key; the reference reaches the compiler as authored.

`packages/compiler/src/internal/session/part-model/bindPartTree.ts` resolves local references during binding and `packages/geometry/src/internal/part-model/assemblePartModel.ts` resolves them against bound children, reporting unknown names and keys. `src/primitives/assembly/part.test.ts#part constructors keep ordinary declarations, slots, coats, mounts and grounds unchanged` checks a keyed and unkeyed reference in join and seam declarations, and `src/primitives/assembly/part.test.ts#part declarations compile symbolic sizes, rotated joints, mirrored uses and repeated courses` uses copy-key references to public ports. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.fixed

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`fixed` delegates once to `src/internal/primitives/part/declarePartFixed.ts#declarePartFixed`, returning `{ ...options, type: "fixed", from, to }`. The two port references and optional choice gating pass unchanged; the builder computes no relative transform, alignment or compatibility verdict.

`packages/geometry/src/internal/part-model/assemblePartModel.ts` binds fixed joins and aligns the two port frames, while `packages/geometry/src/internal/part-model/partFrameToTransform.ts` builds port transforms from authored frames. `src/primitives/assembly/part.test.ts#part constructors keep ordinary declarations, slots, coats, mounts and grounds unchanged` checks the fixed declaration with gating, and `src/primitives/assembly/part.test.ts#part declarations compile symbolic sizes, rotated joints, mirrored uses and repeated courses` checks a compiled fixed assembly. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.hinge

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`hinge` delegates once to `src/internal/primitives/part/declarePartHinge.ts#declarePartHinge`, returning `{ ...options, type: "hinge", from, to, range }`. The port references, `"endless"` or closed expression range, optional `home`, `drive`, `stops` and `when` are preserved without evaluating limits or computing angles. The public file imports only the interface and its own helper.

`packages/geometry/src/internal/part-model/assemblePartModel.ts` binds the axis joint and its `parseAxisJoin` helper validates its limits, home and stops; the kinematics and compiler owners evaluate motion. `src/primitives/assembly/part.test.ts#part constructors keep ordinary declarations, slots, coats, mounts and grounds unchanged` checks the fields, and `src/primitives/assembly/part.test.ts#part declarations compile symbolic sizes, rotated joints, mirrored uses and repeated courses` observes a compiled 90-degree pose about the port `+Y` axis. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.slide

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`slide` delegates once to `src/internal/primitives/part/declarePartSlide.ts#declarePartSlide`, returning `{ ...options, type: "slide", from, to, range }`. Finite closed limits, port references and optional `home`, `drive`, `stops` and `when` pass unchanged; no distance, stop or placement is solved here.

`packages/geometry/src/internal/part-model/assemblePartModel.ts` and its `parseAxisJoin` helper resolve slide travel along the port `+Y` axis and report invalid ranges or stops. `src/primitives/assembly/part.test.ts#part constructors keep ordinary declarations, slots, coats, mounts and grounds unchanged` checks the declaration, and `src/primitives/assembly/part.test.ts#part declarations compile symbolic sizes, rotated joints, mirrored uses and repeated courses` checks a compiled slide at 0.3 metres. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.ball

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ball` delegates once to `src/internal/primitives/part/declarePartBall.ts#declarePartBall`, returning `{ ...input, type: "ball", from, to }`. Axis, side, three freedom bounds, optional border, twist samples, drive mode and gating pass unchanged; no vector normalization, swing/twist conversion, range check or contact solve happens in the builder.

`packages/geometry/src/internal/part-model/parseBallJoin.ts#parseBallJoin` validates and binds the declared ball join, and `packages/geometry/src/internal/part-model/assemblePartModel.ts` applies it to the port graph. `src/primitives/assembly/part.test.ts#part constructors keep ordinary declarations, slots, coats, mounts and grounds unchanged` checks the declaration fields, and `src/primitives/assembly/part.test.ts#part declarations compile symbolic sizes, rotated joints, mirrored uses and repeated courses` compiles a ball joint and observes its exported control at rest. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.assemble

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`assemble` delegates once to `src/internal/primitives/part/declarePartAssemble.ts#declarePartAssemble`, which adds only `type: "assembly"`. Base, uses, groups, forward groups, child drawings, joins, exports, seams, cages, webs, covers, lines, lights, bands, mass, balance, flight, guides, bends, rig, outputs, fragments, variants, draw and law fields pass unchanged; no lineage, solve or optimization is performed locally.

`packages/geometry/src/internal/part-model/assemblePartModel.ts` builds the link graph, and `packages/compiler/src/internal/session/part-model/bindPartTree.ts` binds active branches and scoped draws. `src/primitives/assembly/part.test.ts#part constructors keep ordinary declarations, slots, coats, mounts and grounds unchanged` checks the discriminator, and `src/primitives/assembly/part.test.ts#part declarations compile symbolic sizes, rotated joints, mirrored uses and repeated courses` checks assemblies with symbolic draws, fixed, hinge, slide, ball, mirrored and repeated children. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.seam

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`seam` delegates once to `src/internal/primitives/part/declarePartSeam.ts#declarePartSeam`, returning `{ a, b, policy }` with optional choice gating spread first. Boundary references and continuity, distance and angle policy pass unchanged; no boundary matching, resampling or visual geometry is computed here.

`packages/geometry/src/internal/part-model/assemblePartModel.ts` resolves boundary references and its appearance path realizes requested seams only for compatible high-detail boundaries. `src/primitives/assembly/part.test.ts#part constructors keep ordinary declarations, slots, coats, mounts and grounds unchanged` checks the seam declaration and its gated policy. The compiler seam realization itself has no new case in this suite and remains unverified here. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.model

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`model` delegates once to `src/internal/primitives/part/declarePartModel.ts#declarePartModel`, returning `{ type: "part-model", id, root }` and adding `location` only when stated. The root occurrence and authored source location pass unchanged; no id generation, registration or validation is performed by the builder.

`packages/compiler/src/internal/session/part-model/bindPartTree.ts` and `registerPartModelQueries.ts` register and bind the declaration under the session's model id space. `src/primitives/assembly/part.test.ts#part constructors keep ordinary declarations, slots, coats, mounts and grounds unchanged` checks both location-bearing and plain model declarations. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.slot

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`slot` delegates once to `src/internal/primitives/part/declarePartSlot.ts#declarePartSlot`, returning a shallow copy of the authored slot, or an empty object when none is given. Demand capabilities, size bounds and caller name maps pass unchanged; no capability is matched, resized or defaulted.

`packages/compiler/src/internal/session/part-model/bindPartTree.ts` validates slot demands and name maps when binding uses, and the geometry assembly path places fillings without resizing them under `packages/geometry/src/internal/part-model/assemblePartModel.ts`. `src/primitives/assembly/part.test.ts#part constructors keep ordinary declarations, slots, coats, mounts and grounds unchanged` checks the slot demand, names and empty default. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.coat

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`coat` delegates once to `src/internal/primitives/part/declarePartCoat.ts#declarePartCoat`, which turns a colour string into `{ color }` and copies a partial coat without changing its fields. It performs no colour conversion, blending, validation or geometry edit; the interface coat fields pass unchanged.

`packages/compiler/src/internal/session/part-model/registerPartModelQueries.ts` collects occurrence coats and `packages/compiler/src/internal/session/part-model/applyPartLookMap.ts#applyPartLookMap` overlays only the look while preserving structure and mass. `src/primitives/assembly/part.test.ts#part constructors keep ordinary declarations, slots, coats, mounts and grounds unchanged` checks the swatch and partial appearance results, including an empty string passed unchanged. Execution and independent review remain open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.attach

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`attach` delegates once to `src/internal/primitives/part/declarePartAttach.ts#declarePartAttach`, returning a shallow copy of the interface `IAutoMoviePartMount`. Carrier reference, target kind and id, bindable frame, optional bindable clearance parts, direction and gap pass unchanged; no frame alignment, ray, clearance or fallback is computed here.

`packages/geometry/src/internal/part-laws/mountPart.ts#mountPart` resolves the carrier target, composes the frame and settles the requested clearance, reporting a miss while keeping the stated frame. `src/primitives/assembly/part.test.ts#part constructors keep ordinary declarations, slots, coats, mounts and grounds unchanged` checks both a stated mount and a negative gap preserved for compiler findings. The mounted runtime has no new compiled case in this suite, so that proof remains open.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.ground

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ground` delegates once to `src/internal/primitives/part/declarePartGround.ts#declarePartGround`, returning a shallow copy of the authored ground with default empty input. Stands selection and bindable origin anchor pass unchanged; no support height, centre or translation is measured or applied here.

`packages/geometry/src/internal/part-laws/groundPart.ts#groundPart` projects selected supports and moves the assembled frame, and `packages/geometry/src/internal/part-laws/bindPartLaws.ts` binds its anchor in the occurrence scope. `src/primitives/assembly/part.test.ts#part constructors keep ordinary declarations, slots, coats, mounts and grounds unchanged` checks stands, origin and an unknown support path preserved for findings. A compiled grounding case is not part of this suite and remains unverified here.

- satisfied: true
