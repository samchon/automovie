# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.carry

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[readPartCarrier.ts](../../src/internal/model-compiler/readPartCarrier.ts) asks the installed model view for a provider only when a mount needs it. An absent provider leaves the caller free to read the ordinary rest products. The service owns selection by declaration kind. The provider owns measurements and their findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The measurement names, site and request for solids pass unchanged to the provider.
- Shape construction: The lookup builds no forms. A caller can omit solids for a mount without clearance.
- Spatial queries: The carrier supplies its own site. This operation does no search through a scene.
- Coupling: The carrier selection includes the authored scope. The registered view receives the selection unchanged.
- Numerical decisions: Dispatch uses a declaration tag and makes no comparison of measurements.
- Approximation: Dispatch returns the measured data and findings without fitting a surface.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[installModel.ts](../../src/internal/model-runtime/installModel.ts) shares its request's provider map with ordinary mounts. A repeated carrier lookup reuses that view through [bindProviders.ts](../../src/internal/model-runtime/bindProviders.ts). A different request has its own map. A separate provider installation would duplicate the registration and its caches.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.publishPart

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[publishCompiledPart.ts](../../src/internal/model-compiler/publishCompiledPart.ts) publishes a part snapshot through the model installation that will accept it. [partModelRecord.ts](../../src/internal/model-compiler/partModelRecord.ts) joins the physical model to the existing part and joint tables. A scene alone would lose its moving sites, dimension sources and rigid groups. The installation must supply the private publication operation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Publication includes model mass properties. The model demand of [finishPartMass.ts](../../src/internal/part-model/finishPartMass.ts) leaves link inertia summaries deferred.
- Shape construction: The drawing and collision tables come from assembly. Detachment protects the cached meshes and keeps immutable buffers shared where possible.
- Spatial queries: Moving sites retain the frame of their link. Fixed sites use their rest frame. There is no nearest-point search.
- Coupling: [statedLaws.ts](../../src/internal/model-runtime/statedLaws.ts) reads the assembled joint laws and preserves the rig for posed queries.
- Numerical decisions: Publication copies the placed frames and uses the same validated mass rows as direct compilation. There is no new contact tolerance.
- Approximation: No geometry is sampled or reduced during conversion.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The installation retains the immutable record, revision and part tables with its own private slot. A foreign installation and a copy lack this slot. The content key remains lazy. The case `src/internal/model-compiler/assembleStages.test.ts#a published part keeps both pose projections at one revision until close` checks that repeated reads leave query execution counts unchanged at eight and sixteen reads.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.preparePartModel

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareCompiledPart.ts](../../src/internal/model-compiler/prepareCompiledPart.ts) prepares the named ports and controls beside the requested model operations. The two projections share an assembled revision. Unavailable names are reported in request order. An invalid part selection can still leave a usable model projection. A request for ports and controls alone needs no model service.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Without model tables or sites only the part reader and a frozen joint table are prepared. Repose requests model mass. An unavailable sweep solver produces a preparation finding.
- Shape construction: Neither reader invokes assembly. Both read the same placed shapes, with changing forms resolved by their existing pose evaluators.
- Spatial queries: [modelReader.ts](../../src/internal/model-runtime/modelReader.ts) prepares separation cores on demand. [preparePartReader.ts](../../src/internal/part-model/preparePartReader.ts) follows the ancestors needed for the requested ports.
- Coupling: Part commands pass through their public aliases. Model operations retain the declared joint order. A mixed batch passes intact to the model reader for shared transforms.
- Numerical decisions: Existing motion limits and the physical sweep provider own their comparisons. The combined handle makes no new numerical decision.
- Approximation: The handle introduces no resampling of the geometry or poses.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[pinModelReader.ts](../../src/internal/model-compiler/pinModelReader.ts) keeps the two prepared views in the handle. Closing releases both and subsequent operations report a stale reader. `src/internal/model-compiler/assembleStages.test.ts#a published part keeps both pose projections at one revision until close` compares repeated single and batch reads, the rest parts, the public port and query counts. A reader rebuilt by a new compilation query on each pose would exceed the unchanged counts. Independent review is pending.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.visitModelGroups

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryModel.ts](../../src/model/AutoMovieGeometryModel.ts) passes chosen axes through [holdsChoice.ts](../../src/internal/family/holdsChoice.ts) and the enclosing index through [holdsGroupCondition.ts](../../src/internal/model-runtime/holdsGroupCondition.ts). [visitCountedGroups.ts](../../src/internal/model-runtime/visitCountedGroups.ts) sends the caller each selected body before its nested groups. Both drawing targets and repeated part names need those substitutions before binding. A choice fault goes to `tell` at the group path. An inactive group yields no body or count finding.

The same walk serves models in [expandModelGroups.ts](../../src/internal/model-runtime/expandModelGroups.ts), part assemblies in [expandPartGroups.ts](../../src/internal/part-model/expandPartGroups.ts) and garments in [expandGarmentGroups.ts](../../src/internal/garment-cut/expandGarmentGroups.ts). It formerly compared the name of its caller with that of the garment cut to choose the fields whose text is a reference. A garment now passes its own fields, and the walk knows no caller. Its bounds are whole counts, index ranges and the capacity of declared sections.

The input is the groups of a declaration, the chosen axes and the sizes drawn for it. The result is each active body with its indices in place, in the order in which the assembly reads them. It tells which members a declaration states before anything is built. [readDrawingOccurrences.ts](../../../archetypes/src/internal/test/archetypes/readDrawingOccurrences.ts) reads the parts that any model draws in this way. The walk belongs here because it is the first step of the assembly, and another one could count members differently. It does only the work of that result, for it builds no shape, weighs nothing and reads no motion.

The source meets this clause, because one walk serves models, part assemblies and garments by the fields that they pass, and no rule names a model or a caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Selection comes before the count and the bodies, and the walk reads declarations alone. It imports no form builder and no mass calculation, so it makes neither.
- Shape construction: Reviewed, not applicable. The walk creates no faces. Substitution leaves typed buffers, labels and source locations as they are.
- Spatial queries: Reviewed, not applicable. A member is found by its index. Section ends select its row without listing the rows that are not used.
- Coupling: Reviewed and applied. A nested condition reads the enclosing indices alone. Where the first, middle and last place are one member, their bodies come in a fixed order.
- Numerical decisions: Reviewed and applied. [admittedCount.ts](../../src/internal/model-draw/admittedCount.ts) and [countCeiling.ts](../../src/internal/model-draw/countCeiling.ts) admit whole counts, peer budgets and indexed capacity. This is integer arithmetic within the safe range, without a sign to certify.
- Approximation: Reviewed, not applicable. A reference takes its declared index, and nothing is fitted.

`src/internal/model-runtime/visitCountedGroups.test.ts#model inspection selects nested groups before validating their counts` states the names and the ordered findings by hand and fails if a rejected group has its count checked. `src/internal/model-runtime/visitCountedGroups.test.ts#a rejected group is left unread, and selected places alone are visited however many members there are` expects four visits at 9 and at 17 members and three at 18, which has no middle. A body for every member needs 17 visits and exceeds that bound. The names at each place are written out by hand. [assemblePartModel.test.ts](../../src/internal/part-model/assemblePartModel.test.ts) states an incomplete last row of a section through the same walk. No run has covered these cases on the current source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[visitCountedGroups.ts](../../src/internal/model-runtime/visitCountedGroups.ts) keeps its scope and the told counts for one walk, so an edit has nothing to invalidate. Within one emitted body an arithmetic node that occurs twice is resolved once. A choice is tested before the condition, and the condition before the count and the bodies.

`src/internal/model-runtime/visitCountedGroups.test.ts#a rejected group is left unread, and selected places alone are visited however many members there are` counts zero reads of the condition and of the body under a rejected choice, also after the choice was changed and set back. It starts another walk inside a callback and expects the outer one to go on with its own indices. `src/internal/model-runtime/visitCountedGroups.test.ts#a body keeps one node for a shared size, and a wrong count is told once for all members` fails if the shared node is resolved twice or if two or four members repeat one finding, and restores the count after an edit. No run has covered these cases on the current source.

[modelCountSource.ts](../../src/internal/model-draw/modelCountSource.ts) matches a rejected count with a finding of the draw. Only the registered path calls it, so it is judged under `install`.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.expandPartGroups

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryModel.ts](../../src/model/AutoMovieGeometryModel.ts) creates a reader from [createPartGroupReader.ts](../../src/internal/part-model/createPartGroupReader.ts). [expandPartGroups.ts](../../src/internal/part-model/expandPartGroups.ts) combines active members, child contributions, rig rows and forwarded exports before assembly. A leaf can acquire holes or drawing knots and a wrapper can forward generated ports or free bend controls. A counted group can also state fits and relation checks, and it can extend the things, and for a check of parts that keep apart the fixed things, of one of the assembly's own checks by its index. An index that names no own check, or a fixed list for another kind of check, is told as a missing target. A duplicate retains the first entry and reports its path.

The assembly in [assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts), the search for unread names in [findUnreadNames.ts](../../src/internal/part-model/findUnreadNames.ts) and the Compiler's [part queries](../../../compiler/src/internal/session/part-model/registerPartModelQueries.ts) read the same expansion, each for its own purpose. Every rule reads a field of the declaration, such as holes of an extrusion or knots of a loft, and none names a model or a caller. The operation returns a declaration. It builds no shape, weighs nothing and reads no motion.

The input is one assembly with its groups, and the result is the declaration that writes all their members out, with the findings of the expansion. It names the uses, ports, sites and controls of a grouped assembly without building it. [listPublicNames.ts](../../../archetypes/src/internal/test/part-changes/listPublicNames.ts) lists the public names of any part in this way. This entry creates one reader and reads one declaration, and a caller of many declarations keeps the reader of `createPartGroupReader`. The expansion belongs here because the assembly has to read the same members.

The source meets this clause, because one expansion serves every assembly by its declared fields and does no more than the written declaration needs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. An assembly without groups is returned as it is. A grouped one is expanded as a declaration, without a mesh, a solid or a mass.
- Shape construction: Reviewed, not applicable. An outline, a hole or a knot extends the authored list in order, and nothing is drawn.
- Spatial queries: Reviewed, not applicable. Members are found by name in maps.
- Coupling: Reviewed and applied. [visitCountedGroups.ts](../../src/internal/model-runtime/visitCountedGroups.ts) gives each body the indices around it and [holdsGroupCondition.ts](../../src/internal/model-runtime/holdsGroupCondition.ts) tests its condition before its count is read. Contributions are gathered first, so a web or a cover may follow the rows that extend it. Only one direct child can be forwarded, and a cycle is refused.
- Numerical decisions: Reviewed and applied. A count is a whole number within its stated bounds and is compared exactly. Indices are integers. No sign is decided.
- Approximation: Reviewed, not applicable. The expansion is discrete.

The work is one visit for each member that a group states, and each list is copied once however many members extend it. Where a group states only its first, second, middle and last members, only those are visited, as `src/internal/model-runtime/visitCountedGroups.test.ts#a rejected group is left unread, and selected places alone are visited however many members there are` counts for 9, 17 and 18 members beside a body that needs all of them.

`src/internal/part-model/expandPartGroups.test.ts#each kind of contribution gives the declaration that writes its members out` compares one and three members of every kind that a group can state with the whole assembly written by hand. It covers uses, joins, exports, lines, webs, covers, outputs, copies, bends, the total mass, the rig and its symmetries, and what a child gains, its ports, sites, outline, holes, drawing, knots and rows. `src/internal/part-model/assemblePartModel.test.ts#grouped children assemble like independently named leaves and keep their producing ports` assembles both statements. The same suite states the findings of a wrong count, a missing target and a repeated name.

The source meets this clause, because each expansion equals the written declaration exactly and visits no member that is not stated. No run has covered the current source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The public one-shot call discards its reader. [assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) and [findUnreadNames.ts](../../src/internal/part-model/findUnreadNames.ts) each create one reader for their own walk, and the Compiler takes one for each binding. A reader expands each declaration object once and tells its findings again to each caller that asks for them. An edited declaration is another object, so a kept expansion cannot answer for it.

- `src/internal/part-model/expandPartGroups.test.ts#one reader expands a child that many wrappers forward once, and tells its findings at each` counts one expansion for 1, 4 and 8 wrappers of a child and as many as there are wrappers with separate readers. It compares all exports and findings of both.
- `src/internal/part-model/expandPartGroups.test.ts#a child that reads its row is expanded for each row, and one that does not is shared` fails if two rows get one expansion of a child that differs between them, or if an equal child is expanded twice.
- `src/internal/part-model/expandPartGroups.test.ts#an edited count and its return expand as fresh declarations` compares each edit with a new expansion and expects the first result to stay.

The source meets this clause, because K references to one child cost one expansion and an edit cannot meet an old one. No run has covered the current source.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.transformMassProperties

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Compiler's src/internal/session/part-model/rebaseCompiledPart.ts calls src/internal/physical-inertia/transformMassProperties.ts for the materialized model and fixed root link. The new frame moves the centre of mass and rotates the symmetric tensor about that same centre. The caller handles a range failure as a mount finding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. An existing aggregate needs one centre rotation and six tensor vector rotations. Zero shape builds and zero cell aggregations replace another pass through all N contributing cells.
- Shape construction: Inapplicable. The source tensor is already measured.
- Spatial queries: Inapplicable. No geometric search is needed.
- Coupling: Applied. Rotating columns gives R I. Rotating the resulting rows gives R I R transpose, preserving the quadratic form on each rotated axis. Translation enters only the centre because its reference travels with the body.
- Numerical decisions: Applied. src/internal/rotation/quaternion/rotateVector.ts delegates to readRotatedVector with overflow recovery. The local check rejects infinite components before another rotation or translation combines them. A large translation therefore costs no subtraction of two large parallel-axis terms.
- Approximation: Inapplicable. The operation performs a direct rigid change of basis.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

rebaseCompiledPart reads each materialized aggregate once per placement and retains deferred rows under the link transform instead of aggregating them. No geometry cache or intermediate tensor is retained between placements. A changed transform starts from the original centre and inertia, so undo introduces no cumulative rotation.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.assemblePart

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

In src/internal/part-model/assemblePartModel.ts a measured occurrence carries kilograms and solid volume together. Only a direct plain allocation may name that occurrence through densityFrom. The assembly indexes literal occurrence paths once when needed. Missing, duplicate or unmeasured sources never receive an inferred density. A reference cannot depend on another allocation, so cycles cannot supply a measurement. massAtMeasuredDensity.ts rounds the exact ratio times measured kilograms once before cell distribution. The known mass sum includes the new contribution before residual sharing. Scaling multiplies both source inputs by the same cubic factor. Compiler's rebaseCompiledPart.ts preserves the occurrence and pending metadata on rigid changes.

[assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) binds each active fill and passes its authored output path to [resolveFillOutput.ts](../../src/internal/model-runtime/resolveFillOutput.ts). An invalid share and an invalid density produce distinct findings at the same output. The resolver checks the amount before discarding an invalid placement. A retained output reaches the physical table instead.

[alongStation.ts](../../src/internal/model-runtime/alongStation.ts) uses the physical strut, tube or path. On a strut [strutEnds.ts](../../src/internal/model-form/strutEnds.ts) accounts for sizing, trim and overlap. On a path the first station prepares cumulative chord lengths in one traversal. Later stations on that leaf use binary search. A corner takes the outgoing segment, the final end the incoming one. The tangent and guide determine the binormal by cross product. [terminateSpan.ts](../../src/internal/model-runtime/terminateSpan.ts) reads both rays against the original course and the placed sibling forms before rounding corners. The assembly resolves the sibling in the span's own frame once the mounting ports have placed it. [prepareSpanTargets.ts](../../src/internal/model-compiler/prepareSpanTargets.ts) indexes physical rows by relative path when a span first needs a sibling. Each selected path places its solids once. The ray reader consumes only frames and solids, so a retained child needs no new form build. Inverse placement, uniform size and reflection put those solids in the authored span frame before either ray is cast. Cyclic surface dependencies give findings. Stream speed and fall bind in the output scope before their independent range checks.

The assembly solves active unknowns before reading children. [finishPartLaws.ts](../../src/internal/part-laws/finishPartLaws.ts) supplies one rest placement after mirror and scale. A placement moves root geometry, local mass centres, ports and the first joint frames. Descendants retain their own link coordinates. [boundPartMass.ts](../../src/internal/part-laws/boundPartMass.ts) applies lower bounds before either mass path. Retained scopes carry the occurrence and source paths through copies and compiled references without sampling relation poses.

[bindPartDraw.ts](../../src/internal/model-compiler/bindPartDraw.ts) selects the occurrence draw ahead of the assembly draw. The prebound input carries resolved tables, so the solver is skipped for that tree. [collectPartDraws.ts](../../src/internal/model-compiler/collectPartDraws.ts) scopes child names on insertion. [selectPartAssembly.ts](../../src/internal/model-compiler/selectPartAssembly.ts) reads selected clauses before child binding. A join that requires a disabled child is omitted. [finishPartMass.ts](../../src/internal/part-model/finishPartMass.ts) supplies aggregate mass and its unit only where the draw left them out.

[prepareKinematics.ts](../../src/internal/model-compiler/prepareKinematics.ts) places each link after its parent. [assembleTopology.ts](../../src/internal/model-compiler/assembleTopology.ts) emits one feature per placed part in the same traversal that indexes cells, surfaces and fixed ownership. Lines and webs stay outside the rigid part lists. [assembleJoint.ts](../../src/internal/model-compiler/assembleJoint.ts) gives guides and publications one axis calculation. Local guides read the home separately. A moving link prepares its solid transform only on its first collider. [assembleMass.ts](../../src/internal/model-compiler/assembleMass.ts) validates deferral bounds before postponing placement and inertia. [assembleDeformables.ts](../../src/internal/model-compiler/assembleDeformables.ts) retains the fabric and an empty support list for a free sheet. An edge run contributes a line in the port frame. A point hold at the same location cannot replace it. [applyPartCoats.ts](../../src/internal/model-compiler/applyPartCoats.ts) changes the new display rows only. A bad colour or finish factor gives a finding at its key and leaves other entries available. A driven finish keeps the material identifier named by the output. Equal undriven overrides of one base share a material.

A prepared reference can still require inherited detail. [assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) now reads one raw declaration per id including missing ids, and skips inheritance when a local or copy detail wins. Occurrence-dependent compiled results remain separate.

[assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) expands groups, binds selected uses and places children through their ports. It keeps disabled aliases distinct from genuinely missing exports for direct and precompiled children. It projects leaf origins before resolving sibling aims in the arc station frame. [bindPartPayload.ts](../../src/internal/part-model/bindPartPayload.ts) checks arc indices, angles, rupture stress and root coordinates. [leafSiteBears.ts](../../src/internal/part-model/leafSiteBears.ts) derives the load carried by sites and affordances. [bendPartFree.ts](../../src/internal/part-model/bendPartFree.ts) attaches the held segment to the mount and assigns moving segments and carried siblings to their pins. [tensionPartLine.ts](../../src/internal/part-model/tensionPartLine.ts) derives a hinge table for a taut line. Geometry publishes this static assembly for pose and drawing readers. Motion playback and contact response remain downstream. The Compiler assembles every part model with it in [registerPartModelQueries.ts](../../../compiler/src/internal/session/part-model/registerPartModelQueries.ts), alone, nested and with precompiled children.

An imported joint keeps every axis. [chainSuppliedAxes.ts](../../src/internal/part-model/chainSuppliedAxes.ts) states each axis as a link that turns about or slides along its own +Y, and the last link keeps the joint id. The assembly moves the joint's drawings, bodies, masses, ports, sites and boundaries into that link's frame. A port, site or boundary on a supplied link that cannot move is carried into the link that it rides, whose frame [foldEntity.ts](../../src/internal/model-runtime/foldEntity.ts) supplies. A control of a ball or of a joint with several axes must name its axis, or it gets a range finding at `axis`. A range that another coordinate narrows follows that coordinate through imports, nested assemblies and public controls in [renameFreedomLeader.ts](../../src/internal/part-model/renameFreedomLeader.ts). An unknown name gets a reference finding.

An imported axis with a nonzero rest has it as the home of its link. The supplied drawings are placed in the frames that the source states, and the assembled model rests with that link moved to its home.

A supplied rig states joints, couplings and ends. It has no field for shares or channels. [importStatedRig.ts](../../src/internal/part-model/importStatedRig.ts) states its couplings and ends in the names and frames of the part. A supplied site that a coupling or an end names gets a site of its own, and so does a link whose frame differs from the supplied one. A row that names a missing coordinate, ball, link or site gets a reference finding and is left out, and the others stay.

One limit remains. A share cannot narrow a ball, because it is divided among several joints and has no value of its own. The assembly tells an unsupported finding there and the whole range holds, as in the staged rig.

A cage, web, cover or line takes its look from its own color, material, opacity and roughness. Each formerly passed an invented box to [partLook.ts](../../src/internal/part-model/partLook.ts), which read no shape. [scaleHolds.ts](../../src/internal/part-model/scaleHolds.ts) scales the terms of a least or greatest number one by one.

[checkAssemblySlot.ts](../../src/internal/part-model/checkAssemblySlot.ts) formerly let a filling exceed the greatest size of its slot by 1e-9 m. It now allows only the rounding at the reach of the filling.

Each length that decides something follows the size of the part or a stated value:

- A hold joins a site where their frames differ by the rounding of the translations that both are composed of, and by the rounding of a unit direction. It formerly joined within 1e-6 m and about 0.08 degrees. The rule needs no radius, so nothing is carried through scaled children.
- A guide is refused by its stated gap and the rounding at its reach. [measureGuideSeparation.ts](../../src/internal/part-model/measureGuideSeparation.ts) then tells the greatest distance within the share of a size that [VISUAL_APPROXIMATION_POLICY.ts](../../src/internal/visual-tolerance/VISUAL_APPROXIMATION_POLICY.ts) permits, and within 1e-5 m on larger parts. This limits how exactly the distance is told and does not decide a refusal.
- A loop closes within the `within` of [its linkage](../../../interface/src/model/declaration/IAutoMovieModelCouplingLinkage.ts), whose documented default is 1e-5 m. [mechanismRows.ts](../../src/internal/model-runtime/mechanismRows.ts) probes a slide over a share of the size of the loop. It formerly probed over 1e-5 m, so a dead centre of a loop of a few millimetres could pass for a place that moves.
- [courseSeat.ts](../../src/internal/model-runtime/courseSeat.ts) states once how far the ends of a link on a track may part from its length. The share of 1e-4 is a fiftieth of the 0.5 % that a place may miss. Links longer than 5 mm are seated closer, within 5e-7 m. That length only tightens the seat, and no refusal depends on it. Links with shared ends are hinged to each other, so none of this opens their pins.

[resolvePartLayers.ts](../../src/internal/part-model/resolvePartLayers.ts) resolves the layers of any shape, a mesh included. The assembly now keeps its result in the type of a part's own shapes. Before that the layers were typed as shapes of any model, which a cover's matter does not take.

A leaf can state places that have to rise, because a loft and the profile of a ring may take any order. [checkRisingPlaces.ts](../../src/internal/part-model/checkRisingPlaces.ts) reads them in metres once for each bound leaf, outside the build of its forms, which runs twice for a covered part. It tells a place that is not above the one read before it at the path that the place states. A tube checks its own stations and states no list. Nothing is moved for the list, and the shape is built as stated. The vessels, tapers, blades and cases of Archetypes state such a list, a vessel with its floor between the first two stations.

[partFrameToTransform.ts](../../src/internal/part-model/partFrameToTransform.ts) distinguishes coincident aim points from a nonzero direction before normalization. [provePartSeam.ts](../../src/internal/part-model/provePartSeam.ts) removes common translation before comparing loft ends. The assembly compares text only with kinds, units and field names of declarations, as a list of all its literal comparisons shows. No comparison names a model, a body or a caller. The whole of [assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) was searched in this way and read in full.

[Compiler](../../../compiler/src/internal/session/part-model/registerPartModelQueries.ts) requests the structural tables separately from the drawing and the mass reductions. The assembly keeps the same link and site frames across these projections.

[assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) binds the leaf element and its placement independently of the optional stem. [scatterLeaf.ts](../../src/internal/model-compiler/scatterLeaf.ts) resolves a local rosette with [modelAnchor.ts](../../src/internal/model-runtime/modelAnchor.ts). A named host, contact, repeat frame or nested target needs a scope the leaf lacks. A missing length, zero radius, negative density and unit damping give four field paths, leave the mesh in place and supply no stem. A standalone element and a nested element still refuse scatter.

The built scene states which parts may overlap. [resolvePartFits.ts](../../src/internal/part-laws/resolvePartFits.ts) names them from the retained law scopes of the finished assembly, counted groups included, without sampling a pose. A declared depth takes the uniform size of its occurrence, which [finishPartLaws.ts](../../src/internal/part-laws/finishPartLaws.ts) keeps and each enclosing size multiplies. A fit that names no part leaves the model in place with a warning, and the fits product refuses it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: `mass: "omit"` defers aggregate moments to [finishPartMass.ts](../../src/internal/part-model/finishPartMass.ts). A part can still need per-cell volume for division among segments. A share needs no room tessellation. A depth requires a closed room. [assembleMass.ts](../../src/internal/model-compiler/assembleMass.ts) returns before aggregation when the contribution bounds allow deferral. Otherwise one nonempty request calls the aggregator once.
- Shape construction: [expandPartCourse.ts](../../src/internal/part-model/expandPartCourse.ts) and [fillLine.ts](../../src/internal/model-runtime/fillLine.ts) subtract the union of exclusions before selecting and splitting intervals. Equal cell lengths can share bound inputs. [bendPartFree.ts](../../src/internal/part-model/bendPartFree.ts) keeps one owner per segment and the assembly divides mass in proportion to volume. A measured leaf assigns any rounding remainder to the largest share and updates that cell's inertia with its mass.
- Spatial queries: [projectPartLeafOrigin.ts](../../src/internal/part-model/projectPartLeafOrigin.ts) selects the local cell for a surface hit. `arcStation` gives the frame for a path projection. For F forms one projection visits at most F solids. The farthest branch asks for one support per solid and each ray branch calls the interval reader once per solid. Strict comparison leaves the first of equal hits in place. [projectPartLeafBounds.ts](../../src/internal/part-model/projectPartLeafBounds.ts) puts a port or a site at the least, the middle or the greatest place of the leaf's rest box on each axis that it names, and keeps the leaf's origin on the others. It reads the shape alone, so a leaf that is only drawn has these places too, and it searches no surface. A leaf without a resolved shape or with an unbounded place is refused.
- Coupling: [tensionPartLine.ts](../../src/internal/part-model/tensionPartLine.ts) solves the follower angle from the endpoint geometry. It subdivides table intervals until the chord range widened by reach times squared angular sweep divided by eight lies within the line radius. [holdsLineTurn.ts](../../src/internal/model-runtime/holdsLineTurn.ts) then divides the missed length by the least lever of the interval, which must keep the hinge within 0.005 radians. Unreachable endpoints and exhausted representable subdivisions give findings. A stop between uncoupled parts takes the first plane contact, and a fault in that calculation is told instead of dropped. [mirrorRigCoupling.ts](../../src/internal/part-model/mirrorRigCoupling.ts) reflects the direction from which a swing counts by the rule that turns the axis of its ball, and joins a loop at reflected contact frames. [scaleHolds.ts](../../src/internal/part-model/scaleHolds.ts) scales the lengths that a loop or a site holds. A hold that has no reflection gets a finding and is left out.
- Numerical decisions: [parseBallJoin.ts](../../src/internal/part-model/parseBallJoin.ts) refuses narrowing rows that do not rise, that number fewer than two or that leave the ball's own range. [scaleFreedom.ts](../../src/internal/part-model/scaleFreedom.ts) scales ranges, rests, comfort and speeds of a slide with the drawn size and the narrowing places with their leader. [scaleLoose.ts](../../src/internal/part-model/scaleLoose.ts) keeps the material of loose matter and grows its section, so a cord's stretch follows the square and its bending the fourth power of the size, and a sheet's stretch follows the size and its bending the cube. Rest places of ends, landmark offsets, relation gaps, carrier speeds, habits and sounds in metres scale too. [mirrorLoose.ts](../../src/internal/part-model/mirrorLoose.ts) and [moveStatedPlaces.ts](../../src/internal/part-model/moveStatedPlaces.ts) reflect the same places and exchange two corners of each cell, so that a closed sheet keeps its inside. Joint and end forces, joint damping, friction, power and relation tolerances keep their stated values. Each output factor binds before expansion to target parts. A bad expression reports at that output's factor path. [resolveFillOutput.ts](../../src/internal/model-runtime/resolveFillOutput.ts) uses the room's local up vector and bottom for depth.
- Approximation: The free chain is a declared discrete mechanism. The span and turn bounds hold between knots. Where the lever can vanish, the change of squared length bounds the change of cosine after division by twice the least product of the two projected radii. The second derivative of the signed cross product bounds any excursion to the other branch. Both contributions together must fit 0.005 radians. The table of a bending span in [bendPartSpan.ts](../../src/internal/part-model/bendPartSpan.ts) formerly judged an interval by its middle and stopped after six halvings, whatever was still missed. By the formula a hinge near the greatest travel could then miss by about 2.5 degrees. The arcsine is convex on each side of rest, so its greatest miss of a straight way now has a closed form that covers the whole interval. After six halvings only intervals are halved that miss the limit of a turn, shared by the hinges of one half.

The assembly applies the following rules before it publishes the placed rows.

- Balance: [balanceAllocated.ts](../../src/internal/part-model/balanceAllocated.ts) divides what a total leaves by the law of the lever. Two arms are one within the [weld distance](../../src/internal/mesh-topology/weldDistance.ts) of the figure that they are measured on, plus the error of a stated offset. The reach of that figure covers its placements, its centres and the root mean square radius of each body, so centres that cancel to a rounding residue still count as one arm. The groups then take half each, where a division by their difference would send all of the mass to one. The residual moment is bounded by that distance for each weight and by the rounding of the sum, and only what exceeds the bound is told as a miss. A group gets exactly nothing at the end of the lever and its parts are marked weightless. A mass that vanishes in binary64 within a loaded group is a finding instead. Known and allocated masses are summed by part identifier, as [aggregatePartMass.ts](../../src/internal/part-model/aggregatePartMass.ts) does.
- Covers: [resolvePartLayers.ts](../../src/internal/part-model/resolvePartLayers.ts) grows the shape by each cover through [coverShape.ts](../../src/internal/part-model/coverShape.ts). [coverMatter.ts](../../src/internal/part-model/coverMatter.ts) weighs a cover as the grown solid less the one inside it, with its own center and inertia. Boxes, spheres, capsules, cylinders and tubes can be covered. Any other shape, and a cover on named faces, gets an unsupported finding. A substance without a stated density takes a typical one of its class with a warning, because foam and lead lie far from it. A substance of no known class gets a finding and no weight. A covered tube keeps its declared stations and their ellipses.
- Hollow parts: [shellMatter.ts](../../src/internal/model-runtime/shellMatter.ts) takes its difference of two solids from the same [remainingMatter.ts](../../src/internal/model-runtime/remainingMatter.ts). The inner solid stands the wall within every face along the face's own normal. A thin wall is not replaced by area times thickness, because no input states an accuracy for mass that such a shortcut could be held to.
- Size: [scaleYield.ts](../../src/internal/part-model/scaleYield.ts) and [scaleLineMatter.ts](../../src/internal/part-model/scaleLineMatter.ts) scale cords, sheets, squeezed parts and lines by the law of loose matter. Their stiffness formerly stayed that of the original size. The optional sheet bounds describe the entire motion of the final occurrence, so `scaleYield` carries them unchanged through both sizes. [bindPartPayload.ts](../../src/internal/part-model/bindPartPayload.ts) reads the same [yield fields](../../src/internal/model-fields/MODEL_YIELD_FIELD.ts) as a model element for traction in N/m, compliance in m/N, tangent variation in inverse metres and nodal error in metres. [validatePartYield.ts](../../src/internal/part-model/validatePartYield.ts) calls [checkSheetAccuracy.ts](../../src/internal/model-runtime/checkSheetAccuracy.ts) before publishing a sheet. [assembleDeformables.ts](../../src/internal/model-compiler/assembleDeformables.ts) remaps supports while preserving these bounds.
- Drawings: a boundary and a seam keep the loft at its stated size and carry the size and reflection of their part, as a finish and a drawing do. The gap that a seam allows grows with its assembly. Each covered leaf retains the grown shape in its occurrence.
- Copies: the seed of a copy precedes that of its use, as in binding. The share of a use now holds for each entry of its course.
- Reflected lines: the flat side of a line and the axis and side of a round guide turn with their port. They formerly kept their directions.
- Reflected bands: the frame and center in the joint are reflected too. A band keeps the gap and angle measured on the stated wheel, although its axis then runs against the hinge.
- Reflected streams: the own Y axis of a stream part and of a cone keeps its direction, up to the reflection. Across y both formerly pointed the other way, the stream part alone without a repair.
- Rising places follow [checkRisingPlaces.ts](../../src/internal/part-model/checkRisingPlaces.ts). Each non-increasing height retains its authored index.
- Webs: the anchors are reflected. The mesh of a web that was reflected or joined into another assembly is made again by [preparePartWebMesh.ts](../../src/internal/part-model/preparePartWebMesh.ts) in the frame of the model, where a pose states its points. It formerly kept the frame of its child, so its first pose moved it.

[IAutoMovieModelCoursePath.ts](../../../interface/src/model/declaration/IAutoMovieModelCoursePath.ts) calls a link rigid and joins the ends of its neighbours, and it states no distance by which a shared pin may open. Each link formerly followed its own tables, so two of them could part by 5e-7 m between two rows. Now only the first link slides. Every other one is hinged to the front pin of the one before it, in [makeTravels.ts](../../src/internal/model-runtime/makeTravels.ts) for the parts of a model and in [buildPartTravelChain.ts](../../src/internal/part-model/buildPartTravelChain.ts) for the copies of an assembly. What a pin opens is then the rounding of the composed frames, at every travel.

What a table can still miss is the place of a pin on the track. [sharedCoursePins.ts](../../src/internal/model-runtime/sharedCoursePins.ts) solves the pins of each row in closed form. [boundCourseSpan.ts](../../src/internal/model-runtime/boundCourseSpan.ts) bounds the miss over the whole interval between two rows from the rates at which the pins move and the links turn, and does not rely on samples. [sharedCourseStations.ts](../../src/internal/model-runtime/sharedCourseStations.ts) halves every interval whose bound exceeds 0.5 % of the link, and every one whose middle misses by more than half of [courseSeat.ts](../../src/internal/model-runtime/courseSeat.ts). The seat ends the search for a pin and is no allowance of a joint. A place where a pin has to jump gets a finding.

[assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) now selects flexible pieces by the port's occurrence within that link. [scalePartHull.ts](../../src/internal/part-model/scalePartHull.ts) now scales the prepared centre and distances directly, preserving the membership of the face loops. [scalePartSolids.ts](../../src/internal/part-model/scalePartSolids.ts) scales both ends, the radii and the support excess. [mirrorPartSolids.ts](../../src/internal/part-model/mirrorPartSolids.ts) reflects the ends and keeps the radii and excess.

[scatteredForm.ts](../../src/internal/model-pattern/scatteredForm.ts) uses [scatterCopies.ts](../../src/internal/model-vegetation/scatterCopies.ts) and [foliagePlacement.ts](../../src/internal/model-vegetation/foliagePlacement.ts) to turn each copy around local Y from positive Z. [prepareScatterElement.ts](../../src/internal/model-pattern/prepareScatterElement.ts) reads the source geometry once and uses the same transformed members for area. A stem requires area and a leaf without a stem skips it.

An omitted fill needs no room preparation. [partFrameToTransform.ts](../../src/internal/part-model/partFrameToTransform.ts) halves both points before differencing if the original difference overflows. This preserves direction. [evaluateLoftBoundaryEnd.ts](../../src/internal/part-model/evaluateLoftBoundaryEnd.ts) uses the axial and outline dimensions for station and tangent comparisons. [provePartSeam.ts](../../src/internal/part-model/provePartSeam.ts) puts the first frame at the origin, subtracts that translation from the second and uses the inverse of that same second frame for snapping. Plane separation uses the frame separation and plane origins. Alignment includes the marks and the gap check includes the paired samples. Thus the rounding allowance scales with the reach of the compared geometry even below one metre. A cubic difference lies in its control hull. A hull within the allowed ball proves the whole span passes. A failing endpoint supplies a witness. If subdivision cannot decide, the finding is `undecided`.

[scatterPartFace.ts](../../src/internal/part-model/scatterPartFace.ts) prepares cumulative positive triangle areas once, assigns keys before exclusions and draws triangle, barycentric coordinates, yaw and scale from separate named fields. Excluding a key removes its frame without renumbering later ones. With T triangles and N retained keys this costs O(T + N log T) for area selection instead of N scans of T triangles. [mirrorPartHull.ts](../../src/internal/part-model/mirrorPartHull.ts) carries certified face incidence through a reflection, preserving the absent-hull case.

[assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) reserves names separately in each namespace through [reserveIds.ts](../../src/internal/part-model/reserveIds.ts) and takes them through [allocateId.ts](../../src/internal/part-model/allocateId.ts). Occupied names never become free during assembly. After taking suffix k, the next search can start at k + 1, including when an authored name already used a suffix. For S copies of one free base the S − 1 additional reservations each inspect one free suffix instead of inspecting S(S − 1)/2 suffixes together. Each preoccupied suffix skipped for this base adds one inspection in total.

A part with a relative density of zero and no share weighs nothing, so [assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) asks no matter of its form and demands no enclosed volume of it. Only a follow law of the part still reads that volume. [closureRows.ts](../../src/internal/model-runtime/closureRows.ts) asks an explicit follower with the place that the rows before predict. [mechanismRows.ts](../../src/internal/model-runtime/mechanismRows.ts) turns a hinge that keeps a point to the closed-form angle that closes its loop, where a slide cannot. [resolvePartCouplings.ts](../../src/internal/part-model/resolvePartCouplings.ts) keeps its coordinates in dependency order and moves only those between the ends of a new bound that breaks the order, so a bound that already agrees with it costs no search.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) shares clean forms by content, retries the authored keyed extrusion on diagnostics and prepares each precompiled child once. The assembly's output scope now shares successful arithmetic nodes across fill targets and factors. A failure is still attributed to each declaration. [prepareFillRoom.ts](../../src/internal/model-runtime/prepareFillRoom.ts) lazily projects the bottom once for all depth reads of a placed room. For D positive depth queries over I indices, bottom projection costs I visits instead of D times I. Each distinct depth still needs a volume query.

A form is asked for by its shape and by whether it is physical, and by nothing else. A caller that keeps forms by that request therefore builds none when a factor, a depth, a placement, a projection, a mass, a color or a finish changes. The Compiler retains forms through `formsOf`.

N references to D names look up D declarations. [scopePartAssembly.ts](../../src/internal/part-model/scopePartAssembly.ts) and [scopePartResult.ts](../../src/internal/part-model/scopePartResult.ts) expose rebasing of retained records and findings to callers. [finishPartMass.ts](../../src/internal/part-model/finishPartMass.ts) supplies the deferred mass alias. [prepareFillRoom.ts](../../src/internal/model-runtime/prepareFillRoom.ts) keeps the first depth directly and stores other shares only on demand. A vessel with Q repeated queries at D depths needs D plane-volume calculations. The [Compiler registration](../../../compiler/src/internal/session/part-model/registerPartModelQueries.ts) supplies the kept forms and compiled children, and Geometry keeps nothing between two calls.

[buildPartFollowChain.ts](../../src/internal/part-model/buildPartFollowChain.ts) prepares the shortest turn from +Y before the loop over its links, once for a chain. Each link formerly prepared it.

A web is made once where its assembly declares it. Each reflection or join only marks it as moved, so it is made a second time at publication and once for any depth of nesting.

A projected port reads the solids of its leaf directly. [projectPartLeafOrigin.ts](../../src/internal/part-model/projectPartLeafOrigin.ts) scans the corners of each hull once for a direction and builds no index, and a ray reads the faces that the hull already carries. An index would cost more than the few ports of a leaf save.

The clean forms table in [assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) supplies the identity for one prepared element within the assembly. [prepareScatterElement.ts](../../src/internal/model-pattern/prepareScatterElement.ts) keeps the first area and replays its findings to each reader. It prepares corners only for bend or shade and reads height only for a bend. Seed and occurrence path determine variation. A shared form supplies geometry independently of those choices.

[Compiler](../../../compiler/src/internal/session/part-model/registerPartModelQueries.ts) keys the forms by shape and physical demand. Changing a fill quantity alone leaves this key unchanged. A new shape supplies a new key, and an earlier key can reuse its result while the session retains it.

[nestStatedRig.ts](../../src/internal/model-runtime/nestStatedRig.ts) indexes the pairs of a stated rig by their ends at the first preferred pair and reads that index for every later one. [reshapeModelForms.ts](../../src/internal/model-runtime/reshapeModelForms.ts) matches rows by the content of their forms, so equal rows are resolved, built and drawn once in a call, while a refused drawing is told at each of them.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.findUnreadNames

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[findUnreadNames.ts](../../src/internal/part-model/findUnreadNames.ts) reads an assembly draw only where the occurrence supplies none. An explicit option uses the same nested choice traversal as raw binding.

The walk asks for each referenced declaration once, whether it exists or not. The names passed to an unknown model count as read. An empty id, a resolver that answers null and a missing resolver are the same case.

A model whose root is a reference hands on every name that it receives, as [bindPartTree.ts](../../../compiler/src/internal/session/part-model/bindPartTree.ts) does. A size that only the next model reads was formerly told as unread. A fault of a condition is told once per place, also where the declaration is visited more than once. `src/internal/part-model/findUnreadNames.test.ts#a size reaches its reader through models whose root is a reference` fails if a chain of such models drops a size, and `src/internal/part-model/findUnreadNames.test.ts#a faulty condition is told once although its declaration is visited twice` if a fault is repeated.

The root of a referenced model reads the sizes that its use hands on, in its bindings too. A received size replaces one that the root states itself, whether in its draw, its bindings or its values. Both reads formerly went unseen, and the size of the use was told as unread. A binding that nothing reads no longer counts as a reader of what it names.

The `share` and `course` of a use are read with the sizes of the assembly around it, as [assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) binds them. The greatest size of its slot also sees them, behind those of the use. Where the use was a reference, names of the assembly in these three fields were formerly missed. `src/internal/part-model/findUnreadNames.test.ts#the share and course of a reference read the assembly around it, and its slot the use first` states each of these reads. `src/internal/part-model/findUnreadNames.test.ts#a size that the use hands on replaces the one that the model states` and `src/internal/part-model/findUnreadNames.test.ts#the bindings of a model's root read the sizes that its use hands on` state the reads of the root.

[findUnreadNames.ts](../../src/internal/part-model/findUnreadNames.ts) builds size and coordinate dependencies before binding removes declaration metadata. It selects variants and port conditions before reading projection inputs, traverses free bend specifications and resolves measured use and export conditions. A width used only by an inactive copy must remain unread. An active projected port can be the sole reader of a dimension. [findUnreadNames.test.ts](../../src/internal/part-model/findUnreadNames.test.ts) specifies both branch changes and the path of the unused size. No run has covered these cases on the current source.

The places that a leaf states as rising are read as well, because the assembly judges their order. `src/internal/part-model/findUnreadNames.test.ts#a size that only the rising places of a leaf read is read, alone and through a model` fails if a size that only these places read is told as unread, or if the text of a path counts as a reader.

The input is a part model and a resolver of the models that it refers to. The result is the path of every declared size, control and joint that nothing reads or drives, with the faults of its conditions. An author learns from it that a stated number has no effect. It belongs here because only the rules of the assembly decide what reads a name, and the walk follows the same groups, choices, draws and bindings. It builds no form and weighs nothing, since the answer needs neither. [partConsumers.test.ts](../../../archetypes/src/executable/cases/internal/partConsumers.test.ts) asks it about parts of Archetypes.

The source meets this clause, because the readers follow from the kinds of declared fields and references, for any tree of parts, and no rule names a model or a caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only a measured guard and an axis whose option is drawn demand numerical values. A stated or single option asks for neither a seed nor a bound size. The reachability walk itself needs no form build or mass aggregation. A shape request for the same leaf is the positive control.
- Shape construction: The walk records expression inputs of shapes and active finish bodies. Mesh buffers and Compiler references stay opaque. No face or curve is sampled.
- Spatial queries: A projected port consumes its direction or station expression. The walk needs no intersection, pruning bound or hit witness.
- Coupling: [prepareModelRows.ts](../../src/internal/model-draw/prepareModelRows.ts) now supplies the same admitted nonzero terms to the draw and the dependency walk. The former raw-term scan treated a formula evaluating to zero or a rejected group count as a consumer. All remaining dimensions must be active before a row consumes any, and an input that a use binds to a reference is active like a stated one. A coordinate that narrows a ball through `rangeBy` counts as read by that ball. An open axis is drawn under the seed and the stated, passed and bound sizes of its use. These follow [bindPartTree.ts](../../../compiler/src/internal/session/part-model/bindPartTree.ts): a reference hands on its own seed underived, a seeded model gives way only to a stated seed, and the seed of the request comes first. A use without a seed derives one from the seed around it by its path, in which a copy goes by its key. `src/internal/part-model/findUnreadNames.test.ts#a use without a seed draws by its path from the seed around it, and a copy by its key` compares sixteen seeds with options that `resolveDraw` takes under seeds derived by hand, for a direct use, a nested one and two copies. `src/internal/part-model/findUnreadNames.test.ts#a row of a model reads the size that its use binds, and is left out without one` covers the bound input of a row, and `src/internal/part-model/findUnreadNames.test.ts#a control is read by each axis of a ball that it narrows` the ball. `src/internal/part-model/findUnreadNames.test.ts#a coefficient of zero and a rejected row read no more than none` compares zero terms, inadmissible counts and a coefficient without a value with the omission of the term or the row. A declared size that nothing gives a value is not handed on to a reference and makes no row active, as in [drawModel.ts](../../src/internal/model-draw/drawModel.ts). A limit bounds a value and gives none. Such a size formerly counted as given, so a size that the next model states and nobody reads was not told. `src/internal/part-model/findUnreadNames.test.ts#a size with a unit or a limit alone is not handed on and makes no row active` covers this rule, and `src/internal/part-model/findUnreadNames.test.ts#each use draws an open option from its own seed and sizes` the option of each use, with expectations written by hand.
- Numerical decisions: A whole count rejected by binding supplies zero to later guards. A guard with an unavailable ordinal remains conservatively readable. Check zero, fractional and positive counts with fresh declarations and compare exact unused-name paths. There is no geometric sign test.
- Approximation: The dependency graph uses discrete membership and propagation. Ordered selection reads every key, every value and the rank expression even for an end rank. A traversal within one expression skips a previously visited operator or function object. `src/internal/part-model/findUnreadNames.test.ts#a shared expression reads the names of the same one written out, with one visit of each node` counts N visits for a sum shared at N levels, against 2^N - 1 for the same sum written out. It also reads one shared expression in two scopes, which have different sizes of that name. `src/internal/part-model/findUnreadNames.test.ts#a rank reads every key and value, at a tie, at either end and after its return` covers ties and edits of the rank.

[findUnreadNames.test.ts](../../src/internal/part-model/findUnreadNames.test.ts) also states projection, symmetry, active variants and linear work. The source meets this clause, because the walk builds no form, each expression node is visited once per read, and its rows, options and names are compared with expectations that do not come from the walk. No run has covered the current source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[findUnreadNames.ts](../../src/internal/part-model/findUnreadNames.ts) shares the analysis of a reference between uses with equal choices and equal names passed to its declared inputs. Where the root of the model is a reference, all names passed count, because they decide which rows of the next model are active. A declared size that the root of the model states outside its draw is not told where a use replaces it. That follows the names passed, whether the use states or binds them. Formerly only a stated one counted, so the first of two uses with the same names decided the result. `src/internal/part-model/findUnreadNames.test.ts#one use that states a size and one that binds it give the same answer in both orders` fails if the order decides again. The walk shares the analysis of a copy between copies with equal choices and equal stated names, and links the values of each to the shared nodes. An analysis that met a measured guard or an open axis is not kept, because both read the values of one use, and the axis its seed too. An analysis that met a reference into a model around it is not kept either, because the names passed there count as read only inside that model. It was formerly kept, so the first of two models that refer to each other decided the result. `src/internal/part-model/findUnreadNames.test.ts#two models that refer to each other give the same answer in both orders` covers this pair, and `src/internal/part-model/findUnreadNames.test.ts#copies share a visit where they state the same names, and each value is told at its copy` the shared visit of copies. Uses whose analysis is not kept are visited one by one, so their number of visits grows with the uses and with the uses of what contains them. For models that all refer to each other it grows with the number of their orders. Binding refuses such a tree. The places of a declaration visited more than once are compared at the end: a size, control or joint is told once, and only if no visit found a reader or a driver for it.

Bound quantities are lazy within an occurrence. [createPartGroupReader.ts](../../src/internal/part-model/createPartGroupReader.ts) shares child expansion within this walk. Count one resolution for a repeated unconditional reference and separate selections where a guard or an open axis depends on the use. Compare edit and undo results and ordered findings with a fresh walk. Shared calculations across a guard draw and the metadata walk remain unmeasured.

For E edges to D names the walk makes at most D raw reads. `src/internal/part-model/findUnreadNames.test.ts#models that share one model visit it once, name what a written-out tree names and follow an edit back` counts the visits of the body of a model that two others use. It expects one visit, two where a guard depends on the use, and two for the same tree written out, while each name is resolved once in the first two trees. The shared and the written-out tree name the same sizes. After an edit of the shared model both name one size more, and after its reversal the walk answers as at first.

The source meets this clause, because every table belongs to one call, no analysis that depends on a use is shared, and a query builds no geometry, so an edit of appearance or mass has none to repeat. No run has covered the current source.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.buildForms

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[roundPathCorners.ts](../../src/internal/model-form/roundPathCorners.ts) checks adjacent tangent trims by the exact sign of their difference from the segment length. The existing chord deviation and angular limit govern subdivision. Shared tangent points appear once. [loftOrdering.ts](../../src/internal/model-form/loftOrdering.ts) supplies the same stable permutation to [orderLoft.ts](../../src/internal/model-form/orderLoft.ts) and [orderDrawingLoop.ts](../../src/internal/model-form/orderDrawingLoop.ts). The sorted indices are compacted in place. Equal positions keep their first enabled entry and each retained position must exceed the previous one. Testing only for inequality formerly admitted a key with no order. [orderLoft.test.ts](../../src/internal/model-form/orderLoft.test.ts) checks the invalid key, mismatched counts and implicit corners, compares a scrambled solid, wall and bore with their explicit forms and checks the named drawing corners. [loftSection.ts](../../src/internal/model-form/loftSection.ts) offsets each sampled ring. [splitLoftFloor.ts](../../src/internal/model-form/splitLoftFloor.ts) cuts the inner and outer walls at the same level after subdivision, in either direction of strictly ordered sections. [loftForms.ts](../../src/internal/model-form/loftForms.ts) fills only the inside below the cut. [loftFloor.test.ts](../../src/internal/model-form/loftFloor.test.ts) checks volume, centroid, inertia trace and directed edges. [recessedLoft.test.ts](../../src/internal/model-form/recessedLoft.test.ts) uses independent section integrals. A drawn plant strip in [bladeForm.ts](../../src/internal/model-vegetation/bladeForm.ts) shares bend and twist across shoulders and midrib and contributes no mass or collider.

A direct cross product can vanish for a triangle with legs of length 2^-540. [meshForm.ts](../../src/internal/model-form/meshForm.ts) now asks [hasTriangleArea.ts](../../src/internal/triangle-geometry/hasTriangleArea.ts) for certified projection signs and rejects repeated vertex indices before that work. Geometry needs independent determinations for exact degeneracy, cancellation and tiny nonzero area.

[modelForms.ts](../../src/internal/model-form/modelForms.ts) produces local forms and findings for a bound shape. [extrusionRings.ts](../../src/internal/model-form/extrusionRings.ts) passes rectangular holes to [rectangularHoles.ts](../../src/internal/model-form/rectangularHoles.ts) for a union boundary. [pathPoints.ts](../../src/internal/model-form/pathPoints.ts) separates open windings from fixed-end bends. [linearForms.ts](../../src/internal/model-form/linearForms.ts) draws the resulting chords, independently of any repeated copies. [MODEL_SHAPE_FIELD.ts](../../src/internal/model-fields/MODEL_SHAPE_FIELD.ts) supplies the binding fields. A strut cast, an extrusion with crossing openings and a wound bar use different geometry through this entry. The prior public cast control does not cover the new paths.

The caller states a shape and whether it needs solids. `modelForms` selects by the type of the shape alone and gives local forms, or a finding for the four types that need other parts. The Compiler asks for parts in [registerPartModelQueries.ts](../../../compiler/src/internal/session/part-model/registerPartModelQueries.ts), [installModel.ts](../../src/internal/model-runtime/installModel.ts) registers the same function for whole models, and [assembleSceneModel.ts](../../src/internal/model-runtime/assembleSceneModel.ts) calls it for supplied scenes. No motion, contact or simulation enters.

[extrudedForms.ts](../../src/internal/model-form/extrudedForms.ts) formerly bound a side to its keyed segment within a fixed 1e-7 m, so on an outline of that size every side took the first segment. The distance now follows the reach of the outline. The edges are those of the outline itself, because it drops the first point of an arc that misses the end before it. [sampleKeyedChain.ts](../../src/internal/keyed-segments/sampleKeyedChain.ts), which samples the outline, formerly took every length of at most 1e-12 m for zero. It now follows the reach too. `src/internal/keyed-segments/sampleKeyedChain.test.ts#an outline of 1e-7 m and one of 1 km keep their points and name the segment of every side` checks all five corners and every face group at three sizes, including an arc whose start misses by a tenth of a side.

For this clause `modelForms.ts`, `extrudedForms.ts`, `sampleKeyedChain.ts`, `prismCell.ts` and `mergeConvexPolygons.ts` were read in full. The other sources in `src/internal/model-form` were searched for numeric limits and for names of objects and bodies. The limits are shares, roundings scaled by the reach, series and iteration limits, the 20 degree turn and the drawing deviation of a round line, and a cap on the number of cells. No name of an object or body occurs. [weighedExtrusion.ts](../../src/internal/model-form/weighedExtrusion.ts) formerly compared the cubic term of a volume with the other terms or with 1, whichever was greater, so the term vanished on a small section. It now compares the terms with each other alone. `src/internal/model-form/coursedForms.test.ts#a small tapered section on a bend grows to the same size as the one stated in full` recovered 1.0009342288702423 m for 1 m. A fixed diagonal across a twisted side cut off part of the convex cell. For a single convex outline with such sides the volume now comes from the faces of its hull. The test also scales all lengths by 2⁻²⁰.

The source meets this clause. Part assembly, whole models and supplied scenes state different shapes and read the same forms. The focused keyed and coursed outlines passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The physical flag selects solid requirements. Supplied pattern operands avoid rebuilding the enclosing and element forms. Count omitted operand builds against the same pattern with raw operands, and distinguish local volume from model mass aggregation.
- Shape construction: Overlapping openings remove their union once and shared interior sides disappear. [helixPoints.ts](../../src/internal/model-form/helixPoints.ts) uses the first point as the axis origin, samples signed turns about +Y and appends an optional straight endpoint. [linearForms.ts](../../src/internal/model-form/linearForms.ts) takes the taper at each chord's far end, with the declared radius at the last chord and continuation.
- Spatial queries: [resolvedEnd.ts](../../src/internal/model-form/resolvedEnd.ts) sends a local cast through [modelAnchor.ts](../../src/internal/model-runtime/modelAnchor.ts). A plain offset avoids the ray. A missed plane or an external stop yields a range finding. Check the hit and rail offset in the stop frame.
- Coupling: The winding has no unknown stations after resolution and turns are fixed. Fixed-end paths use their two resolved ends. A helix combined with a closed or fixed-end path is refused before construction.
- Numerical decisions: The winding count is the nearest whole value of absolute turns times segments per turn, at least one, limited by `MAX_COIL_BARS` including the continuation. The start angle is reduced before adding phase. [betweenForm.ts](../../src/internal/model-form/betweenForm.ts) uses a bounded midpoint. Verify boundary counts, both turn signs, rejected profiles and union topology independently. Only a tube asks for rising stations. [radialForms.ts](../../src/internal/model-form/radialForms.ts) tells each one that does not lie above the one before it at its own index and height, and builds the tube in order of height. A ring profile may return down its bore, and a loft may descend or follow any path. `src/internal/model-form/modelForms.test.ts#each tube station that does not rise is told at its own index, and the column between the ends is kept` states the wrong indices and the volume by hand. `src/internal/model-form/modelForms.test.ts#a profile that returns down its bore and a loft that descends or turns back have no order to break` fails if either gets such a rule.
- Approximation: Chord sampling follows the declared resolution. Compare radial and height error with the generating law after placement. The final station uses the declared turns directly. Endpoint agreement alone leaves the maximum between-station error unproved.

A walled strut whose inclined rail ends at `x = 0.25` previously had midpoint `x = 0.125` because its cast endpoint lost the rail offset. [resolvedEnd.test.ts](../../src/internal/model-form/resolvedEnd.test.ts) checks the corrected midpoint, the foot at `y = 0.125`, a rotated stop with reach, and rejection of missed and external stops. Two controls failed on an earlier working tree. The selection with [placeModel.test.ts](../../src/internal/model-runtime/placeModel.test.ts) passed five cases. An earlier working tree passed all 59 tests in seven files, including both the complete public Model suite and [resolvedEnd.test.ts](../../src/internal/model-form/resolvedEnd.test.ts). The public cast case compares the complete ordered error array for a missed plane and for an external stop. Both give a null result and a single `model.form` range error for the strut with distinct reasons, empty paths and matching repair instructions. Restoring the rotated local stop after each refusal restores the entire successful result.

[rectangularHoles.test.ts](../../src/internal/model-form/rectangularHoles.test.ts) checks overlapping openings and point junctions. [helixPoints.test.ts](../../src/internal/model-form/helixPoints.test.ts) specifies partial turns, taper, an outlet and a remote axis.

- `src/internal/model-form/helixPoints.test.ts#every chord of a winding stays by its law as closely as the stated resolution allows` compares 17 places on each chord with the winding itself, at three shapes and three resolutions. The distance must reach the height of the arc and may not exceed an eighth of the radius times the squared step.
- `src/internal/model-form/meshForm.test.ts#keeps exactly the faces whose integer determinant is not zero` compares the kept faces and their findings with integer determinants of 1, -1 and 0, at three scales and in three planes. Plain products round some of these faces to zero.
- `src/internal/model-form/roundSegments.test.ts#a hoop takes no more bars than its size and error need, where halving its quarters takes more` bounds the bars of four hoops by their radius and the deviation of 1 mm, and halving at the same deviation exceeds the sum.
- `src/internal/model-form/modelForms.test.ts#a round shape that states no count follows its surface within a millimetre` bounds the volumes of a tube, an ellipsoid, an oval and an extrusion from both sides.
- `src/internal/model-form/modelForms.test.ts#Reuse bent prism hulls and rotationally equivalent sector data` bounds the readings of corners at 8 and 16 prisms, which one hull more for each face exceeds.

The source meets this clause, because a count that the author states is followed as it is, a count that it leaves open is the least for the deviation, and the signs of areas are exact. The selected keyed outline and tapered volume controls passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[pathPoints.ts](../../src/internal/model-form/pathPoints.ts) computes the winding once per build and [linearForms.ts](../../src/internal/model-form/linearForms.ts) consumes neighboring points. A winding of N chords needs N + 1 sampled points versus 2N independently computed endpoints. [assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) keys requests by bound content through [prepareFormIdentity.ts](../../src/internal/part-model/prepareFormIdentity.ts). Changing taper must change bar radii even when stations agree.

- `src/internal/part-model/drawPartForm.test.ts#an edited hole, taper or support builds its own form alone, and its return builds none` counts one build for each edit of three shapes and none for the return. Every model equals one that is assembled without the kept forms, and the larger hole takes the mass of its prism away.
- `src/internal/part-model/drawPartForm.test.ts#a caller that keeps forms and drawings gets the same model, builds each once and has them unchanged` counts three builds for five bodies, also where a shape is refused.
- `src/model/AutoMovieGeometryModel.test.ts#buildForms preserves ordered findings when a local cast misses or needs another part` restores the whole result after each refusal.

For F supplied triangles the index test avoids projection predicates on every triple with repeated indices. Measure fast and exact decisions independently, with an integer determinant oracle and original source ordinals. The public [reshape alias](../../src/model/AutoMovieGeometryModel.ts#L90) forwards to [modelReshape.ts](../../src/internal/model-runtime/modelReshape.ts). It compares ordered part and site IDs, triangle indices and the domain and point labels returned by [resolveMeshPhysicalVertices.ts](../../src/internal/mesh-topology/physicalMeshPartition/resolveMeshPhysicalVertices.ts). A reordered source table retains its meaning. Unkeyed vertices correspond by render row. Each target maps positions through the target scale and relative rigid frame into the inverse base scale. Normals take the inverse transpose. A singular frame or change in winding cannot share the base triangles.

[prepareMorphSite.ts](../../src/internal/model-runtime/prepareMorphSite.ts) prepares adjacent legs, carrier and surface compatibility, frame rotations and XZ support hulls once. Reading a leg selects its endpoint or interpolates the frame, sizes, outline, support and point, line or patch contact with its own frame. Repeated reads need the weight vector and selected site data but no source welds or hull construction. The [pot control](../../src/internal/model-runtime/modelReshape.test.ts#L25) reconstructs height and radius from vertex deltas and compares the lip and width at 0, 0.5, 1, 1.5 and 2 within 1e-12. It also exercises mass, vertex count and site refusals.

- `src/internal/model-runtime/modelReshape.test.ts#a target drawn in the frame of the first shape stands where the later one does, with its normals` turns two tetrahedra by the formula of Rodrigues under uneven scales, also reflected, and takes each normal from the drawn face.
- `src/internal/model-runtime/modelReshape.test.ts#a table of source points in another order names the same points` compares the targets of two orders and refuses points that trade their names.
- `src/internal/model-runtime/modelReshape.test.ts#a footprint passes corner to corner, whatever the order and the scale of its frame` states the footprint halfway by hand.

The source meets this clause, because a form depends on its bound shape alone, the caller keeps it under that shape, and one assembly asks for each shape once. The focused controls for repeated sections and weighed extrusion passed.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.drawForm

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[drawForm](../../src/model/AutoMovieGeometryModel.ts) draws a single bound local surface via [drawPartForm.ts](../../src/internal/part-model/drawPartForm.ts), [modelSurface.ts](../../src/internal/model-runtime/modelSurface.ts), [drawSurface.ts](../../src/internal/model-runtime/drawSurface.ts) and [modelDrawingMesh.ts](../../src/internal/model-form/modelDrawingMesh.ts). The Compiler's [drawing query](../../../compiler/src/internal/session/part-model/registerPartModelQueries.ts) requests this product alone, and [realizePartAppearance.ts](../../src/internal/part-model/realizePartAppearance.ts) uses the same function where a caller supplies none. Finishes and truncations also need support geometry and follow separate paths.

One entry draws a loft, a bevelled block, a padded block, a tube, a revolved profile, a sweep, a stated mesh and groups of them from their own dimensions. The number of segments follows from the drawn deviation and the radius, and the limits on an inset, a rim or a setback follow from the sides that they must fit. One work budget holds for every form. No branch names a model, a body part or a caller. The operation returns a rigid mesh in its own frame and reads no motion.

The source meets this clause, because a query for one drawing and the appearance of whole parts read the same operation with unrelated surfaces. The direct and nested drawing refusals passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One direct request asks for one drawing. No part assembly, collision shape or inertia product is needed. Low detail bypasses the request at the caller.
- Shape construction: Each form is one closed surface from its own dimensions. A bend takes rows only along its turn, and a straight length takes one. A drawing without a closed outward surface is refused.
- Spatial queries: There is no search over installed parts.
- Coupling: The drawing owns local geometry. A loft passes its stations to the frame construction through [prepareLoftForm.ts](../../src/internal/section-form/prepareLoftForm.ts), so a curved axis is judged where sections stand. All its refusals are told together and its warnings reach the caller. [frameLoftAxis.ts](../../src/internal/section-form/frameLoftAxis.ts) states their places from the loft, under `$input.axis`, where they formerly named fields of the axis as fields of the loft. The direct and nested refusals in `src/internal/part-model/drawPartForm.test.ts#a refusal names its place in the form, alone and in a group of groups` reached those paths. The assembly control now requests both details. Low detail skips the replacement. High detail returns the two hops through the drawing and its unnamed group and the local path of the second body. [drawSurface.ts](../../src/internal/model-runtime/drawSurface.ts) forwards warnings from the mesh generator even if drawing throws. [ModelIssues.ts](../../src/internal/model-runtime/ModelIssues.ts) applies the occurrence path later.
- Numerical decisions: Dimensions are compared as stated. A pipe allows a direction the rounding of its unit length alone. An impossible inset, rim, setback or outline gets its reason.
- Approximation: A face lies within [DRAWN_DEVIATION.ts](../../src/internal/drawn-deviation/DRAWN_DEVIATION.ts), 1 mm, of its round form, and two faces turn by 20 degrees at most. Where a surface is round in two directions, what the two sets of edges miss adds up, so each gets half.

The turned drawing was the only form that gave the whole deviation to both directions, so a ring with a round section could lie nearly 2 mm off. [turnMeridian.ts](../../src/internal/model-form/turnMeridian.ts) and the turned finish in [finishTurned.ts](../../src/internal/drawing-finish/finishTurned.ts) now halve it where the meridian has an arc without a count of its own. The arc of a mitred path is the points that [IAutoMovieSweepSpine.ts](../../../interface/src/geometry/sweep/IAutoMovieSweepSpine.ts) samples from it, and the walls follow the straight lengths between them.

[modelDrawingMesh.ts](../../src/internal/model-form/modelDrawingMesh.ts) refuses a drawing of more than a million cells, by its stated rows and corners before it is made and by its vertices and faces after. The estimate for a curved axis only refuses earlier. A loft has at most 256 rows between two marks and 64 columns between two knots, so its work is bounded by the input in any case.

- `src/internal/part-model/drawPartForm.test.ts#a bent tube lies within the deviation of its round at each size and in each reflection, with the fewest edges` compares every face and normal with the round at three sizes and in four reflections. It counts the faces of the fewest edges by formula and fails if the straight lengths are divided like the bend.
- `src/internal/part-model/drawPartForm.test.ts#a turned ring lies within the deviation although its section and its turn both miss their rounds` fails if either direction takes the whole deviation.
- `src/internal/sweep-form/meshSweep.test.ts#draws a ring of a circle on a circle within the stated deviation` does the same for a sweep, and `src/internal/section-form/meshSections.test.ts#a bore leaves the ring between two rounds, within the deviation of both` compares the volume of a loft.
- `src/internal/model-form/sketchDrawing.test.ts#sketch drawing offsets every padded rim through a zero corner without a radius floor` and `src/internal/model-form/sketchDrawing.test.ts#sketch drawing rejects impossible rims, directions, runs and bend radii` compare padded blocks with their rims and state the refusals.

The source meets this clause, because each form is drawn alone, its error is bounded by a stated length and its number of edges follows from that length. The focused refusal and axis controls passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A direct call keeps nothing for the next one. Within a group, [modelDrawingMesh.ts](../../src/internal/model-form/modelDrawingMesh.ts) draws a form that several bodies share once and tells its warnings at each body. The input holds no material and no mass, so an edit of those does not reach this operation. A caller that keeps drawings can pass them to [realizePartAppearance.ts](../../src/internal/part-model/realizePartAppearance.ts), which asks once for each distinct form.

- `src/internal/part-model/drawPartForm.test.ts#a group draws the form that its bodies share once` counts the reads of one form for 8 and 16 bodies against separate equal forms, which need 8 and 16 times as many, and compares both groups.
- `src/internal/part-model/drawPartForm.test.ts#a drawing that is changed and set back equals a fresh one, with its warnings` repeats a bent tube and a sweep that warns after a change of size, and fails if an answer or an input is altered.
- `src/internal/sweep-form/meshSweep.test.ts#a group repeats duplicate spine findings for each use of one form` states the path of each repeated warning.

The source meets this clause, because equal bodies share one drawing in a call and no call depends on an earlier one. No run has covered the current source.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.layLine

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[layLine](../../src/model/AutoMovieGeometryModel.ts) takes the stops of a line, its length, a tolerance and the free stretches that hang. It returns the tight length and the contacts and free stretches in order. [layCourse.ts](../../src/internal/model-lines/layCourse.ts) lays the line, and [joinCourse.ts](../../src/internal/model-lines/joinCourse.ts) states the result.

Kinematics reads the contacts, the lengths and the directions in [modelCords.ts](../../../kinematics/src/internal/rig-making/modelCords.ts) to divide a cord. The drawing in [layLine.ts](../../src/internal/model-lines/layLine.ts) reads the same course for its points. A stop is a point, a ball or a cylinder with a radius, so a cord over a pulley and a cable between two posts follow one rule. No branch names a model or a caller.

A stretch hangs as a catenary at rest. Kinematics moves the cord, and Physics simulates it. The source meets this clause, because a cord that is divided into links and a line that is drawn read one course at rest. The selected course and drawing cases passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The course needs no points of a drawing, no section and no mass. [hangSpan.ts](../../src/internal/model-lines/hangSpan.ts) draws the points of a stretch only when they are read. The course reads them only where it tests a body that the tight line left free.
- Shape construction: Applied. A contact is an arc with a constant pitch, stated by its turn, radius and length. The operation creates no faces.
- Spatial queries: Reviewed. The order of the bodies is declared, so there is no search among them. A body that the tight line leaves free is tested against the hanging curve of its stretch.
- Coupling: Applied. One body between two points has a closed answer. Bodies in a row are laid in turn until the tight length stands to rounding. Where a stretch has a round body at both ends, the two places where it leaves them depend on each other. [extendContact.ts](../../src/internal/model-lines/extendContact.ts) uses the entering tangent to continue a great circle or a helix. Inferring the pitch from the moving end had split one contact on a cylinder into two. [relayContacts.ts](../../src/internal/model-lines/relayContacts.ts) lays the arcs again towards them, and the stretches take what is left of the length. A round counts only if it at least halves the bend that remains, which bounds the number of rounds. Bodies with parallel axes have no bend and get no round. [hangBetween.ts](../../src/internal/model-lines/hangBetween.ts) updates one place after the other and stops where [departuresWithin.ts](../../src/internal/model-lines/departuresWithin.ts) shows that an exact pair lies within a sixteenth of the tolerance of both, along the arcs. An arc along the line spends what the line loses and leaves the curve as it is, so each end acts on the other only by the angle between its arc and the line. Closed bounds of the catenary over the whole box of possible places then show that the tangency changes its sign in it at both ends. Where the bound fails and the moves no longer shrink, or after 24 updates, the stretch gets `contact` as unmet. This happens where the slack is so small that the curve is nearly straight over the box, and where an arc and the line meet at a wide angle.
- Numerical decisions: Reviewed. A body that the tight line leaves free is held where the chords of the hanging curve enter it. A chord lies within the tolerance of its curve, so a curve that enters by more than the tolerance is always held, and one that clears by more never is. In between, either answer stands. Whether the line needs an arc at a held place is told by the sign of a binary64 residual. Around zero that arc has no length, so the sign needs no exact predicate.
- Approximation: Applied. Each place where the line leaves a body takes a sixteenth of the tolerance and the chords take the other seven eighths. With a round body at one end only, the bracket of its search holds the place within half of that share. Arcs that follow each other on one body may meet at an angle. [cornerMiss.ts](../../src/internal/model-lines/cornerMiss.ts) measures how far all of them lie from the shortest way between their outer ends, in closed form. That way is a straight line on the unrolled side of a cylinder and a great circle on a sphere. The course is laid again until the measure is at most a sixteenth of the tolerance. A guide that only the hanging line meets slides sideways under the same rule in [slideContact.ts](../../src/internal/model-lines/slideContact.ts). A stretch beside a greater bend has `contact` as unmet. [joinCourse.ts](../../src/internal/model-lines/joinCourse.ts) keeps arcs apart whose directions differ by more than `1e-9`.

A point of tangency divides the two free stretches even when its arc has zero length. Treating it as clear gave slack to the last stretch and moved the end tangent. `src/internal/model-lines/layLine.test.ts#a tangent divides two stretches at its point of contact and a positive gap leaves one` compares contact with a gap of one representable step. `src/internal/model-lines/layLine.test.ts#hangs twice over a chain of three supports, whose middle one carries both runs` checks the four places of departure, both low points and both end directions at two scales and in both headings.

The bend was formerly read at each corner alone, as the shorter arc times the difference of the directions. On a sphere that number is too small where the arcs together near half a turn. Between two long arcs a very short one hid the bend altogether, since neither of its corners shows more than its length.

- `src/internal/model-lines/layCourse.test.ts#a line leaves two unequal supports where one catenary touches both` starts from a catenary and puts two supports of unequal radii under it, so both places are known without a solve. Each departure lies within a sixteenth of three tolerances, on balls and cylinders, in two headings and both orders.
- `src/internal/model-lines/departuresWithin.test.ts#a pair of places passes only while the exact one lies within the reach of both` moves both places off those exact ones. The bound must refuse each pair of which one lies outside the reach, and accept the exact pair.
- `src/internal/model-lines/cornerMiss.test.ts#arcs on a ball miss the great circle of their outer ends by what dense readings find`, `src/internal/model-lines/cornerMiss.test.ts#two equal arcs on a ball rise over the great circle as a right triangle does` and `src/internal/model-lines/cornerMiss.test.ts#arcs on a cylinder miss the straight way over its unrolled side` compare the measure with dense readings and with the heights of triangles. They fail with the former number, near half a turn and at a short arc between two long ones.
- `src/internal/model-lines/layCourse.test.ts#the arcs on a support stay within the tolerance of the shortest way over it` lays lines over cylinders at an angle, balls, a chain of three and guides that only the hanging line meets. It works the bend out again from the places of the contacts and adds up the length. At the original position the first sphere lies more than its radius off the chord in plan. The two clearance cases check every edge there and require no arc. Two more place the spheres under the chord and require contact.
- `src/internal/model-lines/layCourse.test.ts#a course draws no point, and its supports are prepared alike for every tolerance` counts no drawn stretch for a course. The drawing of the same line rounds a number of chords for each of its three stretches and holds over a hundred points for each piece of the course.
- [layLine.test.ts](../../src/internal/model-lines/layLine.test.ts) states tight ways, helices, crown departures and chord errors in closed form, and bounds the readings of a search below those of plain halving.

The source meets this clause, because every place and bend of a course is within its share of the tolerance or is told as unmet, and nothing is drawn for it. The focused departure, tangent, contact and clearance cases passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A call keeps nothing for the next one. [tautLine.ts](../../src/internal/model-lines/tautLine.ts) lays a single body between two points once. Bodies in a row are laid again in a round only where a place beside them has changed, and otherwise keep what they were laid with. [prepareHangingContact.ts](../../src/internal/model-lines/prepareHangingContact.ts) prepares the support at each end of a stretch once for all updates of the two departures. The catenary that the bound on both departures reads is the one that is returned, so it is solved once where the first check holds. Another round for a bend prepares it again, since the place has moved. The drawing and the cord each lay their own course, because they run in different requests.

- `src/internal/model-lines/layCourse.test.ts#a course draws no point, and its supports are prepared alike for every tolerance` counts readings of two supports. A finer tolerance takes more updates, each of which reads the radius. The place of a support is read equally often, because only its preparation needs it. Preparing in each update would read it more often with each of them.
- [layLine.test.ts](../../src/internal/model-lines/layLine.test.ts) allows six readings of a place for two supports, where the former search took over 40. It lays one drum in a single sweep and passes 24 missed ones in linear work.
- `src/internal/model-lines/layCourse.test.ts#an edited length and its return lay the course of a fresh call` compares a longer line, and the return to the first length, with stops that are built anew.

The source meets this clause, because each support is prepared once for all updates that share its place and nothing outlives the call. The selected support preparation and edit controls passed.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.resolveDraw

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[modelArithmetic.ts](../../src/internal/model-draw/modelArithmetic.ts) preserves the ordinary quotient in the draw's measure map. A ratio, rank, dimensionless function or exponent can read a bare literal in the unit of the other operand. Named operands follow exponent subtraction in [combineModelUnits.ts](../../src/internal/model-draw/combineModelUnits.ts). [MODEL_UNIT_EXPONENTS.ts](../../src/internal/model-draw/MODEL_UNIT_EXPONENTS.ts) distinguishes seconds from metres per second.

A coefficient called `__proto__` formerly disappeared on assignment to an ordinary object. [prepareModelRows.ts](../../src/internal/model-draw/prepareModelRows.ts) now stores terms and their error bounds in separate dictionaries without inherited entries.

[drawModel.ts](../../src/internal/model-draw/drawModel.ts) combines carrier measurements, selected options, fixed dimensions, bands, limits and laws. A part draw records the selected axis when it supplies a figure. This lets insertion qualify the figure and its axis together even when two axes share an option name. A flat draw retains the option name. Either path cites the same option on a conflicting override and keeps a law's stated source. [prepareModelRows.ts](../../src/internal/model-draw/prepareModelRows.ts) resolves constant coefficients and both bounds before any narrowing. A rejected prerequisite skips its row. A failed bound gets its own constraints index and side, while independent rows remain available.

The Compiler resolves the draw of a part occurrence in [resolvePartDraw.ts](../../../compiler/src/internal/session/part-model/resolvePartDraw.ts). [installModel.ts](../../src/internal/model-runtime/installModel.ts), [bindPartSpaceQuantities.ts](../../src/internal/part-model/bindPartSpaceQuantities.ts) and [findUnreadNames.ts](../../src/internal/part-model/findUnreadNames.ts) resolve those of models, spaces and guards by the same function. Every size, unit, band, limit and law comes from the draw. The remaining constants bound rounding or are the stations and the accuracy that a solve declares. No branch names a size, a family or a caller. The result is numbers, provenance and findings, without a shape or a motion.

The source meets this clause, because parts, models, spaces and guards resolve different sizes through one draw.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only dimension values, provenance and findings are requested. No shape or mass callback belongs in this path. Skipped rows read no coefficients or bounds.
- Shape construction: A band describes dimensions, with no face generation or trimming.
- Spatial queries: There are no geometric candidates or witnesses. The row index limits work to participating dimensions.
- Coupling: Prepared rows restrict independent bands through [constrainDraw.ts](../../src/internal/model-draw/constrainDraw.ts). Rows with derived terms check final values. Known dimensions stay fixed. The prepared nonzero entries and rounding errors serve both narrowing and final checks. [chooseModelOptions.ts](../../src/internal/model-draw/chooseModelOptions.ts) judges an option by the sizes that it and the axes coupled to it can touch. Without a seed, a stated size that an earlier or an independent axis cannot meet no longer refuses every strict option here. With a seed it still counts, so the draw then takes from all options that a relaxed draw admits. Two suppliers of one size, a missed limit and a size without a reader refuse in both cases.
- Numerical decisions: Applied. [modelArithmetic.ts](../../src/internal/model-draw/modelArithmetic.ts) carries operand and operation error in the result unit. Products include the product of both uncertainties. Division uses the smaller denominator magnitude. On a positive base the logarithm of a power is bilinear in log base and exponent, so the corner values bound the rectangle. Fixed integer powers also consider zero. An unbounded propagated error cannot silently become zero. [modelBand.ts](../../src/internal/model-draw/modelBand.ts) and [limitMinimum.ts](../../src/internal/model-draw/limitMinimum.ts) keep the error of an end that a formula gives. [closeModelRange.ts](../../src/internal/model-draw/closeModelRange.ts) ends a count at the whole number that this error reaches and makes one value of two ends that only rounding has crossed. [leavesModelRange.ts](../../src/internal/model-draw/leavesModelRange.ts) lets a stated size leave its band only by more than that error. A literal end has no error, so nothing is allowed there. A size that rounding alone holds off an excluded bound lies on it.
- Approximation: Applied. [modelFunction.ts](../../src/internal/model-draw/modelFunction.ts) rationalizes the lower square-root difference using the sum of both roots. For an interval reaching zero, the square root of its error bounds the change. Inverse sine and cosine compare excess beyond one with the supplied error before clamping, then read outward endpoints. An out-of-domain literal has no such allowance. Logarithm requires a positive lower argument and tangent uses the addition formula up to its pole. [modelSolve.ts](../../src/internal/model-draw/modelSolve.ts) collapses an inverted bracket only inside the intersection of its two error intervals, by the [meetingPoint.ts](../../src/internal/model-draw/meetingPoint.ts) that a band uses. An exact end remains fixed. The original measure and target still determine the residual and the finding.

[prepareModelRows.ts](../../src/internal/model-draw/prepareModelRows.ts) retains sorted nonzero terms, bound errors and coefficient errors. [drawModel.ts](../../src/internal/model-draw/drawModel.ts) validates long rows while preparing suffix extrema, indexes each selected coefficient with its position, and advances the prefix using actual earlier choices. For K terms, preparation after extraction visits at most K entries for the suffix, K for indexing and K − 1 for the advancing prefix. This is at most 23 and 47 visits for eight and sixteen terms, compared with 56 and 240 other terms read by separate scans. [constrainDraw.ts](../../src/internal/model-draw/constrainDraw.ts) keeps direct short rows and can spend another K visits per cancellation or overflowing absolute sum to recover the ordered calculation. The final declaration-order check is separate.

The row check includes the product magnitudes, operand errors and bound error. For a closed end the neighboring integer or clipped endpoint is checked in the row's units before it is discarded. A negative coefficient exchanges the two sides. For an open end the error must fit strictly inside the limit. A trial moves inward by the estimated error divided by coefficient magnitude. Bisection between a rejected and accepted value stops at adjacent binary64 values, then a whole band rounds toward its interior. These probes reuse the sums. [roundedSum.ts](../../src/internal/model-draw/roundedSum.ts) supplies the final check on the selected terms.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[prepareModelRows.ts](../../src/internal/model-draw/prepareModelRows.ts) shares successful expression nodes within a draw. With K references to the same B-node constant tree, at most B object nodes need computation plus K lookups, versus K times B evaluations without sharing. A failed node is retried for each diagnostic path. Neither values nor failures persist across draws, so an edit has nothing to invalidate.

[prepareModelBands.ts](../../src/internal/model-draw/prepareModelBands.ts) resolves each declared band and narrowing once for the choice of options and for the sampling after it. [chooseModelOptions.ts](../../src/internal/model-draw/chooseModelOptions.ts) keeps the verdict of a size whose suppliers have settled and judges it again only when a chosen option supplies it. A trial visits the sizes that its own options touch and the few that were settled with a fault. A size settled without one is not visited, so S settled axes add no visit to a later trial, instead of one for each of their sizes. A conflict that no option of the next axis can touch ends the search of that axis. Combinations of earlier axes are never tried again.

[modelSolve.ts](../../src/internal/model-draw/modelSolve.ts) reads each station of a bracket once within one solve. It reads the stations in order and ends at the first exact one, or at the first change of sign that closes within the accuracy of the measures read so far, so the stations after it are not measured. A jump or a crossing that only the whole bracket accepts reads all of them. An arc of an outline that does not read the sought size is measured by [outlineLength.ts](../../src/internal/model-draw/outlineLength.ts) at the first measure and kept until the solve ends.

The source meets this clause, because one draw computes each shared node, range, option table and row once, one solve reads each station and fixed arc once, and nothing is kept for the next.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.holdsChoice

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[holdsChoice](../../src/model/AutoMovieGeometryModel.ts) reads selected option names through [holdsChoice.ts](../../src/internal/family/holdsChoice.ts). [visitCountedGroups.ts](../../src/internal/model-runtime/visitCountedGroups.ts) and [bindModel.ts](../../src/internal/model-runtime/bindModel.ts) leave an unselected group's enabled expression and body unread. The fault callback supplies the producer and source location.

The Compiler guards part uses with it in [bindPartTree.ts](../../../compiler/src/internal/session/part-model/bindPartTree.ts). Geometry guards model groups, environment entries in [readEnvironmentSource.ts](../../src/internal/environment-runtime/readEnvironmentSource.ts) and part layers in [resolvePartLayers.ts](../../src/internal/part-model/resolvePartLayers.ts). It compares declared axis and option names alone, has no threshold and names no caller. It builds no shape and reads no motion.

The source meets this clause, because uses, groups, entries and layers state unrelated axes and read one answer. No test has run on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. An absent condition holds before anything is read, and one test makes no map. No shape or mass is requested or built.
- Shape construction: Reviewed, not applicable. The answer is a boolean and has no faces.
- Spatial queries: Reviewed, not applicable. Names select the branch, and there is no distance or tree.
- Coupling: Reviewed and applied. All tests must admit the chosen option. Tests of one axis intersect their options, so a conjunction that no option meets has its own finding.
- Numerical decisions: Reviewed, not applicable. Names are compared exactly, without a number or a sign.
- Approximation: Reviewed, not applicable. Nothing is approximated.

Every test of a list is visited, so a fault is told in declaration order also after an earlier test has failed. `src/internal/family/holdsChoice.test.ts#every fault of a list is told in its order, also after a test that does not hold` states missing axes, disjoint options and an empty list with their paths, and fails if the visit stops early. `src/internal/family/holdsChoice.test.ts#two tests of one axis hold for the options that both name` states the intersection by hand. `src/internal/family/holdsChoice.test.ts#an axis tested once reads its options up to the chosen one, however many there are` expects one read for each axis at 4 and 8 axes. Tests that repeat one axis read their whole lists and exceed that bound. No run has covered these cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A first test on an axis uses its original option list. Only subsequent tests filter it. For D distinct axes among T valid tests [holdsChoice.ts](../../src/internal/family/holdsChoice.ts) makes T minus D intersections instead of T. A single test allocates no map, and an absent condition returns before anything is read. The map lives for one call, so an edited or restored selection has nothing to invalidate. The operation builds no geometry.

Both cases of `src/internal/family/holdsChoice.test.ts` that change the chosen option set it back and expect the first answer again. `src/internal/model-runtime/visitCountedGroups.test.ts#a rejected group is left unread, and selected places alone are visited however many members there are` expects zero reads of the nested condition and body where the choice rejects them. No run has covered these cases.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.evaluatePartExpression

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[modelArithmetic.ts](../../src/internal/model-draw/modelArithmetic.ts) can use a literal in its partner's unit on either side of division where a ratio is required. The same quotient in another receiving field retains its scaled measure. [modelArithmetic.test.ts](../../src/internal/model-draw/modelArithmetic.test.ts) checks one quantity read across both projections, incompatible named units and zero divisors.

[AutoMovieGeometryModel.ts](../../src/model/AutoMovieGeometryModel.ts) wraps [evaluatePartExpression.ts](../../src/internal/part-model/evaluatePartExpression.ts) in `modelResult` at `model.bind`. A literal returns directly. Bound quantities read own entries from the supplied dictionaries. [modelArithmetic.ts](../../src/internal/model-draw/modelArithmetic.ts) owns expression evaluation. Parts, output factors and measured guards rely on this rule.

For a receiver size, [checkAssemblySlot.ts](../../src/internal/part-model/checkAssemblySlot.ts) supplies filling quantities as a fallback. Compiler's [bindPartTree.ts](../../../compiler/src/internal/session/part-model/bindPartTree.ts) supplies a lookup for registered declarations. A name in either enclosing dictionary prevents fallback. Thus a missing value stays missing and a conflicting unit stays visible. A literal or fully bound expression performs zero filling lookups. A missing dimension requests its own value and unit together, avoiding enumeration of the other filling quantities.

The Compiler evaluates sizes and conditions of a part tree with it in [bindPartTree.ts](../../../compiler/src/internal/session/part-model/bindPartTree.ts). [bindPartPayload.ts](../../src/internal/part-model/bindPartPayload.ts) binds the fields of a leaf and [holdsGroupCondition.ts](../../src/internal/model-runtime/holdsGroupCondition.ts) reads constant guards by the same function. The caller supplies the values, the units and the unit that it expects. Refusals follow from units, domains and overflow. No operator or refusal names a quantity or a caller. The result is one number or a finding, without a shape or a motion.

The source meets this clause, because sizes, leaf fields and guards of any declaration are bound by one evaluation. No test has run on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The evaluation reads numbers and units and builds no form or mass table. A literal returns before any expression is read.
- Shape construction: Reviewed, not applicable. An expression gives a size and makes no face.
- Spatial queries: Reviewed, not applicable. A rank orders numbers, without a place or a distance.
- Coupling: Reviewed and applied. An ordered choice reads all keys, all values and a rank without a unit. Equal keys keep their order, and the unit of the value does not depend on that of the keys.
- Numerical decisions: Reviewed and applied. A missing quantity, two units that do not fit and a rank that is not whole are refused. Keys are compared as they are, without a rounding.
- Approximation: Reviewed, not applicable. Each operation is a binary64 operation, and nothing is fitted.

`src/internal/part-model/evaluatePartExpression.test.ts#an ordered choice takes the value at a rank of its keys, and reads the values that it leaves too` states the order by hand and refuses a wrong unit and a missing quantity in a value that is not chosen. `src/internal/model-draw/orderedIndex.test.ts#each rank gives the position that a stable sort puts there` compares each rank with a stable sort on repeated, signed zero and adversarial keys. `src/internal/model-draw/orderedIndex.test.ts#an end rank compares each key once, and an inner one stays linear on keys against its pivots` bounds the reads at 64 for each key with 512 and 1024 keys, which the selection without medians exceeds. [modelArithmetic.test.ts](../../src/internal/model-draw/modelArithmetic.test.ts) covers the operators with their units. No run has covered these cases on the current source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A public call owns its arithmetic traversal. Internal callers with the same values and units can share successful measures within one binding. [assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) shares these across output targets and factors. [findUnreadNames.ts](../../src/internal/part-model/findUnreadNames.ts) follows both lists and the rank within the current lexical scope.

[orderedMeasure.ts](../../src/internal/model-draw/orderedMeasure.ts) passes its measures directly to [orderedIndex.ts](../../src/internal/model-draw/orderedIndex.ts). An end rank scans N keys with no copied numeric array. When both lists are the same objects, their common unit is checked once. At an interior rank the partition budget permits at most 2N ordinary partition visits. Further partitions use medians of five so the fallback satisfies T(N) ≤ T(⌈N/5⌉) + T(7N/10 + O(1)) + O(N). The original index breaks equal-key ties. The keyed-segment [law evaluator](../../src/internal/keyed-segments/evaluateLawExpression.ts) reads the same index.

The direct entry at [evaluatePartExpression.ts](../../src/internal/part-model/evaluatePartExpression.ts) makes its own store of measures for each call, so a value or a unit of one call cannot reach the next. A caller that passes a store keeps it for one set of values. `src/internal/part-model/evaluatePartExpression.test.ts#a shared operand is computed once in a call, and the next call reads its new value` expects one read of a size that a tree of 6 or 7 sums shares, against 64 or 128 reads where the same tree is written out. It evaluates the same nodes with an edited size and with the first one again. No run has covered this case.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.preparePart

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The prior solids-only path also aggregated mass for changing compound forms. [sampleRigForm.ts](../../src/internal/part-model/sampleRigForm.ts) now supplies geometry and findings separately. [evaluateRigForm.ts](../../src/internal/part-model/evaluateRigForm.ts) performs the requested physical aggregation. The reader prepares a link's ancestor law plan on its first frame probe.

[preparePartReader.ts](../../src/internal/part-model/preparePartReader.ts) prepares request-specific port and control reads from compiled tables. Kinematics can read a link frame without any solid. Physics can request the complete posed collider list. Render can request moving web strips. The earlier public pose controls predate filtering drawing-only form channels. Geometry needs the combined reader cases on the current revision.

The caller names ports and controls, and then gives values. Each question places links at those values alone. The reader holds no clock, searches no contact and changes no value to reach a goal. A latch and a ratchet compare two stated poses. The drive load is the mass and the inertia of the links behind one joint at rest. The Compiler hands the reader out in [installParts.ts](../../../compiler/src/internal/session/part-model/installParts.ts).

Hinges, slides, balls and channels of any tree go through the same functions. The only numeric limit is a rounding of 1e-12 of the value, or of 1 below that. A cache of 64 law plans bounds storage and not the answer. `preparePartReader.ts` was read in full. Its helpers in `src/internal/part-model` were searched for numeric limits and for names of objects and bodies, and none decides by one.

The source meets this clause, because Kinematics, Physics and Render each read their own part of one posed model. No test has run on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Solid entries and their link ancestors are prepared on first solid demand. Web anchors and inertia indexes have separate preparation. Require zero solid preparation on pose-only reads and zero mass aggregation on collider-only reads.
- Shape construction: [prepareFormedSolids.ts](../../src/internal/part-model/prepareFormedSolids.ts) skips a form with no replacement carrying solids. Existing rest shapes are retained. A new non-rest sample may demand a build.
- Spatial queries: Preparation selects ancestor links by identifier. It neither queries surface proximity nor establishes clearance.
- Coupling: Only retained form channels enter the solid target set through the rest-channel callback. Active control laws and latches still determine the requested coordinates. Empty arrays contribute no link motion.
- Numerical decisions: A value on a stop or a latch belongs to its interval. A coordinate that a law moves may miss its value by 1e-12 of it, or of 1 below that, before it is told.
- Approximation: Preparation adds no fitted pose. A changing form is stated by its rows, and the shape between two rows is their interpolation by definition. A read between them builds that shape itself, so no fit stands between the law and the solid.

- `src/internal/part-model/preparePartReader.test.ts#caches link rest inverses, channel rest entries and link moments across repeated queries with equal results` counts no listing of the solids for the first pose and one after solids are asked for. It compares the turned arm with a quarter turn worked out by hand.
- `src/internal/part-model/prepareFormedSolids.test.ts#every question of a posed model reads the solid at the value of its channel` compares the ends, the turned section and the gap of a changing bar with closed forms within 1e-12 m, also halfway between its rows.
- `src/internal/part-model/preparePartReader.test.ts#compiles and evaluates only reachable coupling laws for requested ports and controls` counts one law for one branch of 8 and of 16, and two when a second branch is asked for.
- `src/internal/part-model/preparePartReader.test.ts#preserves valid ports and controls on mixed requests, reports prior-state from errors and typed linkFrameResult` states the findings of unknown names and values out of range.

The source meets this clause: a question reads the links, laws and solids that it depends on, and mass is read by the drive load alone. No run has covered the current source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader keeps compiled data and per-demand plans within the returned object. A link can reuse its latest frame only with the same posed parent and local coordinate. The collision reader also checks that the sampled source array is unchanged before reusing a placed solid. A form with no physical replacement now creates zero sample readers versus one per declared form in the former loop. A retained changing form owns its bounded sample set.

The forwarded [prepareRigFormEvaluator.ts](../../src/internal/part-model/prepareRigFormEvaluator.ts) shares clamped samples by individual form and retains joined arrays by tuple. A changed neighbor should trigger one new sample, with no mass aggregation. [boundRigFormChange.ts](../../src/internal/part-model/boundRigFormChange.ts) binary-searches the first relevant segment and bounds the maximum slope using a downward span and upward quotient and product. [measureFormRowMass.ts](../../src/internal/part-model/measureFormRowMass.ts) integrates polygon moments relative to one common ring point, subtracts holes and declines nonpositive principal moments instead of applying an absolute floor. The smaller principal moment uses a rationalized correction to the smaller diagonal. [evaluateRigForm.ts](../../src/internal/part-model/evaluateRigForm.ts) skips transforming absent or zero-volume contributions and combines the transformed moments only when several contribute. [assemblePartModel.test.ts](../../src/internal/part-model/assemblePartModel.test.ts) states half samples, a travel bound of 0.15 m, eviction and a mirrored inertia of these helpers.

- `src/internal/part-model/preparePartReader.test.ts#memoizes active law plans and skips unmoved branches across repeated poses and solids` counts no further law reads over 16 poses and two link frames for one moved branch of 16 and of 32. It compares the return to rest with the first pose and other poses with a fresh reader.
- `src/internal/part-model/prepareFormedSolids.test.ts#a shape that cannot be built between its rows is told to every question and equal values share one array` counts the samples through repeats, eviction and release. A failed sample is told in full after each of them, equal to its first report.
- `src/internal/part-model/prepareFormedSolids.test.ts#every question of a posed model reads the solid at the value of its channel` runs a form forth and back and compares each stay with a closed form.
- `src/internal/part-model/measureFormRowMass.test.ts#an angle section keeps its center and inertia at any size and any distance from its frame` compares an angle section of 1 m and of a millionth of that, at its frame and 1024 m away, with the parallel axis theorem.

The source meets this clause, because the caller owns the reader, and each kept frame, plan and sample states the inputs that it holds for. No run has covered the current source.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.partFreedoms

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[partFreedoms](../../src/model/AutoMovieGeometryModel.ts) counts independent axes in [modelFreedoms.ts](../../src/internal/model-runtime/modelFreedoms.ts). [collectStatedFollowers.ts](../../src/internal/model-runtime/collectStatedFollowers.ts) identifies additional single-axis followers, including rising tables and admissible push inequalities.

The Compiler publishes the count in [registerPartModelQueries.ts](../../../compiler/src/internal/session/part-model/registerPartModelQueries.ts) and gives it to other providers in [partModelProvider.ts](../../../compiler/src/internal/session/part-model/partModelProvider.ts). The registered models of [MODEL_PRODUCTS.ts](../../src/internal/model-runtime/MODEL_PRODUCTS.ts) use the same function. An axis counts where its range is open or has a width and nothing leads its joint. Those are properties of the rig, and no joint, model or caller is named. The count reads declared tables. It integrates no motion.

The source meets this clause, because part models and registered models of any tree publish the count of one function. No test has run on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The count reads axes, law ids and stated couplings. Its input holds no solid, mesh or mass, and it inverts no table.
- Shape construction: Reviewed, not applicable. An axis counts by its range, and no geometry is assembled.
- Spatial queries: Reviewed, not applicable. Where a joint stands does not decide whether it is free.
- Coupling: Reviewed and applied. One walk admits the followers for the pose and for the count, so they cannot differ.
- Numerical decisions: Reviewed and applied. The signs of two factors are compared directly, because the product of two small ones can round to zero. The leaders of a table must rise strictly.
- Approximation: Reviewed, not applicable. The result is a whole number. The inverted tables belong to the pose.

`src/internal/model-runtime/modelFreedoms.test.ts#a joint leaves its axes with travel, and one that follows leaves none` states open, fixed and led axes. `src/internal/model-runtime/modelFreedoms.test.ts#only a coupling that always holds leads a joint, and counting reads no value of its table` lists by hand which joints a conditional, falling or level table, a joint of two axes, equal signs and factors of 1e-200 leave free. It expects zero reads of table values, where the pose reads 8 or 16. No run has covered these cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call-local led set replaces repeated joint searches. For tables with M follower samples a count builds zero inverse rows instead of M, because [modelFreedoms.ts](../../src/internal/model-runtime/modelFreedoms.ts) passes no receiver of laws to `collectStatedFollowers`, which returns before it inverts a table. One pass over the laws, the couplings with their rows and the axes gives the answer. Nothing is kept after the call, and no solid, mesh or mass is read.

`src/internal/model-runtime/modelFreedoms.test.ts#only a coupling that always holds leads a joint, and counting reads no value of its table` fails if the count builds a row. It takes one coupling away and puts it back, and compares both answers with followers that are listed by hand. No run has covered it.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.prepareOpeningBlockers

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareOpeningBlockers](../../src/model/AutoMovieGeometryModel.ts) prepares a static candidate reader in [prepareOpeningBlockers.ts](../../src/internal/part-model/prepareOpeningBlockers.ts) for multiple wall openings. The reader returns original solids in declaration order. The passage operation decides actual depth overlap and clipping.

The Compiler reads the openings of a part space with it in [openingBlockers.ts](../../../compiler/src/internal/session/part-model/openingBlockers.ts), and [installEnvironment.ts](../../src/internal/environment-runtime/installEnvironment.ts) those of an environment. A solid is kept where its support overlaps the extent of the passage in the wall, for any kind of solid. The margins follow from binary64 rounding and from the polygon round a ball or a capsule. Four solids are tested without a hierarchy, which changes the work and not the answer. The solids stand still, and Physics keeps continuous clearance.

The source meets this clause, because the openings of a part space and those of an environment read one preparation. No test has run on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Empty inputs yield no matches. Up to four solids use the prepared leaf tests directly without hierarchy extents. Larger sets build a hierarchy. No posed shape or mass products are requested.
- Shape construction: [preparePhysicalShapeBounds.ts](../../src/internal/physical-bounds/preparePhysicalShapeBounds.ts) provides support bounds for each supplied collider. The broad phase constructs no polygon. A sphere or capsule also requires the radius reserve in [ROUND_POLYGON_PAD_SHARE.ts](../../src/internal/part-model/ROUND_POLYGON_PAD_SHARE.ts).
- Spatial queries: A node can be rejected only when an upper support misses a wall interval. [upperSum.ts](../../src/internal/shape-separation/upperSum.ts) widens sums and products are stepped upward where needed. Leaves use wall-frame bounds. Surviving original ordinals are sorted after traversal.
- Coupling: The solid set is fixed across probes. The wall inverse and aperture window change with the opening. Depth filtering would depend on the door pose and is deliberately deferred.
- Numerical decisions: Every rejection rests on bounds with room for rounding, and no sign needs an exact predicate. The bounds of a solid in the wall err by less than 300 epsilons of its greatest coordinate there and keep 1024, as [preparePhysicalShapeBounds.ts](../../src/internal/physical-bounds/preparePhysicalShapeBounds.ts) derives. The projection that the passage reads rounds the same operations, so the rest of that room covers it. A coordinate in the wall is at most the shift of the wall plus the square root of three times the size of the solid in the world. The bounds of a solid and its true place so differ by at most 1324 epsilons of the shift and 2300 of the size, and the matrix of the turn adds less than 100. A node keeps 4096 epsilons of both and holds every solid that its own bounds would keep. It formerly kept four epsilons of the shift alone, too few for a wall far from the origin.
- Approximation: The broad phase reserves 0.005 of the radius for a circumscribed round projection. The excess of 32 sides is 0.00484 of the radius, so the enclosing polygon lies within the reserve.

- `src/internal/part-model/prepareOpeningBlockers.test.ts#the solids kept for a turned wall are those of a scan over all of them` compares 3, 60 and 120 turned boxes, balls, capsules and hulls in four walls with supports worked out from the axes of each solid. It fails if a node drops a solid or the order changes.
- `src/internal/part-model/prepareOpeningBlockers.test.ts#a query tests the solids of the nodes that it meets, and none of a separated set` counts the readings of magnitudes. A separated set of 64 or of 128 may take those of one node and one solid. A row that meets the passage at one solid may take those of 9 or 11 nodes and four solids. A scan of all solids exceeds that bound and keeps the same one.
- `src/internal/part-model/evaluatePartOpeningPassage.test.ts#keeps individual XY candidates when large world coordinates cancel in the wall frame` and `src/internal/part-model/evaluatePartOpeningPassage.test.ts#prunes distant solids via BVH in prepareOpeningBlockers while preserving declaration order and grazing margin` cover coordinates of 1e16 m and balls on both sides of the reserve.

The source meets this clause, because a solid is left out only where bounds with room for every rounding miss the passage. No run has covered the current source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

For S solids and Q walls it prepares S bounds readers instead of S times Q. The caller owns the preparation, and a changed solid needs a new one.

- `src/internal/part-model/evaluatePartOpeningPassage.test.ts#prepares space solids once across wall frames and keeps the round silhouette margin` counts one reading of each of 8 and 16 solids over eight queries.
- `src/internal/part-model/prepareOpeningBlockers.test.ts#a query tests the solids of the nodes that it meets, and none of a separated set` prepares each set before it counts, so the bound covers a query alone. All solids are kept where every one meets the passage.
- `src/internal/part-model/prepareOpeningBlockers.test.ts#a moved solid is found at its new place, and its return gives the first answer` compares a moved solid with a scan, and its return with the first answer and with a fresh copy.

The source meets this clause, because one preparation serves every wall and keeps nothing outside it. No run has covered the current source.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.preparePartOpeningPassage

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[preparePartOpeningPassage](../../src/model/AutoMovieGeometryModel.ts) prepares the mounted opening in [preparePartOpeningPassage.ts](../../src/internal/part-model/preparePartOpeningPassage.ts). The wall cut and optional passage site give the initial region. Its own reader supplies posed solids. Extra blockers arrive in world coordinates. Geometry returns oriented rings and findings for each state.

The Compiler answers its passage query with it in [passPartOpening.ts](../../../compiler/src/internal/session/part-model/passPartOpening.ts), and [installEnvironment.ts](../../src/internal/environment-runtime/installEnvironment.ts) reads the openings of an environment. A door, a window and an empty cut take one path. The depth comes from the wall thickness and the solids of the opening, and the free region from polygon differences. No branch names a kind of opening or a caller. Each answer belongs to one stated pose. Paths through the opening and motion between two states stay with other packages.

The source meets this clause, because a passage query and the openings of an environment read one prepared answer for a stated pose. No test has run on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Wall frames and fixed projections are prepared once. [preparePartReader.ts](../../src/internal/part-model/preparePartReader.ts) requests no ports and only forwarded controls. A root-link part named by a changing form must remain dynamic. Collision sampling needs no mass aggregation.
- Shape construction: [projectPhysicalShapeToXY.ts](../../src/internal/part-model/projectPhysicalShapeToXY.ts) uses projected corners or circumscribed round rings. [combinePlanarRegions.ts](../../src/internal/planar-region/combinePlanarRegions.ts) intersects the base with the cut when needed, then subtracts overlapping blockers. Outer and hole winding are assigned separately.
- Spatial queries: Off-window shapes contribute depth without a hull. A carried solid needs strict overlap with the wall and door depth interval before its ring is read.
- Coupling: Forwarded controls select the pose. Unknown names contribute state errors. Preparation and solid warnings pass through in order. A changing root form must not subtract both its rest and its current silhouettes.
- Numerical decisions: The region operation decides its own crossings and tells what it cannot resolve. A partial pose keeps its rings beside the findings, and a failed region operation gives none.
- Approximation: For a disk of radius r, maximum radial excess is r times (sec(π/32) minus 1), about 0.004839r. A 24-gon exceeded 0.005r. The polygon encloses the disk, so a gap narrower than that excess can close, and none can open.

- `src/internal/part-model/preparePartOpeningPassage.test.ts#the free rings hold the points that no silhouette covers, once each` counts the turns of the rings round 2668 points for three poses, with a hole, a tilted box and an overlap. The expected answer comes from inequalities for each silhouette. It fails if a blocker is missed, a hole is lost or a ring runs the wrong way.
- `src/internal/part-model/preparePartOpeningPassage.test.ts#a round blocker near a jamb never states the passage wider than it is` compares the free area with the disk itself at gaps of 1 mm and 0.2 mm. It fails if the passage is wider than the true one or loses more than the excess of the polygon.
- `src/internal/part-model/preparePartOpeningPassage.test.ts#a changing solid of the root covers what it holds at each state, and a still one is projected once` fails if the resting shape of a shutter is subtracted beside its current one.
- `src/internal/part-model/evaluatePartOpeningPassage.test.ts#counts a carried solid only where it reaches the wall or the leaves` states free areas for carried boxes on both sides of the depth of the leaves.

The source meets this clause: the fixed and the moving silhouettes are separated by the links and forms that decide them, and the only approximation errs to the narrow side by a stated share. No run has covered the current source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

For Q poses, F fixed roots and E extras, it projects F plus E fixed inputs once instead of Q times that sum. Carried hulls are built lazily.

- `src/internal/part-model/evaluatePartOpeningPassage.test.ts#pre-projects fixed root-link opening solids once across repeated state reads for N vs 2N fixed solids` counts 8 and 16 projections at preparation and none over five states.
- `src/internal/part-model/preparePartOpeningPassage.test.ts#a changing solid of the root covers what it holds at each state, and a still one is projected once` counts one projection of the still post over five states, five for a new preparation each time, and two of the resting shutter in its two states at rest.
- `src/internal/part-model/evaluatePartOpeningPassage.test.ts#reuses one prepared passage across moving leaves and isolates invalid states` compares valid and refused states in turn with a fresh preparation.
- `src/internal/part-model/preparePartOpeningPassage.test.ts#a moved blocker changes the passage, and its return gives the first rings` compares a moved blocker with its area, and its return with the first rings and a newly installed opening.

The source meets this clause, because everything that no control moves is projected once in a reader that the caller owns. No run has covered the current source.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.realizePartAppearance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Separate equal finishes previously missed identity-only reuse. [realizePartAppearance.ts](../../src/internal/part-model/realizePartAppearance.ts) now includes both the complete drawing and its measured cell in the key. Truncations use the drawing and supporting hull. Ordinary rigid results retain relative warnings and failures for rebasing.

[realizePartAppearance.ts](../../src/internal/part-model/realizePartAppearance.ts) resolves detail by occurrence and returns display parts beside drawing findings. [assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) refuses a rigid replacement on a free bend and [bendPartFree.ts](../../src/internal/part-model/bendPartFree.ts) assigns a finish to each segment's own link and frame. A stationary leaf can keep one replacement mesh. An articulated leaf needs separate placements even when its segments share the finish. The prior public low and high detail controls do not verify this ownership for both held ends.

The caller gives a compiled part and the detail of each occurrence. The operation replaces drawings and joins their seams, and it leaves links, sites, masses and solids as compiled. The Compiler asks for it in [registerPartModelQueries.ts](../../../compiler/src/internal/session/part-model/registerPartModelQueries.ts). A drawing is chosen by its own type, by the box or hull of its occurrence and by the reflection and size of that occurrence.

[provePartSeam.ts](../../src/internal/part-model/provePartSeam.ts) takes the allowed gap and angle from the seam. Its own limits are roundings scaled by the reach and cosines of 1e-6. The slopes at a seam formerly came from differences over fixed lengths up to 1e-5 m. [evaluateLoftBoundaryEnd.ts](../../src/internal/part-model/evaluateLoftBoundaryEnd.ts) and [meshLoftWithSeam.ts](../../src/internal/part-model/meshLoftWithSeam.ts) now read them from [readSectionRates.ts](../../src/internal/section-form/readSectionRates.ts) and from the line of the loop. A seam that only joins places formerly refused an axis without a finite slope there, although it reads no slope. [provePartSeam.ts](../../src/internal/part-model/provePartSeam.ts) now asks for a slope across the section plane only where the seam states `G1`, and tells the missing one once for each side. `src/internal/part-model/provePartSeam.test.ts#an end at the pole of its axis joins in place, and lacks the slope that G1 needs` states both continuities and fails if either rule returns.

[IAutoMoviePartSeamPolicy.ts](../../../interface/src/part-model/IAutoMoviePartSeamPolicy.ts) defines `G1` as one tangent plane on both sides. It asks for no finite speed over the station. At the pole of an outline the origin of an axis passes at infinite speed, and where it crosses the section plane its way still has a direction and the wall a tangent plane. Such an end was formerly refused. [readSectionRates.ts](../../src/internal/section-form/readSectionRates.ts) now reads the way over the root of the distance from the pole and states it for each metre that the plane advances. An origin that runs within the section plane there, as on every level axis, gives the wall no way across the seam and is still refused. The strip of an end at a pole cannot bend, because its correction is a slope over the station, so its peer has to take the whole change.

The direction across a seam is now the normal of its plane. It formerly followed the slant of the axis, so two lofts with opposite slants could be refused as lying on one side. Where the axis has no slope across the plane, the chord to the neighbouring mark tells the side. `src/internal/part-model/provePartSeam.test.ts#opposite slants meet across the plane, and their strips both turn upright` joins two axes that run aside by twice their rise, and `src/internal/part-model/evaluateLoftBoundaryEnd.test.ts#both ends of an axis that turns by 113 degrees face away along its own tangent` compares both directions with the closed solution of the curve.

A drawing is made at the stated size of its part and then takes the size and the reflection of the occurrence through [partDrawingScale.ts](../../src/internal/part-model/partDrawingScale.ts). A finish formerly mixed scaled pieces with the unscaled shape, so its metres and the wall of a round part did not grow. It also missed the wall that an extrusion states, and read the shape under a cover instead of the covered one. A seam kept its loft at the stated size while only its frame was scaled or reflected, so it was refused or drawn at the wrong size. [preparePartPlacement.ts](../../src/internal/part-model/preparePartPlacement.ts) now carries its places, and [assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) scales the gap that it allows.

`realizePartAppearance.ts`, `modelSurface.ts`, `provePartSeam.ts`, `drawPartSeams.ts`, `sharePartRings.ts`, `evaluateLoftBoundaryEnd.ts` and `meshLoftWithSeam.ts` were read in full. The sources of `src/internal/drawing-finish` were searched for numeric limits, which are shares, scaled roundings and counts of samples.

The source meets this clause, because any compiled part and any detail go through it, and each limit comes from the seam, the reach or the drawing. The focused seam and finish cases passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Low detail with intact seams returns the existing scene. A high replacement or broken seam enters the drawing path. The operation reads a compiled part and has no callback for a physical form or a mass. `src/internal/part-model/realizePartAppearance.test.ts#an edited finish builds no form again, and its return draws the first one` counts no request for a form while drawing. Its control counts the requests of the assembly, which needs them.
- Shape construction: [measureFinishCell.ts](../../src/internal/drawing-finish/measureFinishCell.ts) in `src/internal/drawing-finish` measures pieces in their occurrence frame at the stated size. [drawSurface.ts](../../src/internal/model-runtime/drawSurface.ts) draws the finish around that envelope. Size and reflection apply to the whole drawing. `src/internal/part-model/realizePartAppearance.test.ts#a finish grows and turns over with its part, its metres and its wall too` states the least and the greatest place of five finishes by hand at three sizes, reflected and not. It fails if an edge in metres keeps its length, if the wall of a tube, a covered tube or an extrusion is missed, or if a body off the middle stays on its side. A failed drawing leaves the physical surface visible, and `src/internal/part-model/realizePartAppearance.test.ts#a rigid drawing on a deforming leaf is refused in order, and its sound neighbour is drawn` states both findings in order.
- Spatial queries: Part identifiers select the support pieces directly. The seam path calls [provePartSeam.ts](../../src/internal/part-model/provePartSeam.ts) and [drawPartSeams.ts](../../src/internal/part-model/drawPartSeams.ts) for boundary geometry. No collision search establishes display continuity.
- Coupling: The mount and successive pins determine segment frames before finish evaluation. A drawing follows those frames and changes no link. `src/internal/part-model/realizePartAppearance.test.ts#a finish of a bent rod fills each of its pieces, whichever end is held` compares the box round each drawn piece with that of its solid for both held ends, and once more at double size and reflected. A drawn piece keeps the part of its solid, so every pose moves both by one link. Seams join only parts of one link, and each group of joined parts is drawn once with all that its seams ask. Each side of a seam reports the axis warnings of its loft once, and [checkSeamWalls.ts](../../src/internal/part-model/checkSeamWalls.ts) stops at the first self-crossing. [provePartSeam.ts](../../src/internal/part-model/provePartSeam.ts) divides an unmarked ring at the corners of both outlines before comparing positions and slopes. `src/internal/part-model/provePartSeam.test.ts#opposite slants meet across the plane, and their strips both turn upright` admits contact, refuses a smooth join across about 127 degrees and accepts the upright strips. `src/internal/part-model/provePartSeam.test.ts#rings without names meet wherever their outlines begin and whichever way they run` changes the start, winding and division of a side. The drawing and the proof both pass half the drawing deviation in metres to the axis marks. `src/internal/part-model/provePartSeam.test.ts#reads loft sections once per boundary end and proves unmarked G1 seam cleanly` keeps the five-read limit.
- Numerical decisions: The direction in which the marks of a seam's two loops run is the sign of [measureDoubledPlanarArea.ts](../../src/internal/planar-area/measureDoubledPlanarArea.ts), which sums relative to the first mark and sums exactly where rounding could hide the sign. `src/internal/part-model/provePartSeam.test.ts#a loop of 1 mm that lies 100 m from its axis joins the same as one on it` states both directions and refuses a gap of ten times the allowed one. The slope along the stations is exact but for rounding at both ends of a strip and at the seam, where it formerly came from differences of first and second order. `src/internal/part-model/evaluateLoftBoundaryEnd.test.ts#the slope of a side is that of its curved axis and of its taper together` compares it with the derivative of the stated law, and `src/internal/part-model/evaluateLoftBoundaryEnd.test.ts#a reflected part of another size keeps its slopes and moves its places` repeats that for a turned, reflected and scaled part. `src/internal/part-model/provePartSeam.test.ts#a zero-angle seam distinguishes coincident planes from a shallow taper` compares the angle of the seam with an arctangent. At a pole the taper of the wall is finite over the station and adds nothing to the infinite speed of the axis. `src/internal/part-model/evaluateLoftBoundaryEnd.test.ts#at the pole of its outlines a wall runs along the way of its axis, whatever its taper` states the way and four normals of a tilted wall by hand at a pole on either end. It fails if the taper is counted or if the way runs against rising stations. `src/internal/part-model/provePartSeam.test.ts#a wall that crosses the plane at the pole of its height joins smoothly, and only its peer can bend` joins such walls with a plain one and with each other within 1e-6 degrees.
- Slopes between stations: A `G1` limit holds over each boundary span and not only at the stations of the drawing. [provePartSeam.ts](../../src/internal/part-model/provePartSeam.ts) cuts a span where an arc table or a ring knot of either side turns, so that on each piece the tangent along the ring is a quadratic and the one along the stations a cubic. [prepareDrawnLoop.ts](../../src/internal/section-form/prepareDrawnLoop.ts) states the latter from the end section and the mark beside it. Where that mark is a guide's, its places are bounded by a box instead, and the half diagonal of the box widens the bound. [holdsSeamSlope.ts](../../src/internal/part-model/holdsSeamSlope.ts) encloses the cross and dot products of both normals by their Bernstein controls, or by cones for a limit of 90 degrees or more. [proveSeamSlope.ts](../../src/internal/part-model/proveSeamSlope.ts) halves a piece that the bound does not settle. A middle beyond the limit is an excess, which bends a strip or refuses the seam. A piece that 4096 halvings of one proof or two equal phases cannot settle is told as undecided and passes as neither. These products are not rounded outward. The limit carries the angle of `weldDistance(1)` radians, the same that the station check takes. Bent strips are proven again with the flow that they take. A piece narrower in phase than `weldDistance(1)` is covered only by the ends of its neighbours.
- Approximation: The wall of a loft is divided from probes at the quarters between its marks. An axis that bends between two sections could formerly pass every probe on the chord, and the wall was drawn straight. [mergeAxisMarks.ts](../../src/internal/view-loft-inputs/mergeAxisMarks.ts) now adds the stations where the law of the axis changes or its origin turns back, in the plain loft of [prepareLoftForm.ts](../../src/internal/section-form/prepareLoftForm.ts) and in the joined one of [meshLoftWithSeam.ts](../../src/internal/part-model/meshLoftWithSeam.ts). `src/internal/view-loft-inputs/mergeAxisMarks.test.ts#draws the bends of a loft whose every quarter lies on the chord` covers such an axis. The deviation of 1 mm holds at the stated size, so a scaled part keeps its relative error and a part at double size may miss by 2 mm, as with every other drawing of a part. `src/internal/part-model/drawPartSeams.test.ts#a joined stack of another size or side is the stated one at that size, bent strips too` compares every corner with the stated stack, and `src/internal/part-model/drawPartSeams.test.ts#the gap that a seam allows grows with its assembly` states gaps on both sides of the limit at two sizes. `src/internal/part-model/drawPartSeams.test.ts#a part joins a reflected one whose ring lies on its own` fails if the normal or the direction of a reflected ring is wrong.

The laws of the finishes themselves are compared with formulas in [finishMesh.test.ts](../../src/internal/drawing-finish/finishMesh.test.ts). [drawPartSeams.test.ts](../../src/internal/part-model/drawPartSeams.test.ts) compares bent strips with the cubic that they follow.

The source meets this clause, because each drawing follows its stated law at the stated size, and the sizes, reflections, slopes and refusals are compared with results written by hand or by formula. The selected pole, gap, slant, winding and strip cases passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The drawing pass indexes parts once. It shares relative rigid results by content and finish meshes by drawing, shape and measured envelope. For N matching clean rigid replacements, [AutoMovieGeometryModel.test.ts](../../src/model/AutoMovieGeometryModel.test.ts) expects one `drawingOf` call instead of N. `src/internal/part-model/assemblePartModel.test.ts#binds and draws a repeated finish once per support without losing different sizes` counts the reads of one finish at 8 and 16 equal supports beside one of another size.

An ordinary drawing is requested once per distinct form even when it has diagnostics. Every occurrence still calls [ModelIssues.ts](../../src/internal/model-runtime/ModelIssues.ts) to add its path. A finish or a truncation that fails is tried again at the next occurrence, so its finding names that place.

`src/internal/part-model/realizePartAppearance.test.ts#an edited finish builds no form again, and its return draws the first one` edits a finish and sets it back. With the forms kept by the caller it counts no new build after the first assembly, and three times the requests that a caller without such a table would build. Solids, masses and moments stay the same, and the last drawing equals the first and a fresh one.

[prepareLoftAxes.ts](../../src/internal/part-model/prepareLoftAxes.ts) prepares the axis of a loft through [frameLoftAxis.ts](../../src/internal/section-form/frameLoftAxis.ts) once for each distinct axis and set of stations in the request, and drops it with the request. A loft with seams at both ends reads one preparation in two proofs and its drawing instead of three. Each side still tells the warnings of its axis at its own path, also where the other side is refused. `src/internal/part-model/drawPartSeams.test.ts#equal parts of a stack prepare one axis for all proofs and drawings` counts one preparation for 4 and 8 parts, where a pass that keeps none makes three for each part less two, and compares the meshes with those of separate preparations. `src/internal/part-model/provePartSeam.test.ts#two seams of one refused axis tell it at their own sides, from one preparation or from two` compares the findings.

[realizePartAppearance.ts](../../src/internal/part-model/realizePartAppearance.ts) places each drawn mesh once for each distinct mesh, reflection and scale, so that occurrences alike in all three share one placed mesh. It proves the seams before it draws the parts. A part whose loft the mesh of a seam replaces draws no loft of its own and only replays the warnings of its axis, and the findings of the seams are still told after those of the drawings. [provePartSeam.ts](../../src/internal/part-model/provePartSeam.ts) orders the starts of its spans once for each side and finds the span of a phase by halving over them, then asks its two neighbours, instead of reading all spans for each phase. Its proof of slopes between stations runs after the station checks, reads the knots and outlines that the boundary read prepared, and is skipped unbent where a station already exceeds the limit. It keeps nothing after the request.

The source meets this clause, because each distinct axis, drawing, placed mesh and finished cell is prepared once in a request, nothing is kept after it, and no change of appearance asks for a form. The selected section read and repeated geometry controls passed.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.measurePartFills

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[checkFillAmount.ts](../../src/internal/model-runtime/checkFillAmount.ts) checks each stated mass or density once. [modelFills.ts](../../src/internal/model-runtime/modelFills.ts) owns this check for retained outputs. An output that cannot be drawn never enters this table, so [resolveFillOutput.ts](../../src/internal/model-runtime/resolveFillOutput.ts) checks its amounts before omission.

[measurePartFills](../../src/model/AutoMovieGeometryModel.ts) asks [modelFills.ts](../../src/internal/model-runtime/modelFills.ts) for a static table over each weighed room's fill share. [modelResult.ts](../../src/internal/model-runtime/modelResult.ts) places findings under model.output. The Compiler requests it alone in [registerPartModelQueries.ts](../../../compiler/src/internal/session/part-model/registerPartModelQueries.ts), registered models in [MODEL_PRODUCTS.ts](../../src/internal/model-runtime/MODEL_PRODUCTS.ts), and Kinematics consumes the table in [partModelRig.ts](../../../kinematics/src/internal/rig-making/partModelRig.ts).

A room is any closed oriented mesh or primitive. Its volume, its up direction, the stated density or mass and the angle of repose give every row. The shares are chosen from a bound of the miss of the center against the largest extent of the room. No branch names a vessel, a content or a caller. The table holds for contents at rest below a plane surface. No fluid is solved.

Errors on a room omit its mass rows. The loop still visits the other rooms in first occurrence order.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The first scan groups channels. Without mass or density the operation returns before indexing parts or preparing rooms. One weighed room needs one closed volume for all its channels.
- Shape construction: [prepareFillRoom.ts](../../src/internal/model-runtime/prepareFillRoom.ts) accepts a supplied mesh or tessellates a primitive and checks closure and orientation. The positive rows close each cut with a lid before integrating mass moments.
- Spatial queries: A local up vector and a plane cut select the filled region. No nearest-point search occurs.
- Coupling: All channels of a room must agree on rest share, density or mass and repose. A fixed mass at zero share cannot define a positive full mass. Contradictions retain their output index and field.
- Numerical decisions: [checkFillAmount.ts](../../src/internal/model-runtime/checkFillAmount.ts) requires a finite nonnegative value. [modelFills.ts](../../src/internal/model-runtime/modelFills.ts) divides a stated mass by the positive rest share or multiplies the volume by density. It rejects overflow before forming rows. Every row scales unit inertia by its own mass, rotates the axes and places the centroid in model coordinates.
- Approximation: [fillKnots.ts](../../src/internal/model-runtime/fillKnots.ts) places at least 15 positive shares as squares of equal steps and divides further where a bound on the interpolated center exceeds 0.5% of the room's largest extent. In a straight vessel of height H the bound between shares a and b is H(b - a)² / (2(a + b)). Along the surface normal it holds for every room. Across the normal a mixture misses by at most (√b - √a) / (√b + √a) of how far apart the centers of two sections between the rows can lie. [prepareSectionTravel.ts](../../src/internal/model-runtime/prepareSectionTravel.ts) bounds that distance over all heights between the rows. Area and moments of a section are polynomials between two neighbouring heights of corners, so the ratios of their Bernstein coefficients enclose every center. It reads no samples and assumes that the closed room does not cross itself. The same factor and the same polynomials bound the second moments about the middle of the room. No contract states a limit for them. A row is added where they can miss by more than they would change if all contents moved by the limit of the center. The share at which the contents rest has a row of its own, because the mass of a link counts them there.
- Work: preparing the polynomials sorts the corners once and visits each face once for each height of a corner that it passes. Asking for a span reads the heights within it and cuts nothing. A room whose section only rises, such as an upright box, keeps the 17 rows it had.

The section bound assumes a closed room without self-intersections. A malformed room cannot supply the required oriented volume.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Index P parts once and group C channels once instead of rescanning P parts per room. R valid weighed rooms take R preparations and one cut per positive row. The rest share needs a separate row only if it differs from the regular knots. The sections of a room are prepared once from the cut at its top, and the bound between two rows adds no cut. Depth conversion shares one bottom and one holds result per distinct depth in a separate output pass.

[Compiler](../../../compiler/src/internal/session/part-model/registerPartModelQueries.ts) supplies the rest shapes, transforms and outputs as the physical query key. A paint edit preserves these fields. A geometry or amount edit changes them. A return to retained inputs restores their table and findings. Room indices and the preparation for each channel group belong to one invocation.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.resolvePartSpace

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Serializing bound quantities as ordinary JSON numbers previously aliased positive and negative zero. Numeric tokens now preserve the sign. Station placement skips the obstacle collection when no clear area is declared.

[resolvePartSpace.ts](../../src/internal/part-model/resolvePartSpace.ts) resolves nested uses and installs an opening into its wall. In `layOwn`, the local horizontal interval is minus to plus half the width. Vertical limits are the signed sill, defaulting to zero, and sill plus height. The ring goes through the space layout and `fit` before passage queries. A polygonal opening supplies its own vertices. Geometry needs current controls for a scaled negative sill as well as ordinary zero-sill openings.

A copy that states its own choices now gets them over the common ones on every path. They were formerly dropped where the copy had no bound declaration of its own. [copyUseOf.ts](../../src/internal/part-model/copyUseOf.ts) merges the seed, detail, values and choices of a copy for this resolver and for the environments in [environmentCopies.ts](../../src/internal/environment-runtime/environmentCopies.ts). The resolver keeps one merged use for each copy, and copies without overrides share the common one. `src/internal/part-model/resolvePartSpace.test.ts#a choice alone on a copy overrides the common one and leaves its neighbours alone` exposed a later loss of both choices when assembly read the ports of a raw use. The port and site conditions now read the stated selections before their payloads. The control changes one axis and restores it while retaining another axis of the common use.

[layPartSpace.ts](../../src/internal/part-model/layPartSpace.ts) lays out only the buildings that hold an installed opening and the entries that they stand on. A passage among these without a `from`, a `to` or the place of a stop formerly ended the whole space with an exception. Such an end now adds no entry, and [environmentLayout.ts](../../src/internal/environment-runtime/environmentLayout.ts) tells of it at the entry. A passage without an end is left out, and what was to stand on it starts from the site's origin with a finding. A passage without the place of a stop goes on without that stop. `src/internal/part-model/resolvePartSpace.test.ts#a passage with missing ends under an installed opening leaves its building at the origin` checks both missing ends, the finding on the building and the unchanged opening frame.

A copy takes the use that the caller's `resolveCopy` supplies and otherwise the merged one. A placement within a chain and one outside it are resolved by one function. A fault in the `first` or `step` frame of a chain is told at that field, and the kind of a station's finding follows its place and not its wording. `src/internal/part-model/resolvePartSpace.test.ts#tells a wrong first or step frame of a chain at its own path and keeps the members before it` and `src/internal/part-model/resolvePartSpace.test.ts#tells a station of no room or of no known place at its field and keeps the others` check the paths and the surviving members.

The caller gives a space of uses, chains, ways and openings, and gets each place at rest. The Compiler asks for it in [registerPartModelQueries.ts](../../../compiler/src/internal/session/part-model/registerPartModelQueries.ts), and Film for ridden places in [prepareRidingPlaces.ts](../../../film/src/internal/reader/prepareRidingPlaces.ts) and for sites in [traverseEnvironmentEntries.ts](../../../film/src/internal/reader/traverseEnvironmentEntries.ts). A car in the source is any placement that runs along a declared way, and a stop is a station of that way. Both are fields of the public space. No branch names a vehicle, a building or a body, and nothing here moves with time.

The limits are roundings scaled by the reach, the tolerance of a unit quaternion and sines of 1e-9 and 1e-12 below which two directions are parallel. `resolvePartSpace.ts`, `layPartSpace.ts` and the helpers that bind quantities, expand repeats, resolve ways and stations, order riding places and scope the results were read in full, with `transformToPartFrame.ts`, `carrierPairOutlines.ts` and `carrierRun.ts`.

The source meets this clause, because the Compiler, ridden places and sites state unrelated spaces and read places at rest. The focused cases for the opening, station and frames of a chain passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: `assembleUse` or `assemblePartModel` supplies active uses. Deferred mass can be finished without rebuilding mass-independent shapes. Staged replacements suppress displaced occurrences. Compare omitted and requested mass using identical geometry.
- Shape construction: A rectangle emits four ordered corners. `planarRegionFailure` validates the ring and the signed area determines winding. An invalid width or height identifies its field. An unrepresentable upper edge leaves that opening out.
- Spatial queries: Wall placement and the opening fit must preserve the local vertical interval after scaling. Compare all transformed corners and the free area against an independent polygon, including an asymmetric blocker. This is a static installation query.
- Coupling: `scaleOf` takes precedence over a declared use scale. A child installation depends on its enclosing transform and local cut. Moving one parent should change descendant placement without reevaluating unrelated sibling shapes.
- Numerical decisions: Positive width and height are independent of sill sign. `layOwn` rejects a top that overflows or rounds back to the sill. Require the ordered cut findings and agreement with direct coordinates for negative, zero and positive offsets.
- Approximation: The rectangle uses stated dimensions directly. Check the final transformed corners and clear area after nesting. A positive local height alone cannot bound displacement after scaling.

- `src/internal/part-model/resolvePartSpace.test.ts#stands a scaled cut in the world and leaves free what a polygon drawn by hand leaves` places a room turned by 40° at twice its size, with sills of -0.25, 0 and 0.15 m. The four corners in the world follow from plain trigonometry. One leaf is open, one shut, and a crate covers one corner of the cut. The free ring must have the 14 corners and the area of the polygon drawn by hand. A sill read as a height, a mirrored wall or a blocker left unscaled fails it.
- `src/internal/part-model/resolvePartSpace.test.ts#offsets a scaled rectangular cut about its fixed mount like an explicit rim` compares the stated size with an explicit ring and with literal corners.
- `src/internal/part-model/resolvePartSpace.test.ts#reports signed doorway dimensions before cutting and closes only the rejected void` requires the ordered findings of six refused sizes and keeps the other room.
- `src/internal/part-model/resolvePartSpace.test.ts#indexes literal copy targets once for reverse-ordered signs` bounds the readings for 16 and 32 signs by six for each, which a linear search exceeds.
- `src/internal/part-model/resolvePartSpace.test.ts#places a child space by an anchor of its sibling` bounds the resolved frames for 12 and 24 chained children.

The source meets this clause, because it places a cut by one composition of rigid frames, takes the stated sizes without sampling and resolves each statement once. The focused choices, missing passage ends, station and chain controls passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[resolvePartSpace.ts](../../src/internal/part-model/resolvePartSpace.ts) accepts a previous compiled space for retained local results. A changed forms producer invalidates those dependencies. External resolvers and placement overrides restrict reuse. The opening keeps its use when its sill changes, so the assembly of what fills it is retained too, and only the room of the opening is laid out again.

- `src/internal/part-model/resolvePartSpace.test.ts#rebuilds no shape and lays out one room when a sill changes and returns` counts form builds and layout readings for 4 and 8 rooms. A lowered sill, its return and a refused one build no form and read one layout, where a fresh call builds all. Each result with its findings equals the fresh one.
- `src/internal/part-model/resolvePartSpace.test.ts#builds no shape for another color or weight while the caller keeps its forms` changes the color, then the weight, and returns both. A use with another color is another declaration, so the retained space assembles it again. The forms come from the producer of the caller, and the request to it names neither color nor weight. The Compiler passes its tracked query as this producer. Without one, the edited assembly builds its own shapes again.

[Compiled space](../../src/model/IAutoMovieGeometryPartSpaceCompiled.ts) now declares its optional preparation. [resolvePartSpace.ts](../../src/internal/part-model/resolvePartSpace.ts) publishes it on a plain result outside serialized scene fields. Passing that original through `previous` enables reuse. A serialized copy or a request containing an external resolver starts fresh. The record references the forms producer, bindings and units. Their immutable identities must remain valid for reuse.

- `src/internal/part-model/resolvePartSpace.test.ts#keeps the requested mass products through placement-only edits and undo` builds no form when masses are asked for afterwards or left out again.
- `src/internal/part-model/resolvePartSpace.test.ts#rebuilds assemblies when formsOf changes across a previous compiled space` requires fresh forms from another producer.
- `src/internal/part-model/resolvePartSpace.test.ts#uses one house at two scales` edits one scale and returns it without reading the frame of the other house.
- `src/internal/part-model/resolvePartSpace.test.ts#rebases cached leaf material warnings per occurrence across repeated spaces` compares shared rooms with separately declared ones.

The source meets this clause, because each retained record is read under the identity of the declaration that it came from, and it lives in the result that the caller passes back. The focused copy overrides and return to a previous choice passed.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.evaluatePartOpeningPassage

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[evaluatePartOpeningPassage](../../src/model/AutoMovieGeometryModel.ts) answers one state by invoking [evaluatePartOpeningPassage.ts](../../src/internal/part-model/evaluatePartOpeningPassage.ts) and its [preparePartOpeningPassage.ts](../../src/internal/part-model/preparePartOpeningPassage.ts) reader once. A blocked doorway gives no free rings. A failed preparation can return null with findings. A recoverable invalid name can leave partial rings.

The input is a mounted opening, the values of its controls and any blockers in world coordinates. The result is the free region of that opening in that one state. A question about one state needs one preparation and one read, which is all that this entry does. [installEnvironment.ts](../../src/internal/environment-runtime/installEnvironment.ts) asks for one state of each opening through the preparation itself. The Compiler keeps the prepared reader in [openingBlockers.ts](../../../compiler/src/internal/session/part-model/openingBlockers.ts), because it asks for several states.

The source meets this clause. The region is a static query of placed shapes, so it belongs here, while a motion between two states stays outside. It follows from the cut, the thickness of the wall and the silhouettes of any solids, and no rule names a kind of opening or a caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The one-shot path builds one reader and requests one collider state. It needs neither port output nor mass. Repeated probes should use the prepared entry instead.
- Shape construction: Each fixed or posed silhouette contributes in wall coordinates. A channel replacement on a stationary link is projected from the selected sample only.
- Spatial queries: A silhouette outside the plan or the depth of the opening is not clipped, by the rule of the prepared path.
- Coupling: Forwarding and clipping occur in the same order as the prepared path. The preparation has findings and no warnings, so the warnings of the pose are the only ones. A control spelled `__proto__` stays a key of its own.
- Numerical decisions: Unknown controls are told first and values out of range after them, and the rings are those of the nearest pose. This function adds no arithmetic of its own.
- Approximation: Planar boxes use their projected corners. A round blocker uses a 32-sided enclosing polygon, whose excess of 0.00484 of the radius only narrows the passage.

`src/internal/part-model/preparePartOpeningPassage.test.ts#a round blocker near a jamb never states the passage wider than it is` compares this entry with the area of the disk near a narrow gap. `src/internal/part-model/preparePartOpeningPassage.test.ts#faults of a state are told before those of its pose, and leave the rings of the nearest pose` states three findings in order. `src/internal/part-model/preparePartOpeningPassage.test.ts#a changing solid of the root covers what it holds at each state, and a still one is projected once` compares each state of a changed root with its area.

The source meets this clause, because one state costs one preparation and one read and has the bounds of the prepared path. No run has covered the current source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A direct call retains nothing for the next invocation, because [evaluatePartOpeningPassage.ts](../../src/internal/part-model/evaluatePartOpeningPassage.ts) prepares one reader and reads it once. For Q repeated states the prepared route performs one projection of each still blocker and this route Q, so a caller of several states takes the prepared one.

`src/internal/part-model/preparePartOpeningPassage.test.ts#a changing solid of the root covers what it holds at each state, and a still one is projected once` counts one and five projections of a still post over the same five states and compares the answers of both routes.

The source meets this clause, because a single question has nothing to reuse and leaves nothing behind. No run has covered the current source.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.prepareSlotExtent

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[registerPartModelQueries.ts](../../../compiler/src/internal/session/part-model/registerPartModelQueries.ts) prepares a reader for a space. [checkPartSlot.ts](../../../compiler/src/internal/session/part-model/checkPartSlot.ts) requests a bound in the receiving axes for a size demand. [prepareSlotExtent.ts](../../src/internal/part-model/prepareSlotExtent.ts) measures the compiled drawing under the supplied relative rotation. An empty filling returns null. The caller owns the limit and the finding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Only the part geometry, placement and receiver rotation enter [prepareSlotExtent.ts](../../src/internal/part-model/prepareSlotExtent.ts). A miss on a nonempty filling needs one extent. No mass, collider or appearance calculation runs.
- Shape construction: Applied. [partSpans.ts](../../src/internal/model-runtime/partSpans.ts) reads existing shapes and uses primitive support or referenced vertices. No new faces are produced.
- Spatial queries: Applied. [restExtent.ts](../../src/internal/model-runtime/restExtent.ts) takes each coordinate extreme over all parts. No pruning can discard a contributing part.
- Coupling: Applied. [prepareCompose.ts](../../src/internal/rigid-transforms/rigidTransform/prepareCompose.ts) rotates the translation and orientation together. Local scale stays with each part. Identity rotation skips all P compositions for P parts.
- Numerical decisions: Applied. [prepareSlotExtent.ts](../../src/internal/part-model/prepareSlotExtent.ts) identifies opposite quaternion signs by the first nonzero component in w, x, y, z order. Finite scalar values retain round-trip precision. No tolerance merges nearby placements.
- Approximation: Reviewed and inapplicable. The operation uses the actual relative rotation and directional supports, with only binary64 rounding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[prepareSlotExtent.ts](../../src/internal/part-model/prepareSlotExtent.ts) gives each immutable geometry a local identity. The ordered sequence of identities and full transforms together with the receiver rotation selects a frozen result. Changed geometry, orientation, translation or scale selects its own entry. An unchanged drawing can be shared across different materials or weights. For Q requests with D distinct nonempty keys the reader makes D extent passes instead of Q, with one key scan per request. Returning to an earlier input reuses its entry. Closing the space releases the reader and both tables.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.slotSpans

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[slotSpans.ts](../../src/internal/part-model/slotSpans.ts) gives the widths of an existing receiver-axis box in metres. [checkPartSlot.ts](../../../compiler/src/internal/session/part-model/checkPartSlot.ts) and [checkAssemblySlot.ts](../../src/internal/part-model/checkAssemblySlot.ts) retain their own ordered size findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. [slotSpans.ts](../../src/internal/part-model/slotSpans.ts) reads the six box coordinates once and performs three subtractions. No shape or mass work runs.
- Shape construction: Reviewed and inapplicable. The box is supplied in the requested frame.
- Spatial queries: Applied. Each pair of extrema already bounds the projection. No vertex or primitive is revisited.
- Coupling: Applied. Each axis depends only on its own maximum and minimum.
- Numerical decisions: Applied. Each width uses one rounded subtraction. The operation makes no sign or acceptance decision.
- Approximation: Reviewed and inapplicable. The maximum minus the minimum is the full projected width by definition.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[checkAssemblySlot.ts](../../src/internal/part-model/checkAssemblySlot.ts) and [checkPartSlot.ts](../../../compiler/src/internal/session/part-model/checkPartSlot.ts) obtain all three spans once before checking the requested axes. Each uses the current extent. The constant work and one output vector require no index or retained state.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.restExtent

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[restExtent](../../src/model/AutoMovieGeometryModel.ts) combines the three directional spans of each rest part through [restExtent.ts](../../src/internal/model-runtime/restExtent.ts) and [partSpans.ts](../../src/internal/model-runtime/partSpans.ts). The result is a model-space box.

The Compiler measures parts and slots with it in [partModelProvider.ts](../../../compiler/src/internal/session/part-model/partModelProvider.ts) and [prepareSlotExtent.ts](../../src/internal/part-model/prepareSlotExtent.ts). Geometry sizes a finish in [measureFinishCell.ts](../../src/internal/drawing-finish/measureFinishCell.ts) and places a port on a leaf in [projectPartLeafBounds.ts](../../src/internal/part-model/projectPartLeafBounds.ts). Each primitive has its analytic support and each mesh the support of its referenced vertices. The operation has no threshold and names no part or caller. It measures a rest pose and reads no motion.

The source meets this clause, because slots, finishes and ports of unrelated shapes read one box at rest. No test has run on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The box reads geometry and transforms alone. Its input holds no normals, solids or masses, and it builds none.
- Shape construction: Reviewed and applied. A primitive gives its support by formula, without a mesh. A patch without a realized atlas is refused.
- Spatial queries: Reviewed and applied. Each vertex that a face names is read once, and one pass gives all three axes. No vertex is left out by a bound, so there is nothing to prune.
- Coupling: Reviewed and applied. Parts are independent and combine by their least and greatest places. The scale acts in the axes of the part, before its turn.
- Numerical decisions: Reviewed and applied. `halfProduct` halves the larger factor first, so half a width stays finite where the whole one overflows. No sign is certified, because the box compares numbers alone.
- Approximation: Reviewed, not applicable. Vertices are read as they are, and the support of a primitive is exact but for rounding.

`src/internal/model-runtime/restExtent.test.ts#a primitive reaches its analytic support when it is turned, stretched and reflected` compares each primitive with a support worked out by hand, a cone also under a reflection, and a box whose whole width overflows. `src/internal/model-runtime/restExtent.test.ts#a rest extent reads each drawn vertex once, whatever faces share it` places the corners of a mesh itself, leaves out a remote vertex that no face names and expects 24 coordinate reads, against 108 for the same faces written out. No run has covered these cases.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

For V referenced vertices and I indices, read V coordinate triples and I indices in one scan instead of three coordinate scans. A per-part visited array of one byte per vertex is needed only for indexed geometry. [partSpans.ts](../../src/internal/model-runtime/partSpans.ts) keeps nothing after the call, so an edit has nothing to invalidate here. A caller that asks again for the same parts reads them again. [environmentLayout.ts](../../src/internal/environment-runtime/environmentLayout.ts) and [prepareModelBoxes.ts](../../src/internal/environment-runtime/prepareModelBoxes.ts) keep the box for their own request.

`src/internal/model-runtime/restExtent.test.ts#a rest extent reads each drawn vertex once, whatever faces share it` counts the coordinates read from an indexed mesh and from the same faces written out. It compares both boxes with corners that it places itself. `src/internal/model-runtime/restExtent.test.ts#a rest extent reads each index once, and follows a moved vertex and its return` expects 36 and 72 index reads for 36 and 72 indices, and the box of a moved corner and of the corner set back. No run has covered these cases.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.assembleModel

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[assembleModel.ts](../../src/internal/model-runtime/assembleModel.ts) supplies its output path to the same [fill resolver](../../src/internal/model-runtime/resolveFillOutput.ts) as part assemblies. Invalid share, depth and repose are checked independently. If the output is omitted, a bad amount still has a location.

[checkStream.ts](../../src/internal/model-runtime/checkStream.ts) checks both flat and assembled outputs at their authored indices. A resting outlet keeps its zero speed. Negative speed and nonpositive drop give separate findings even on one outlet.

[placeModel.ts](../../src/internal/model-runtime/placeModel.ts) passes existing target placements to [terminateSpan.ts](../../src/internal/model-runtime/terminateSpan.ts). Both first-entry rays use the original adjacent points. [projectPartLeafOrigin.ts](../../src/internal/part-model/projectPartLeafOrigin.ts) compares signed parameters including their rounding tails. [checkPartContacts.ts](../../src/internal/model-runtime/checkPartContacts.ts) keeps an explicitly free sheet. A supplied accuracy declaration passes [checkSheetAccuracy.ts](../../src/internal/model-runtime/checkSheetAccuracy.ts) once at the source part. A negative component leaves the part rigid with a range finding. Losing every named support leaves the part rigid with findings. Simulation remains a separate request.

Repeated provider parts formerly requested separate form validation for one supplied mesh. [assembleSceneModel.ts](../../src/internal/model-runtime/assembleSceneModel.ts) now retains the relative nonphysical result per mesh identity and applies each part index to its findings.

[assembleSceneModel.ts](../../src/internal/model-runtime/assembleSceneModel.ts) converts the provider's already generated parts with [assembledModelInput.ts](../../src/internal/model-runtime/assembledModelInput.ts), then invokes [assembleModel.ts](../../src/internal/model-runtime/assembleModel.ts) through `modelResult`. Prebuilt meshes, primitive shapes and direct geometry retain their supplied bindings. A bad part can leave a usable scene beside findings. No readable part yields a null value. Measured declaration guards and repeat expansion belong to the registered model path in [installModel.ts](../../src/internal/model-runtime/installModel.ts). The public provider call receives no declaration draw or repeated course to select.

Human calls this operation for a shown shape in [shapeSubjects.ts](../../../human/src/executable/shapeSubjects.ts), for the model in [installHumanModel.ts](../../../human/src/internal/model/installHumanModel.ts), and for its skin in [installModelSkin.ts](../../../human/src/internal/model/installModelSkin.ts) and [prepareHumanSkin.ts](../../../human/src/internal/skin-rig/prepareHumanSkin.ts). [dressingProvider.ts](../../../compiler/src/internal/session/dressing/dressingProvider.ts) submits the carrier and attached garments through the same assembly operation. The input holds parts, materials, a rig and outputs and no field for a person, and the registered assembly of [installModel.ts](../../src/internal/model-runtime/installModel.ts) runs the same function on models of any other kind.

A material is read from the look of an element. The hidden material of a cut line formerly passed an invented sphere, which nothing read. [modelMaterial.ts](../../src/internal/model-runtime/modelMaterial.ts) no longer takes a shape. The answer is static. No pose over time, contact or simulation enters.

[assembledModelInput.ts](../../src/internal/model-runtime/assembledModelInput.ts) passes no repeat, joint, line or connection. The assembly reads no pose.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Provider parts are drawn and the input has no physical declaration, so [modelMass.ts](../../src/internal/model-runtime/modelMass.ts) returns before it reads a part. Direct geometry, such as a plane, bypasses the placeholder form in [placeModel.ts](../../src/internal/model-runtime/placeModel.ts).
- Shape construction: Reviewed and applied. [assembledModelInput.ts](../../src/internal/model-runtime/assembledModelInput.ts) carries the original mesh and its attributes through a mesh shape. A mesh without a fault is returned as the same object. One with a faulty triangle keeps its other buffers and gets new indices.
- Spatial queries: Reviewed, not applicable. References are names, and no proximity search chooses a bone or a vertex.
- Coupling: Reviewed and applied. Parts are independent. A missing material, bone, output target or fit part leaves its siblings, and findings come by placement, materials, outputs, fits and the rig in turn.
- Numerical decisions: Reviewed and applied. Indices and lengths are compared as integers, and a triangle without area is found by [hasTriangleArea.ts](../../src/internal/triangle-geometry/hasTriangleArea.ts). The scale of a supplied part was formerly dropped, because a composition of frames keeps only the scale of its second one. [assembleModel.ts](../../src/internal/model-runtime/assembleModel.ts) now multiplies both. The form of a supplied part lies in the axes of the part, so the product is exact but for rounding.
- Approximation: Reviewed, not applicable. Attributes are supplied samples and primitives stay primitives, so nothing is fitted.

An invalid depth or share excludes room preparation for that output. [resolveFillOutput.ts](../../src/internal/model-runtime/resolveFillOutput.ts) still checks its amount at the original output index. An admitted depth needs the plane cut for its room.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[assembleSceneModel.ts](../../src/internal/model-runtime/assembleSceneModel.ts) makes one binding for each part and asks [modelForms.ts](../../src/internal/model-form/modelForms.ts) once for each distinct mesh object. For N parts that share D meshes this is D evaluations and N applications of the result, each with the findings at its own part. Separate buffers of equal content are evaluated apart, because comparing them costs as much as reading them. A primitive costs a constant and is made for each part. The map ends with the call, so nothing of one input reaches the next.

[resolveFillOutput.ts](../../src/internal/model-runtime/resolveFillOutput.ts) shares a prepared room across depths within the call. Replacing a mesh in the next assembly supplies its new coordinates and topology. No mutable geometry index survives that call.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.install

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The registered model reader supplies positions and directions for a model in a stated pose. `src/internal/model-runtime/modelReader.ts` and `modelDirection.ts` ask `posedPoint.ts` for the endpoints. Geometry owns the correspondence between the placed parts, sites and the rest frames of their mass properties. For a changing extrusion, `reshapeModelForms.ts` asks `formedExtrusion.ts` for a drawing valid between the supplied knots, with rejected shapes reported at their source rows.

[partModelProvider.ts](../../../compiler/src/internal/session/part-model/partModelProvider.ts) and [recordSkins.ts](../../../compiler/src/internal/staging-skins/recordSkins.ts) use the painted scene without requesting mass. The public parts display in [installParts.ts](../../../compiler/src/internal/session/part-model/installParts.ts) adds the body only when absent.

A provider can now publish and prepare its own stored record through the bound view. Unseeded compilation of the same declaration uses that provider in environment requests as well. A retained publication stays in its original installation, with both projections pinned to its revision. A part publication keeps the original occurrence scopes. [AutoMovieGeometryPartLaws.ts](../../src/model/AutoMovieGeometryPartLaws.ts) reads only the requested acoustic, friction pair, beam, relation or fit table from them, preserving partial results and findings. The unweighed product omits known weightless parts. The operation still uses the scene fallback for a provider without these operations.

Geometry owns registering model and garment query families (plus optional external `IAutoMovieCompilerModelProvider` extensions) into one `IAutoMovieCompilerRegistry` session in [installModel.ts](../../src/internal/model-runtime/installModel.ts).

The registration itself serves any model and any provider. [installModel.ts](../../src/internal/model-runtime/installModel.ts) and [bindModel.ts](../../src/internal/model-runtime/bindModel.ts) were read in full. What a field means comes from the table of its type, a provider is chosen by the kind that it lists, and garments enter as one more provider. The Compiler installs it in [productionServices.ts](../../../compiler/src/internal/session/productionServices.ts).

Geometry no longer decides when two moving solids first touch. It keeps the pose, the placed solids, the enclosing boxes and the roots of projected overlaps, which are static measurements. The model reader previously chose the first collision itself. [productionServices.model](../../../compiler/src/internal/session/productionServices.ts) now passes [AutoMoviePhysicsModelSweep.read](../../../physics/src/services/AutoMoviePhysicsModelSweep.ts) to `install`. [installModel](../../src/internal/model-runtime/installModel.ts) binds it when preparing the publication. [modelReader.batch](../../src/internal/model-runtime/modelReader.ts) checks the table before [modelSweepGeometry](../../src/internal/model-runtime/modelSweepGeometry.ts) resolves the two states, admits obstacles in request order and supplies pose queries. [Physics](../../../physics/src/internal/model-sweep/modelSweep.ts) selects moving pairs and the first contact. Its findings return through the same `ModelIssues` and [modelResult](../../src/internal/model-runtime/modelResult.ts) as static results. The SDK still accepts `IAutoMovieModelSweepRequest` and returns `IAutoMovieModelSweepSample`. Film uses [prepareCameraSweep](../../../film/src/internal/staged/prepareCameraSweep.ts) independently.

Without the solver, Geometry drops the sweep table at preparation. Static tables remain available. A sweep request cannot establish clearance without a solver.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

For a supported strap end, `src/internal/model-wrapping/restOnSupport.ts` solves a local clearance constraint. A push off one support can move the end back into another. After a final nonzero correction it holds the centre fixed and returns the maximum positive radius deficit at that point. A pass without any correction already establishes zero deficit. The 32-round limit bounds the search and cannot certify clearance. The reported depth concerns that endpoint alone. An interior span and its motion need their own checks. Each positive endpoint deficit is reported before the placed points are combined.

`src/internal/model-runtime/planFormIntervals.ts` bounds each edge product difference using eight epsilons times the sum of the two product magnitudes plus eight least subnormals. Positive endpoint products and positive mixed products prove strictly positive doubled area throughout the interval. Uncertain signs, overflow and a possible interior collapse retain the exact dyadic discriminant decision. Boundary contacts still go through `prepareFormBoundary.ts`. The all-eligible path needs at most one self check per row and one check per adjacent pair. Missing rows keep their rest drawing. If that path fails the suffix search reuses decided pairs and still prefers earlier rows on a tie. `formedExtrusion.ts` stops at the first triangulation attaining the number of eligible occurrences, including repeated shapes.

- Requested properties: Registering descriptors produces no shapes, garments or mass tables. In the source `installModel` only registers queries, and [indexProviders.ts](../../src/internal/model-runtime/indexProviders.ts) installs a provider at the first request for one of its kinds. Joint reads can defer the aggregate inertia that a physical model requires.
- Shape construction: The registered `model.form` query calls [modelForms.ts](../../src/internal/model-form/modelForms.ts) with the bound shape and adds no face of its own, so the laws of the shapes are judged under `buildForms`.
- Spatial queries: Reviewed and applied in the registered `model.assembly` query. [placeModel.ts](../../src/internal/model-runtime/placeModel.ts) calls [overForms.ts](../../src/internal/model-wrapping/overForms.ts) for a strap over supports. [wrapSupport.ts](../../src/internal/model-wrapping/wrapSupport.ts) uses the solid or, when absent, the drawing mesh. [prepareWrapSurroundings.ts](../../src/internal/model-wrapping/prepareWrapSurroundings.ts) rejects distant supports with link-space bounds and reuses a gap workspace.
- Coupling: [bindProviders.ts](../../src/internal/model-runtime/bindProviders.ts) binds external providers to a request view. A provider is found by the kind that it lists, and two of one kind are refused, so their order selects nothing.
- Relations: [installModel.ts](../../src/internal/model-runtime/installModel.ts) calls [checkModelRelations.ts](../../src/internal/model-relation/checkModelRelations.ts) for a built model that declares relations. Each pair is asked only over the coordinates that move one thing against the other, which [prepareRelationKinematics.ts](../../src/internal/model-relation/prepareRelationKinematics.ts) finds through the laws of the model. A bound reads only the laws between those drivers and the compared solids. Every law that the drivers move is checked against its travel before a pose is left out, so a pose that the model refuses is still refused.
  - Without stated poses, a relation is read at rest and at the ends of the coordinates in every combination, and at eighths of each travel with the others at rest. What fails only between these poses is not found.
  - A law with a table or a product moved by a driver, and an open travel, let no pose be left out. A thing inside or on a carrier, and a plane that rides a part, are read at every pose, because no bound is stated for them.
- [relationDependencies.ts](../../src/internal/model-relation/relationDependencies.ts) reads the same pushes as [modelState.ts](../../src/internal/model-runtime/modelState.ts). [statedPoseCouplings.ts](../../src/internal/model-runtime/statedPoseCouplings.ts) calls [collectStatedFollowers.ts](../../src/internal/model-runtime/collectStatedFollowers.ts), which inverts both limits of the sum at the leader's knots and at every crossing of a follower knot. The sign of the follower factor times the slope of its table selects the free side. [preparePushedPlaces.ts](../../src/internal/model-runtime/preparePushedPlaces.ts) extends the interval beyond an outer row where the table stays level.
  - [prepareRelationKinematics.ts](../../src/internal/model-relation/prepareRelationKinematics.ts) stops that interval at the joint limits. It combines the end positions with the drivers' ends, samples seven interior shares separately and states all leaders of a chain of pushes. A ratio bound includes the permitted offset. A table precludes this pruning.
  - Without explicit poses, a ratchet, a push whose leader cannot be stated, or one without bounded travel leaves an `undecided` warning. A channel without a range driving a ratio gets `missing`.
- Numerical decisions: [listMeshCorners.ts](../../src/internal/surface-gap/listMeshCorners.ts) checks area before placement. [insideTriangles.ts](../../src/internal/surface-gap/insideTriangles.ts) compares adaptive orientation signs separately for half-open ray crossings.
- Approximation: [prepareSeparationRound.ts](../../src/internal/shape-separation/prepareSeparationRound.ts) constructs the cylinder axis and enclosing rim before translation. At `2^54` a cancelling placement had erased both ends. The cosines and sines toward the corners of the rim are constants of its side count and are computed once, not for each disc. [readSurfaceGap.ts](../../src/internal/surface-gap/readSurfaceGap.ts) removes an exactly subtractable common origin for trial shifts. A sphere against two open faces had returned different depths by argument order or refused an exit. The reader now checks the deepest penetration against all faces before trying the iterative solver. The way out of a general compound comes from [partSurfaces.ts](../../src/internal/surface-gap/partSurfaces.ts), which tries each way and keeps one only where the surfaces are apart and neither holds the other. It is shortened until less than 1e-7 of the size can be gained along the way of the search. A shorter way elsewhere is not excluded, and the answer says so in `least`. The depth can therefore be told too great and never too small beyond that share. In a registered model only a strap reads such a depth. A static gap is zero wherever two parts meet. [overForms.ts](../../src/internal/model-wrapping/overForms.ts) pushes a strap out along the way and tells what is left as "up to" that depth, so the finding states a bound and not a measure. A strap that a shorter way would free can still get that finding.

[expandModel.ts](../../src/internal/model-runtime/expandModel.ts) retains each successful course by declaration ordinal. [modelCourse.ts](../../src/internal/model-runtime/modelCourse.ts) shares path lengths but clears the base, end and frames when the anchor resolver changes. Uniform lines multiply the index by the pitch. A repeated pattern uses one prefix of P weights instead of N distances. The neighboring whole count is admitted only if the excess length fits the metre bound. An overflowing covering product cannot qualify. [courseStations.ts](../../src/internal/model-runtime/courseStations.ts) searches the sorted closed turns and separately compares absolute differences at the weld. [expandPartCourse.ts](../../src/internal/part-model/expandPartCourse.ts) shares this station law.

[turnToPlane.ts](../../src/internal/model-runtime/turnToPlane.ts) subtracts the origin from the plane position, projects the difference from the resting arm and cancels the common axial term before solving. Only a range containing zero can take this shortcut. The scale uses projected coordinates and the sinusoidal coefficient, excluding a large common world translation.

[pathCourse.ts](../../src/internal/model-form/pathCourse.ts) asks [trackSegments.ts](../../src/internal/model-form/trackSegments.ts) for each span separately. Each trial retains the same section corners, incoming end frame, three interior samples and turn limit. With S straight spans and one bend requiring C cuts, the resulting pieces use S + C lengths instead of (S + 1)C. The three sampled departures guide refinement and do not certify arbitrary unsampled extrema.

The registered declaration path owns the selection and repeat obligations previously attributed to provider assembly. [installModel.ts](../../src/internal/model-runtime/installModel.ts) calls [bindModel.ts](../../src/internal/model-runtime/bindModel.ts) after the draw. A failed choice short-circuits `enabledAt`. A dimensionless zero omits the node, one admits it, and another value gets a finding at `enabled`. Only selected payloads should be bound. [modelCourse.ts](../../src/internal/model-runtime/modelCourse.ts) and [fillLine.ts](../../src/internal/model-runtime/fillLine.ts) subtract the union of exclusions, select the remaining intervals and return lengths to [expandModel.ts](../../src/internal/model-runtime/expandModel.ts). Each copied box gets its own length before [placeModel.ts](../../src/internal/model-runtime/placeModel.ts) requests a registered form. Repeated equal lengths can share the settled form through Compiler. [prepareFillRoom.ts](../../src/internal/model-runtime/prepareFillRoom.ts) now shares a room bottom across depth outputs within the assembly.

A malformed part swatch previously interrupted assembly. [modelMaterial.ts](../../src/internal/model-runtime/modelMaterial.ts) now reports the original value at `color` and uses white for a texture or the default look otherwise.

[separateFromHalfSpace.ts](../../src/internal/shape-separation/separateFromHalfSpace.ts) uses an exact signed root when a gap needs refinement or ordering. [separationPlaneNormal.ts](../../src/internal/shape-separation/separationPlaneNormal.ts) crosses two transformed tangents. [sphereSeparationGrid.ts](../../src/internal/shape-separation/sphereSeparationGrid.ts) keeps the original plane position, the two turns and the original core corners on one grid. [prepareSeparationSet.ts](../../src/internal/shape-separation/prepareSeparationSet.ts) compares overlapping bounds before replacing the witness. The projection solves the plane equation along the largest normal component. [separateByFacets.ts](../../src/internal/shape-separation/separateByFacets.ts) keeps the low term of the projected translation when subtracting face heights. [holdsSurface.ts](../../src/internal/surface-gap/holdsSurface.ts) resolves an uncertain seed against the placed mesh basis on an exact grid. [insideTriangles.ts](../../src/internal/surface-gap/insideTriangles.ts) uses the rational seed for parity. [readSurfaceGap.ts](../../src/internal/surface-gap/readSurfaceGap.ts) takes the negative root for an interior sphere and tests the exit by moving the mesh with its translation residual intact.

[refineCoreGap.ts](../../src/internal/shape-separation/refineCoreGap.ts) projects ambiguous convex pairs on the original grid. For intersecting cores it calls [nearestSupportPlane.ts](../../src/internal/shape-separation/nearestSupportPlane.ts) to expand a polytope towards the nearest boundary. Each support query still scans the corners.

[prepareBoxOverlaps](../../src/internal/model-sweep/prepareBoxOverlaps.ts) enumerates projected overlap boundaries from [boxIntervals](../../src/internal/model-sweep/boxIntervals.ts). [sweepPlanLeaf](../../src/internal/model-sweep/sweepPlanLeaf.ts) takes the first for a plan segment. [modelSweep](../../../physics/src/internal/model-sweep/modelSweep.ts) takes the first for each surviving box pair and decides which require advancement.

The work of one plan sweep has a fixed bound, whatever its angle. A slide projects its two ends. A turn visits at most five quadrants and keeps the projection of each quarter, so it makes at most four. Each projection has five axes of seven numbers. The iterator stops at the first overlap, and a sweep by steps would read the pose at each of them. The projections are exact fractions, and an entry that they cannot separate is refused and not guessed.

[prepareMixedContact.ts](../../src/internal/physical-pair-contact/prepareMixedContact.ts) projects the sphere or capsule first and reverses the result for the opposite order. [assembleSeparationCore.ts](../../src/internal/shape-separation/assembleSeparationCore.ts) matches the cap loops exactly before rotation. Only matching solid and parent rotations allow [separateByFacets.ts](../../src/internal/shape-separation/separateByFacets.ts) to rely on the cap and side normals alone.

[lineTransmission.ts](../../src/internal/model-runtime/lineTransmission.ts) bounds the length and the turn of a driven line between rows through [holdsLineTurn.ts](../../src/internal/model-runtime/holdsLineTurn.ts). Other loops in [closureRows.ts](../../src/internal/model-runtime/closureRows.ts) accept a span only where a bound of its whole way lies within the tolerance. [closureOpening.ts](../../src/internal/model-runtime/closureOpening.ts) adds to the greatest of three readings how far the distance can leave a straight line over a quarter of the span. [mechanismRows.ts](../../src/internal/model-runtime/mechanismRows.ts) derives that addition from the speed and acceleration of both places in [mechanismMoves.ts](../../src/internal/model-runtime/mechanismMoves.ts). For a line over round bodies, [routeRates.ts](../../src/internal/model-runtime/routeRates.ts) bounds how fast the length changes and [lineBow.ts](../../src/internal/model-runtime/lineBow.ts) how far it leaves a straight line, as long as each body keeps its side and its neighbours stay outside it. The change of the rate has a bound only over cylinders with parallel axes that keep their directions. Elsewhere the rate alone gives the bound. Between two points the bound is a formula and reads no further length. Over round bodies it checks the route once for the span and, where that does not show it kept, for at most 126 parts of it in six halvings. It stops at the first smallest part that fails.

Its limit is a line that may change its side, or whose neighbour may come within a body. The length can jump there, so such a way has no bound. It keeps the three readings, and one `undecided` warning names the first two rows with such a way between them.

[bendRate.ts](../../src/internal/model-runtime/bendRate.ts) bounds the speed and acceleration of each side by summing link length times cumulative angular speed and its square respectively. For two held ends it adds the rotation onto the chord. Over width h a chord of projected endpoint length e stays at least e − Vh long, using the larger endpoint length and speed bound V. For positive lower bound d the angular speed is at most V/d and angular acceleration at most A/d + (V/d)². Otherwise the interval needs subdivision. For every vertex the departure from linear interpolation is at most its acceleration bound times h²/8. Convexity of the norm gives the same upper allowance above the greater endpoint displacement. The speed bound independently excludes a crossing if the two shortfalls sum to more than the possible travel.

The search visits earlier halves first and reuses each endpoint evaluation. A rejected interval needs no midpoint, a split needs one chain evaluation instead of two new pairs. A sign change alone cannot select a later crossing outside the 0.5 degree total turn budget. A regular bracket within that budget must also meet the 0.4 percent displacement budget. If the chord may vanish at the subdivision limit or no intermediate rate remains representable, [ModelIssues.ts](../../src/internal/model-runtime/ModelIssues.ts) reports the solver refusal as unresolved. The single active hinge retains its direct peak and inverse sine law.

[restOnSupport.ts](../../src/internal/model-wrapping/restOnSupport.ts) measures the final fixed endpoint after conflicting corrections. [overForms.ts](../../src/internal/model-wrapping/overForms.ts) sends every positive deficit in metres with the authored anchor ordinal before dropping duplicate points or tightening. [placeModel.ts](../../src/internal/model-runtime/placeModel.ts) records `missed` under the part's shape, over, anchors and that ordinal. [assembleModel.ts](../../src/internal/model-runtime/assembleModel.ts) and [installModel.ts](../../src/internal/model-runtime/installModel.ts) carry the assembly findings through publication with the partial model. A deficit establishes penetration at that point, without proving that every placement fails. [tautString.ts](../../src/internal/model-wrapping/tautString.ts) remeasures all bars without moving them when the final sweep applied a correction. A sweep without a correction already read the final positions. The original tolerance governs the residual.

[prepareWrapIndex.ts](../../src/internal/model-wrapping/prepareWrapIndex.ts) uses the root box for link-space convex parts without discs, spread or a filled interior designation. [packSurfaceGapParts.ts](../../src/internal/surface-gap/packSurfaceGapParts.ts) includes the growth radius and turn error in those bounds. Other supports retain the outward-rounded link ball bounds. [prepareWrapWorkspace.ts](../../src/internal/model-wrapping/prepareWrapWorkspace.ts) collects the cores for sizing during the index build. A parent takes the extrema of its children. Only strict separation after adding the gap skips a contiguous range. [prepareWrapSurroundings.ts](../../src/internal/model-wrapping/prepareWrapSurroundings.ts) checks the remaining ranges against the current endpoints after each correction, retaining declaration order. [strapDepth.ts](../../src/internal/model-wrapping/strapDepth.ts) reuses the tree with each flat bar's vertex box. N positive-count supports need 2N − 1 boxes once. A distant segment visits one root and compares no primitive instead of scanning N supports. Overlapping boxes can still require all N comparisons. [shareBars.ts](../../src/internal/model-wrapping/shareBars.ts) assigns one extra bar by a single scan and repeated extras by a heap of negative lengths with ordinal ties. R runs and E repeated extras take O((R + E) log R) heap work instead of R × E inspections.

[leastRows.ts](../../src/internal/unknown-measures/leastRows.ts) hands its final residuals and any still valid slopes to [solveUnknowns.ts](../../src/internal/unknown-measures/solveUnknowns.ts). A changed point invalidates slopes. Each available final matrix saves a full finite difference pass before rank analysis. [netLine.ts](../../src/internal/net-strings/netLine.ts) advances a single cursor over sorted knots while visiting sorted stations. S stations and K knots require at most S + K cursor comparisons after ordering, versus up to S × K for independent searches. Open strings return to zero rise and closed strings interpolate across the seam with the adjacent periodic knots.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`src/internal/model-runtime/poseModel.ts` shares two growing ID indices and lazily inverted rest frames across its rest, line and moving poses. Each index stops on the first matching row, keeps the first occurrence of each name and reads each rest row at most once. `posedPoint.ts` keeps the direct coordinate path and uses the prepared indices for individual names. Poses without these tables retain the original search. A posed centre of mass still requires the current mass contributions and the full mass consistency check. The inverse frames stay with this model alone.

`install` keeps no table of its own between requests. It registers queries, and the registry of the caller keeps their results and knows what each one read. A form is its own query, asked for by its shape and by whether it is physical, so nothing else can build it again.

A prepared reader gives [modelSweepGeometry.ts](../../src/internal/model-runtime/modelSweepGeometry.ts) the same solids as a static gap, through [prepareModelCores.ts](../../src/internal/model-runtime/prepareModelCores.ts). [prepareShapeReads.ts](../../src/internal/model-runtime/prepareShapeReads.ts) keeps what was read of an array of solids by the identity of the array, for as many arrays as a changing form keeps and the one at rest. The least recently asked one goes first, which bounds the storage. These tables belong to one reader and end with it. A moved part changes its place alone and a changed form comes as a new array, so no mesh hierarchy is refitted here. [advanceSweep.ts](../../../physics/src/internal/model-sweep/advanceSweep.ts) keeps its heap and workspaces for one call.

Each installation retains its own publication identity. A copied descriptor or a publication from another installation cannot access the original retained record.

[openPartQuery.ts](../../../compiler/src/internal/session/part-model/openPartQuery.ts) registers each optional part query on its first call. The installation retains the registered function. The current view supplies the context and key on every call, including edits and returns.

[partKey.ts](../../../compiler/src/internal/session/part-model/partKey.ts) omits an empty root scope. An explicit owner sequence stays in the key. The session can reuse the same retained drawing across skin, parts and model requests without merging distinct nested declarations.

- satisfied: true
