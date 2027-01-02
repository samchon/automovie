# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.assembleModel

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`assembleModel` delegates to `src/internal/model-runtime/assembleSceneModel.ts#assembleSceneModel` and `src/internal/model-runtime/assembleModel.ts#assembleModel`, assembling a generic generated model payload with parts, meshes, materials, rig, attachments and outputs without a compiler session. It handles any hierarchy and preserves vertex identity and skin data. `src/internal/model-runtime/assembledModelInput.ts#assembledModelInput` sets `physics: null`, `assembleSceneModel` passes `moments: false` to `src/internal/model-form/modelForms.ts#modelForms`, `assembleModel` passes `physics !== null` (`false`) to `src/internal/model-lines/lineForm.ts#lineForm`, and `src/internal/model-runtime/modelMass.ts#modelMass` exits immediately when `physics` is null. Every form builder skips volume, centroid and unit inertia integrals (`primitiveForm`, `convexCell`, `prismCell`, `meshForm`, `ovalForm`, `radialForms`, `netForm`, `grownForms`), so zero volume, mass or inertia calculation runs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only drawn parts, meshes, materials, rig, affordances, lights and outputs are requested; `assembledModelInput` sets `physics: null`, `assembleSceneModel` invokes `modelForms({ shape, physical, moments: false })`, `modelMass` returns empty tables immediately, and every form builder bypasses `primitiveMatter`, `capsuleMass`, `solidHullMass`, `ovalMatter`, `turnedMatter`, `closedMoments`, `signedMeshVolume` and analytical prism moment/eigensolves, performing zero volume, mass or inertia work.
- Shape construction: Parts and meshes are assembled once and shared mesh forms are cached in a call-local `meshes` map in `assembleSceneModel`; geometry is constructed from the supplied shapes without computing physical moments.
- Spatial queries: No spatial query is performed; joint/affordance frames and transforms are placed from inputs and rig validation checks references and skin data.
- Coupling: Rig validation, skin/morph validation and scene output construction are coupled in `assembleModel`; mass and moment calculations stay decoupled and skipped when `physics` is null.
- Numerical decisions: Transform and skin validation use binary64 geometry; zero mass, volume or inertia integration runs.
- Approximation: Shapes follow each admitted model shape's construction; no mass approximation is performed because mass is not requested.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The direct assembly reuses supplied mesh/shape forms within one call through a local `meshes` map and performs no cross-request caching; the input model and parts are not mutated.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.assemblePart

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`assemblePart` delegates to `src/internal/part-model/assemblePartModel.ts#assemblePartModel`, compiling a reusable part-model tree into immutable physical, kinematic and provenance tables; `input.mass` supports `"omit"` (deferred aggregation for later `finishPartMass`) and `"rig"` (pure geometric rig projection). It handles arbitrary trees and hierarchies without caller-specific rules. When `input.mass === "rig"` (`rigOnly`), `assemblePartModel` skips `boundPartMass`, `assembleMass` (early return in `src/internal/model-compiler/assembleMass.ts#assembleMass`), `partMatter`, `coverMatter`, `importedBodyMass`, stock volume and rest-volume accumulation, line mass allocation, and `baseForms` under covers, and passes `moments: false` through `buildForms` / `resolveFormResult` into `src/internal/model-form/modelForms.ts#modelForms`, `src/internal/part-model/bendPartFree.ts#bendPartFree` (`bendModel` / `cellCourse`), and `src/internal/part-model/compilePartLine.ts#compilePartLine` (`lineForm`), so zero volume, mass or inertia calculations run on the rig-assembly path while explicit physical assembly still computes full moments.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: `rigOnly = input.mass === "rig"` skips `partMatter`, `boundPartMass`, `coverMatter`, `importedBodyMass`, `assembleMass`, stock weights, line mass allocation, `baseForms`, and `totalKg` allocation, and passes `moments: false` into `modelForms`, `bendPartFree` and `compilePartLine` so every leaf form builder skips `primitiveMatter`, `capsuleMass`, `solidHullMass`, `ovalMatter`, `turnedMatter`, `closedMoments`, `signedMeshVolume` and prism moment/eigensolves, yielding zero volume, mass or inertia work on the rig path and positive moment work only when mass is requested.
- Shape construction: Forms of each shape are built once per canonical `(physical, moments, shape)` identity in the call-local `formsCache`/`formedCache`; holes, trims, patterns and mirrors are applied through the shared model form builders and compiled solids are preserved in model coordinates.
- Spatial queries: No spatial query beyond assembling placements, ports, sites and link frames; held-site matching uses a local spatial hash grid (`assemblePartModel.ts`).
- Coupling: Kinematics, bounded groups, laws, latches and compiled form tables are assembled in one tree walk with deterministic code-unit ordering; mass and moment integrals are decoupled from geometric shape/solid construction via `rigOnly` and `moments: false`.
- Numerical decisions: Binary64 rotation, translation, scale and (when requested) mass arithmetic follow the shared rigid-transform and mass helpers; findings report range/reference faults with paths.
- Approximation: Shapes follow the admitted form builders and scale/mirror handling; `mass: "rig"` skips all physical moment computation, `mass: "omit"` defers inertia tensor aggregation until `finishPartMass`, and full mode computes exact form and link moments.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Within one assembly, compiled child records supplied by `resolveCompiled` are prepared once (cached by record identity in `preparedParts`), repeated shapes are cached by canonical `(physical, moments, shape)` identity in `formsCache`, and deferred mass tables allow `finishPartMass` to complete products later. The result is immutable and contains no hidden cross-request cache.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.buildForms

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`buildForms` delegates to `src/internal/model-form/modelForms.ts#modelForms`, constructing the forms of one bound shape in its own frame with volume, centroid and principal moments beside ordered statement findings. The operation explicitly requests shape form properties including volume and moments for callers that keep or inspect them, so the physical integrals are in demand; it handles every admitted shape type and returns findings for unsupported or invalid shapes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Volume, centroid, unit moments, inertia rotation, collision solid and geometry are produced for each form as requested by the form record.
- Shape construction: Shape-specific builders construct forms, rounded corners, patterns, lofts, extrusions and trims; each form's geometry matches the stated shape and warnings report repaired or unsupported statements.
- Spatial queries: No spatial query is performed beyond internal shape placements and convex hull extraction for the form solid.
- Coupling: Geometry, solid, cell and moment data are built together per form so the four views share one generating shape; grouped patterns partition volume among cells.
- Numerical decisions: Form integrals use closed-form or exact-divergence binary64 formulas per primitive/loft; invalid dimensions produce findings instead of rescaled shapes.
- Approximation: Curved round surfaces are tessellated where a drawing/solid needs faces while stated volume and moments follow the generating law; errors from rounding are reported.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call builds forms for the supplied shape without retaining global state; nested pattern child forms are supplied through the recursive `resolveFormResult` callback in the same request.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.carry

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`carry` delegates to `src/internal/model-compiler/readPartCarrier.ts#readPartCarrier`, reading one mount from the carrier provider of the request when available. It serves every admitted service/selection/carrying request and computes no volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the carrier lookup result for the requested selection is produced.
- Shape construction: No shape is constructed; the carrier provider supplies the read result.
- Spatial queries: Carrier lookup is by authored selection/path, not unrelated geometric search.
- Coupling: Service provider and carrying request are coupled so the returned carrier corresponds to the requested occurrence.
- Numerical decisions: Returned frames/values are read as supplied by the provider; reference failures are reported through the result.
- Approximation: No approximation is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation delegates to the installed service/provider state owned by the compiler session; Geometry keeps no additional cache or hidden state.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.drawForm

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`drawForm` delegates to `src/internal/part-model/drawPartForm.ts#drawPartForm`, drawing the mesh of one bound form that reads no part under it in its own frame via `modelSurface`/`drawSurface`. It handles admitted draw forms without computing volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the drawn mesh and findings are produced.
- Shape construction: `drawSurface` tessellates the supplied form geometry directly; no physical cell, mass or moment is computed.
- Spatial queries: No spatial query is performed.
- Coupling: Drawing uses the bound form's geometry and transform together so the mesh lies in the form frame.
- Numerical decisions: Tessellation uses the form's admitted dimensions and shared curve/numeric helpers in binary64.
- Approximation: Curved geometry follows the drawing tessellation rules of the form; no physical-property approximation is involved.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call builds the mesh from the supplied form with request-local state and no retained cache; callers can reuse meshes through appearance options.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.evaluatePartExpression

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`evaluatePartExpression` delegates through `modelResult` to `src/internal/part-model/evaluatePartExpression.ts#evaluatePartExpression`, evaluating an authored expression over bound values and units with optional expected unit and fallback supplier. It handles every admitted expression and reports findings for missing or unit-incompatible quantities, computing no geometry or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the evaluated numeric value or ordered findings are produced.
- Shape construction: No shape is constructed; expression nodes are evaluated against the supplied value/unit maps.
- Spatial queries: No spatial query is performed.
- Coupling: Binder value/unit lookup, expected unit conversion and fallback supplier are coupled so unresolved quantities follow the documented order.
- Numerical decisions: Arithmetic is binary64 with exact declared unit factors; missing or invalid units produce findings rather than guesses.
- Approximation: No geometric approximation; expression evaluation follows authored operators/functions exactly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call evaluates from the supplied maps with no retained cache; fallback is consulted only when neither value nor unit is declared.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.evaluatePartOpeningPassage

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`evaluatePartOpeningPassage` delegates to `src/internal/part-model/evaluatePartOpeningPassage.ts#evaluatePartOpeningPassage`, computing remaining passable 2D polygons in wall-plane metres for one resolved opening at a control state plus optional extra blockers. It serves every admitted opening/state and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the remaining passable polygons/result for the opening state are produced.
- Shape construction: Base passage and opening leaf/swing cuts are combined with static and extra blockers in wall-plane coordinates.
- Spatial queries: Polygon difference/blocking tests run in the wall plane against the resolved opening geometry and blocker projections.
- Coupling: Opening controls, leaf swing states and blocker shapes are coupled in one passage evaluation so the cut corresponds to the requested state.
- Numerical decisions: Planar clipping and arrangement use shared binary64 planar-region predicates; invalid control states are reported.
- Approximation: Curved or rotating leaves follow the opening model's projected polygon representation; no extra fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepared opening block data can be supplied; when supplied `preparePartOpeningPassage` data is reused rather than rebuilt. No hidden global cache is created.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.expandPartGroups

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`expandPartGroups` creates a group reader via `createPartGroupReader` and calls it on an assembly with a findings callback, expanding declared member groups before child resolution. It handles every admitted assembly and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the expanded assembly declaration and ordered findings are produced.
- Shape construction: No shape is constructed; group member declarations are enumerated in authored order.
- Spatial queries: No spatial query is performed.
- Coupling: Group `when` conditions, counts and member templates are coupled in one expansion so child paths match declared ordinals.
- Numerical decisions: Counts and `when` evaluations use exact integer/choice rules; invalid declarations become findings.
- Approximation: No approximation is introduced; expansion follows declared counts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call creates its reader and expands without retaining a partial declaration on refusal; generated declarations are shared inside the expansion, with no global cache.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.findUnreadNames

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`findUnreadNames` delegates to `src/internal/part-model/findUnreadNames.ts#findUnreadNames`, finding declared public controls, active sizes and unreached non-passive joints in one traversal of the raw authored tree before binding strips draw metadata. It serves every admitted input and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the ordered unread-name items and traversal findings are produced.
- Shape construction: No shape is constructed; the raw part-use tree is traversed without binding geometry.
- Spatial queries: No spatial query is performed.
- Coupling: Choices, active variants, `when` guards, values/units and references decide whether names count as read, coupled in one pass.
- Numerical decisions: Choice evaluation and value overrides use exact declared keys/units; unsupported expressions become findings.
- Approximation: No approximation; traversal follows the authored active tree and treats unresolved references conservatively.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The traversal uses request-local state and retains no cross-request caches as required by `IAutoMovieGeometryUnreadNamesInput`; repeated calls re-traverse deterministically.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.holdsChoice

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`holdsChoice` delegates to `src/internal/family/holdsChoice.ts#holdsChoice`, evaluating declared option conditions against selected choices and reporting findings for unmet choices or choices without an axis. It applies to every admitted options map and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the boolean condition result and reported findings are produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Choice records and declared conditions are coupled in one evaluation so negations/combinations follow the declaration.
- Numerical decisions: Exact string key/value comparison with no tolerance; missing choices are reported.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation reads supplied maps directly per call with no cache or mutation.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.install

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`install` delegates to `src/internal/model-runtime/installModel.ts#installModel`, registering model reads in one compiler session with optional providers and sweep solver; without sweep the model sweep table remains unavailable while requested static tables are retained. It covers every admitted registry/provider set and computes no geometry until queries demand it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Preparation and query handlers are installed; product work is deferred to requested model reads.
- Shape construction: No shape is built during installation; model assembly occurs on demand through the registered query.
- Spatial queries: No spatial query is performed at installation.
- Coupling: Registry query registration, provider binding and sweep solver availability are coupled so providers and queries share one session context.
- Numerical decisions: No numeric computation occurs during installation; query-time validation reports findings through the registry.
- Approximation: No approximation at installation; later model reads follow their own contracts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Compilation and publication reuse is managed by the owning compiler registry/session (publication records, structure keys and deferred properties); Geometry adds no module-level cache, and repeated installs create independent session handlers.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.layLine

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`layLine` delegates to `src/internal/model-lines/layCourse.ts#layCourse` and `joinCourse` in the same folder, laying a line over guides and round bodies tight or hanging without drawing it. It handles every admitted stop sequence/length and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the laid line course with tight length, contacts and free stretches is produced.
- Shape construction: Contacts on round bodies and free stretches derive from stops and slack distribution; no rendered mesh is built.
- Spatial queries: Tangent and arc geometry are solved against the declared stop bodies in order; no global spatial index is used.
- Coupling: Slack distribution, hanging spans and contact arcs are coupled so total length equals the stated length or tight length where longer.
- Numerical decisions: Tangent/contact solving uses binary64 geometry with the course's stated tolerance (`within`), reporting unmet contact/order bounds in stretches.
- Approximation: Contact departure points are found within a share of `within` and hanging curves within the stated deviation; unproven cases are marked `unmet`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call resolves its course fresh from the supplied stops with no retained cache; returned contacts retain their prepared arcs for `at`/`tangent` reuse.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.measurePartFills

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`measurePartFills` delegates through `modelResult` to `src/internal/model-runtime/modelFills.ts#modelFills`, weighing what lies in each room of a compiled model whose contents state a density or mass over the full share. It is an explicitly requested fill-mass query for every admitted scene and computes only those fill weights; no body inertia or rig assembly occurs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the fills product records and findings are produced.
- Shape construction: No new solid is built; room contents and declared fill states from the compiled scene are measured.
- Spatial queries: Room containment uses the compiled rooms/contents geometry rather than an unrelated global query.
- Coupling: Room volume, stated density/mass and fill share are coupled so each room's weight uses its allowance state.
- Numerical decisions: Fill mass arithmetic uses binary64 with admission findings for invalid states; density/mass conflicts are reported.
- Approximation: Fill quantities follow the declared geometric contents and share; no integration beyond that representation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The compiled scene is read directly per call without hidden caching; room/fill declarations are evaluated in one pass.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.partFreedoms

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`partFreedoms` delegates to `src/internal/model-runtime/modelFreedoms.ts#modelFreedoms`, counting independently movable joint axes from compiled laws and stated rig. It serves every compiled part model and computes no volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the freedom count/product is produced.
- Shape construction: No shape is constructed; joint axes, drives and laws are inspected.
- Spatial queries: No spatial query is performed.
- Coupling: Joint drive modes and follower laws are coupled so dependent axes are not counted as independent.
- Numerical decisions: Counting is exact discrete categorization; no tolerance exists.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The compiled joint/law/stated-rig arrays are read directly per call with no retained cache.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.prepareOpeningBlockers

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareOpeningBlockers` delegates to `src/internal/part-model/prepareOpeningBlockers.ts#prepareOpeningBlockers`, preparing immutable space solids once for all openings in that space. It covers every admitted solid list and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the prepared open-blocker query structure is produced.
- Shape construction: Existing solids are indexed without constructing new geometry.
- Spatial queries: Prepared bounds/supports serve repeated opening blocker queries.
- Coupling: Solid list and prepared query are coupled so all openings of the space share one representation.
- Numerical decisions: Bounds and shape geometry are read in binary64 as supplied.
- Approximation: Blockers follow the supplied solid geometry; no new approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared structure is built once from the supplied solids and reused by every opening query; no global cache exists.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.preparePart

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`preparePart` delegates to `src/internal/part-model/preparePartReader.ts#preparePartReader`, preparing an immutable pose, solid, web and drive-inertia reader over one compiled part-model and requested ports/controls. Preparation validates requested names and indexes only requested kinematic closures; mass and inertia products are not computed at preparation, and `driveInertia` calculates them only when explicitly called.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the reader and preparation findings are produced; requested ports/controls define which joints are indexed.
- Shape construction: No shapes are built at preparation; solids and webs are prepared lazily on first demand.
- Spatial queries: Only requested ports and controls contribute pose targets; other kinematic branches stay untouched.
- Coupling: Requested ports, controls, laws and ball leaders are coupled into pose target sets so pose queries evaluate the needed closure only.
- Numerical decisions: Preparation performs name/reference validation with no numeric integration; mass moments remain stored in compiled tables until `driveInertia` explicitly requests them.
- Approximation: No approximation is introduced during preparation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared reader retains compiled model references and lazily created maps/plans scoped to that reader, reusing them across later calls without rebuilding compiled tables; no cross-request hidden cache is added.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.preparePartModel

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`preparePartModel` delegates to `src/internal/model-compiler/prepareCompiledPart.ts#prepareCompiledPart`, pinning a part-model reader to one assembled revision and request; it prepares the pose reader and, only when requested tables/sites require it, creates the model reader and mass finish for the `repose` table. It serves every admitted request and computes no inertia beyond explicitly requested tables.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the pinned reader for the requested tables/sites and the part pose reader are produced; `finishPartMass` runs only when `preparation.tables` includes `"repose"`.
- Shape construction: No geometry is rebuilt; the compiled record and its prepared tables/sites are reused.
- Spatial queries: No spatial query is performed during preparation; future requests dispatch to the prepared model reader.
- Coupling: Revision pinning couples the reader to one publication, and mass finishing is coupled to the requested `repose` table.
- Numerical decisions: Findings are collected through `modelResult`; no numeric integration occurs unless requested through mass product finishing.
- Approximation: No approximation is introduced by the preparation wrapper.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared reader reuses the already-assembled compiled part and its immutable tables; repeated preparations over the same publication pin to the same revision without hidden module cache.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.preparePartOpeningPassage

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`preparePartOpeningPassage` delegates to `src/internal/part-model/preparePartOpeningPassage.ts#preparePartOpeningPassage`, preparing free wall polygons for successive states of one installed opening with optional extra blockers. It serves every admitted opening and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the prepared opening passage reader/data is produced.
- Shape construction: The cut opening walls, base passage and optional blocker projections are prepared once in wall-plane geometry.
- Spatial queries: Prepared passage polygons are reused to answer successive control states; blocker shapes are projected once.
- Coupling: Opening installation cuts, controls and extra blockers are coupled so passage cuts match the prepared opening.
- Numerical decisions: Planar clipping/cut geometry uses shared binary64 planar predicates; invalid opening cuts produce findings.
- Approximation: Curved leaves follow the opening's polygon projection; no additional approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Opening geometry and blockers are prepared once and reused across control states rather than rebuilt per evaluation; no hidden global cache exists.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.prepareSlotExtent

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSlotExtent` delegates to `src/internal/part-model/prepareSlotExtent.ts#prepareSlotExtent`, preparing one space's measurements of immutable fillings in receiving slot axes. It accepts the declared measurement context and computes only those extent measurements, no body mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the slot extent measuring function/result is produced.
- Shape construction: No new shape; filling extents are measured in the slot's local axes from immutable geometry.
- Spatial queries: Extents are computed by projecting filling geometry into slot axes; no external spatial search.
- Coupling: Slot axes and filling geometry are coupled in the measurement so all slots share the convention.
- Numerical decisions: Projection extents use binary64 arithmetic; missing fillings yield the helper's documented result.
- Approximation: Measurements are exact extents along the declared slot axes for the filling geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned measuring function captures any prepared slot frame once and reuses it across fills; no module-level cache exists.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.publishPart

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`publishPart` delegates to `src/internal/model-compiler/publishCompiledPart.ts#publishCompiledPart`, keeping an assembled part model with its occurrence data in the installed compiler service publication. It handles every admitted service/compiled/revision input and computes no geometry or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the publication record for the supplied compiled part and revision is produced.
- Shape construction: No shape is constructed; compiled tables are attached to the service publication.
- Spatial queries: No spatial query is performed.
- Coupling: Compiled record and revision are coupled in the publication record so consumers read one revision.
- Numerical decisions: No numerical measurement is involved; revision is carried unchanged.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The publication is stored in the owning compiler service/session state, not in a hidden Geometry cache; repeating publication replaces/updates the service record through the compiler's own revision discipline.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.realizePartAppearance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`realizePartAppearance` delegates to `src/internal/part-model/realizePartAppearance.ts#realizePartAppearance`, realizing a compiled part's display model honoring per-occurrence detail intent and visual seams without altering physical layout, mass tensors, sites or collision solids. It handles every admitted compiled record/options set and computes no mass or inertia; it preserves the compiled physical tables unchanged.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the displayed appearance model with requested detail and seams is produced.
- Shape construction: Drawing forms are realized for chosen details and seam policies; existing compiled solids and cells are reused rather than recomputed.
- Spatial queries: No spatial query is performed; occurrence placements reuse compiled transforms.
- Coupling: Detail overrides, seam requests and occurrence metadata are coupled in the realized scene while physical tables are left untouched.
- Numerical decisions: Drawing coordinates use binary64 form geometry; physical mass and pose numbers are neither recomputed nor mutated.
- Approximation: Visual seams and Low/High detail may replace drawing geometry as requested; physical geometry and mass remain exactly those of the compiled record.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation reuses the compiled record's geometry/sites/solids and local drawing forms rather than rebuilding physical products; a caller-supplied `drawingOf` reuses externally kept meshes. No hidden global cache is used.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.resolveDraw

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolveDraw` delegates to `src/internal/model-draw/drawModel.ts#drawModel`, resolving the sizes of a draw with options, laws, bands, limits and constraints. It handles every admitted declaration/measured input and computes no body mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only resolved draw dimensions/tables and findings are produced.
- Shape construction: No physical solid mesh is built; draw figure dimensions are solved from declared expressions and constraints.
- Spatial queries: No spatial query is performed.
- Coupling: Options, laws, measured values, bands and limits are coupled in the resolution so figure sizes satisfy declared constraints.
- Numerical decisions: Size algebra uses binary64 with unit conversions and declared bounds; unsatisfied constraints become ordered findings.
- Approximation: Figure dimensions are solved from the authored formulas and measured bounds without additional fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each resolution processes its declaration and measured inputs per call without retaining state; no global cache exists.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.resolvePartSpace

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolvePartSpace` delegates to `src/internal/part-model/resolvePartSpace.ts#resolvePartSpace`, compiling and resolving a reusable `IAutoMoviePartSpace` hierarchy including nested spaces, opening installations, stations and active staging replacement suppression. `src/model/IAutoMovieGeometryPartSpaceInput.ts#IAutoMovieGeometryPartSpaceInput` exposes `mass?: "omit" | "rig"`: `"rig"` propagates `mass: "rig"` into every `assemblePartModel` call, which passes `moments: false` into `modelForms`, `bendPartFree` and `compilePartLine` and skips `boundPartMass`, `assembleMass`, `partMatter`, `coverMatter` and `importedBodyMass`, performing zero volume, mass or inertia calculations for placement and animation queries while preserving `"omit"` (deferred `finishPartMass`) and default full weighing when explicitly requested.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: When `input.mass === "rig"` (`wantsRig`), `resolvePartSpace` propagates `mass: "rig"` to `assemblePartModel` and caches the mass-free compiled part under `ICachedAssembly.rig` separately from `omitted` and `full`, so zero volume, centroid, mass or inertia integrals run across the resolved space; when `input.mass === "omit"` tensor aggregation is deferred to `finishPartMass`; when `input.mass` is omitted full physical mass properties are produced as requested.
- Shape construction: Occurrences, openings, ways, static parts and layouts are assembled in authored order; nested references reuse compiled assemblies when provided and compiled parts share prepared geometry inside one resolution.
- Spatial queries: Portals, opening cuts, stations and riding places derive from placed part frames and locations; no unrelated global spatial search is run.
- Coupling: Space paths, occurrence bindings, replacement suppression, opening controls and station clearances are coupled so compiled static geometry and routing identity agree, while physical mass computation is decoupled via `input.mass`.
- Numerical decisions: Placement uses binary64 rigid transforms and scale handling with findings for invalid paths; on `mass: "rig"` no mass or moment values enter form or part validation.
- Approximation: Geometry placement follows the admitted part/space declarations and shared form builders; no extra spatial approximation beyond compiled opening/station geometry is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A resolution keeps a per-call assembly cache (`ICachedAssembly`) keyed by root/scope with separate `rig`, `omitted` and `full` slots so repeated references do not rebuild the same declaration and switching mass modes across `previous` never conflates mass-free and weighed records; path-dependent bindings bypass cache and external resolvers/invalidations fall back to fresh assembly with no module-level hidden cache.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.restExtent

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`restExtent` delegates to `src/internal/model-runtime/restExtent.ts#restExtent`, measuring the axis-aligned rest bounding box of a model's parts in model coordinates. It handles every admitted part list and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the min/max rest extent is produced.
- Shape construction: Extents of each part's geometry are transformed by its rest transform and combined; no new mesh is built.
- Spatial queries: Bounds come from each part's own extent rather than between-shape queries.
- Coupling: Geometry extents and part transforms are coupled in one min/max aggregation.
- Numerical decisions: Transform and extrema use binary64 arithmetic; an empty part list follows the helper's extent convention.
- Approximation: Extents are exact axis-aligned boxes of the part geometry representation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function reads supplied parts once per call with transient accumulator and no cache.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.slotSpans

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`slotSpans` delegates to `src/internal/part-model/slotSpans.ts#slotSpans`, reading the three metric sizes from a prepared slot measurement. It accepts every admitted extent and computes no other physical property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the three span values in metres are produced.
- Shape construction: No shape is constructed; values are read from the slot extent record.
- Spatial queries: No spatial query is performed.
- Coupling: The three axes come from the single slot extent convention.
- Numerical decisions: Stored measurements are returned in binary64 unchanged; no tolerance is introduced.
- Approximation: No approximation beyond the prepared extent measurement.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation reads the supplied extent directly with no cache or mutation.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.transformMassProperties

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`transformMassProperties` delegates to `src/internal/physical-inertia/transformMassProperties.ts#transformMassProperties`, placing a materialized centre and symmetric tensor in a parent frame by translating the center and moving the moment reference with it. It is an explicitly requested standalone mass-property transform; no shape is built and no inertia integral is recomputed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the transformed mass properties record is produced.
- Shape construction: No shape is constructed; only the supplied centre and tensor are transformed.
- Spatial queries: Translation applies the shift vector as a coordinate transform without spatial search.
- Coupling: Centre translation and moment-reference movement share one rigid transform so tensor and centre refer to the same reference frame.
- Numerical decisions: Binary64 translations and tensor rotation/composition follow shared rigid-transform helpers; unrepresentable entries raise RangeError.
- Approximation: The transform is exact for the supplied mass properties up to binary64 rounding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function reads the supplied properties and shift once per call with no retained cache.

- satisfied: true

# src/model/AutoMovieGeometryModel.ts#AutoMovieGeometryModel.visitModelGroups

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`visitModelGroups` delegates to `src/internal/model-runtime/visitCountedGroups.ts#visitCountedGroups` with `holdsChoice` and `holdsGroupCondition` to read indexed bodies contributed by selected model groups in declaration order. It handles every admitted group list/choices and computes no geometry or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only selected group bodies are delivered to the `add` callback with findings through `tell`.
- Shape construction: No shape is constructed; authored group declarations are enumerated.
- Spatial queries: No spatial query is performed.
- Coupling: Choices, group conditions and enabled counts are coupled in the selection decision before `add` sees a body.
- Numerical decisions: Sparse/dense ordinal counting uses exact integer rules and debits provided to the visitor; invalid declarations become findings.
- Approximation: No approximation is introduced; enumeration follows declared group counts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The traversal is per call with no retained cache; generated bodies are delivered directly to the caller's consumer.

- satisfied: true
