# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.prepareModel

[Public definition](../../src/skinning/AutoMovieGeometrySkinKeys.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareModelSkins](../../src/internal/skin-keys/prepareModelSkins.ts) selects unattached skinned meshes that declare a contact, a strain or correctives. It leaves out a skin bound over rigid parts, and names in `lost` every part whose joints, contact carriers or fold links the rig lacks. It serves [recordSkins](../../../compiler/src/internal/staging-skins/recordSkins.ts), [chooseSkinKeys](../../../kinematics/src/internal/skin-keys/chooseSkinKeys.ts) and [prepareModelSkinDrawing](../../../render/src/internal/skeletal-pose/prepareModelSkinDrawing.ts) without a rule for any of them. Each skin gives `signals`, which tell how far each fold, contact pair and driven target has come in a pose. [chooseSkinKeys](../../../kinematics/src/internal/skin-keys/chooseSkinKeys.ts) reads them at every picture of an interval and hands them to the choice of keys. What a key is stays with Kinematics.

Each skin also gives `depends`, the links and coordinates of the rig that its surface reads. [prepareRigFollowingDemand](../../src/internal/rig-pose/prepareRigFollowingDemand.ts) turns them into the coordinates of a rig that the drawn one follows. [prepareDrawnRig](../../../kinematics/src/internal/skin-keys/prepareDrawnRig.ts) asks it at the first demand. [chooseSkinKeys](../../../kinematics/src/internal/skin-keys/chooseSkinKeys.ts) then leaves out the curves that cannot change a skin when it proves that a solved surface holds between two pictures. [sharesSurface](../../../kinematics/src/internal/skin-keys/sharesSurface.ts) compares two poses in `depends` alone and saves the second solve where all bits agree. A skin without `depends` counts every curve that moves. The dressed reader combines its wearer's inputs with the links of its layers, solids and obstacles under the fit contract below.

[src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys skip idle meshes and empty dressing, sharing scale targets across solves](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L71) detects a position or output read for an idle or lost skin. [src/internal/skin-keys/prepareModelSkins.test.ts#a skin names every frame and value of the rig that its surface reads](../../src/internal/skin-keys/prepareModelSkins.test.ts#L85) detects a missing or needless entry of `depends`. [src/internal/skin-keys/prepareModelSkins.test.ts#the signals of a skin are zero where nothing sets in, and tell each fold, pair and driven target apart](../../src/internal/skin-keys/prepareModelSkins.test.ts#L213) compares each signal with a closed value and with the solved displacement at zero. [src/internal/skin-keys/prepareModelSkins.test.ts#a part that names a joint, a carrier or a side of a fold that the rig lacks is lost and stays at rest](../../src/internal/skin-keys/prepareModelSkins.test.ts#L261) checks `lost` for each kind of link.

A skin with contact uses [the common face test](../../src/internal/implicit-surface/holdImplicitOrientation.ts). The first zero of projected area limits the step for each connected patch, including joins between posed regions. The solver reports any remaining push above the field deviation. Model preparation adds no threshold to this static result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only selected parts become skins. The solver, the fitted contact and the list of read coordinates are built at the first request for each. A rig without skins resolves no link bones at a solve. Signals read links, field boxes and weights, and never a vertex, a sampled field or the graph of a fold. A skin with driven targets alone resolves no link bones for them.
- Shape construction: Scale targets are appended to a copy of the mesh, once for each selected part. [listSkinReach](../../src/internal/skin-keys/listSkinReach.ts) limits a corrected surface to the vertices that correctives can move.
- Spatial queries: A contact shares one [prepareImplicitRegionIndex](../../src/internal/implicit-surface/prepareImplicitRegionIndex.ts) per skin. Skins without a contact build none.
- Coupling: One [solveSkinTracks](../../src/internal/skin-keys/solveSkinTracks.ts) call shares the link bones of a pose among all skins. Weights with a declared driver enter the strain, and the remaining weights are laid on its result. The solver and the signals share the onset of a fold in [prepareSkinFoldGains](../../src/internal/skinning/prepareSkinFoldGains.ts) and the placed field boxes in [prepareRegionPlacement](../../src/internal/implicit-surface/prepareRegionPlacement.ts), so they cannot disagree.
- Numerical decisions: [prepareRestingLinks](../../src/internal/skin-keys/prepareRestingLinks.ts) skips the solver where the links stand to each other as at rest. It compares places within [weldDistance](../../src/internal/mesh-topology/weldDistance.ts) of the largest coordinate of the links, so a body far from the origin is recognised too. [src/internal/skin-keys/prepareSkinSolver.test.ts#a resting body some kilometres away is not asked, and a shift of a micrometre in it is](../../src/internal/skin-keys/prepareSkinSolver.test.ts#L91) checks this at two distances. The surface follows from the pose alone. The cited case compares repeated and fresh solves at rest. Moved poses in alternating order have no such comparison here. The signal of a contact pair is zero where the boxes are apart or only touch. The boxes hold the whole fields, so a pair at zero moves no vertex except by a contact on the shared face of the boxes, where both fields end. Two poses with the same bits in `depends` give the same surface bit for bit, as long as the caller hands in no weights. The list holds every named link, every link above a joint of the skin and all that the target weights read, so it can be longer than needed. [src/internal/skin-keys/prepareModelSkins.test.ts#a strained surface keeps every bit while only links move that it does not name](../../src/internal/skin-keys/prepareModelSkins.test.ts#L119) compares such poses. [prepareRigFollowingDemand.test.ts](../../src/internal/rig-pose/prepareRigFollowingDemand.test.ts#L85) moves each coordinate that is not listed and compares the frames for shared, coupled, spread and floor joints.
- Approximation: [roundSolvedSkin](../../src/internal/skin-keys/roundSolvedSkin.ts) stores the displacements of the correctives in steps of 1/32767 of the largest one, so rounding moves a vertex by at most 2.7e-5 of that displacement. It stores normal additions in steps of 1/16383, which turns a unit normal by at most 6e-5 radians. Both lie far below the drawn tolerances of 0.5% of the extent and 0.5 degrees. A normal addition longer than 2 is cut to that length, and the cut counts in `dulled`. The strain solve ends where no vertex can be off by more than the 1 mm of [DRAWN_DEVIATION](../../src/internal/drawn-deviation/DRAWN_DEVIATION.ts), as [prepareSkinPoisson](../../src/internal/skinning/prepareSkinPoisson.ts) derives. A solve that ends earlier states the share of its load that is left. What damped inverses and a held contact leave unmet is stated as `short` and `dulled` of `missed`. [src/internal/skin-keys/prepareSkinSolver.test.ts#a nearly collapsed blend tells how far a fold and a unit normal stay short, and an ordinary one tells nothing](../../src/internal/skin-keys/prepareSkinSolver.test.ts#L117) compares both with what the drawn surface leaves of the asked change. The skin takes its contact fields as the mesh declares them. How near a fitted field lies to its skin is answered under `fitRegion`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller holds the result and may pass it back as `before`. An unchanged rig keeps its poser and rest frames. An unchanged source mesh with the same outputs keeps its whole skin. For any other edit, [IPreparedSkin](../../src/internal/skin-keys/IPreparedSkin.ts) names what each part of the solver reads, and a part whose inputs are the same objects is taken over. The strain reads points, faces and weights. The folds also read the links at rest. The normals of the correctives also read the declared normals. An edit of targets or outputs therefore rebuilds none of the three, and moved links leave the strain. Unchanged points keep the smooth groups, and the reach also needs the same indices and moved list. An edited array has to be a new one, as the definition of `before` states.

[carryFittedContact](../../src/internal/implicit-surface/carryFittedContact.ts) keeps the first fit only for the same contact, indices and vertex count. A fitted region with changed vertices, normals or segment is fitted again from its retained declaration. Unchanged fields keep their grids. A normal change invalidates the surface reader but leaves the rings and seam distances, which depend only on positions and topology. The solver and the signals of one skin read the same carried contact, which is made once. Without `before` every part is prepared at the first solve that needs it. Render passes `before` for an edited shape. Kinematics prepares only where its caller hands in no skins. [recordSkins](../../../compiler/src/internal/staging-skins/recordSkins.ts) in Compiler keeps its answer for an unchanged model and prepares a changed one without `before`, because a record there reads its inputs alone. Where the provider of a rigged model offers a fit, the skins of the wearer have a record of their own. Its input is the rig, the outputs and the parts that need a solver, so an edit of the garments alone leaves it. [packages/compiler/src/internal/staging-skins/recordSkins.test.ts#a new layer and a new fit keep the wearer, while a skin edit and undo use their own solvers](../../../compiler/src/internal/staging-skins/recordSkins.test.ts#L83) counts those preparations. Its result on this source is outstanding.

[src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys skip idle meshes and empty dressing, sharing scale targets across solves](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L71) edits a size, restores it and compares each solve with a fresh preparation. [src/internal/skin-keys/dressModelSkins.test.ts#prepareModelSkins indexes rig readings and coordinates once across many corrective targets](../../src/internal/skin-keys/dressModelSkins.test.ts#L486) detects a repeated reading scan. In Render, [packages/render/src/internal/skeletal-pose/prepareModelSkinDrawingCorrectives.test.ts#keeps the displacements through a live change of shape and rig](../../../render/src/internal/skeletal-pose/prepareModelSkinDrawingCorrectives.test.ts#L305) compares an edited shape and rig with an independent evaluation, and [packages/render/src/internal/skeletal-pose/prepareModelSkinDrawingCorrectives.test.ts#draws the pose that is laid again without solving it, and no earlier one](../../../render/src/internal/skeletal-pose/prepareModelSkinDrawingCorrectives.test.ts#L417) counts solves. [src/internal/skin-keys/prepareModelSkins.test.ts#an edit draws as a fresh preparation, there and back, and keeps the parts that read nothing of it](../../src/internal/skin-keys/prepareModelSkins.test.ts#L146) edits the targets, the outputs, the normals, the links, the weights and one region of a contact, each alone. It names the parts that are taken over, restores each edit and compares every surface with a fresh preparation.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.dressModel

[Public definition](../../src/skinning/AutoMovieGeometrySkinKeys.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[dressModelSkins](../../src/internal/skin-keys/dressModelSkins.ts) adds one skin for all layers and the solids on them, and shares its tracks out to the parts. The caller supplies the fit through `update`, so no garment rule lives here. Without a rig, a wearer, a layer or a drawn layer part it returns the given skins. Parts that follow bound rigid parts, blend by different methods or carry a strain or correctives of their own cannot share one skin and are refused with an error. [recordSkins](../../../compiler/src/internal/staging-skins/recordSkins.ts) uses it for a dressed body. The dressed skin hands on the signals of its wearer. [The update contract](../../../interface/src/garment/IAutoMovieGarmentStretchFit.ts) makes repeated inputs independent of earlier poses. The dependencies include the wearer or its mesh weights and joints, the layers, attached solids, obstacles and their parent links. [The pose replay](../../src/internal/skin-keys/dressModelSkins.test.ts#L209) compares the same pose around a different one and checks that each split track keeps the held interval. [The obstacle case](../../src/internal/skin-keys/dressModelSkins.test.ts#L234) includes its parent and excludes an idle branch.

[src/internal/skin-keys/dressModelSkins.test.ts#garments are drawn where the fit lays them on the posed skin, each part by a track of its own](../../src/internal/skin-keys/dressModelSkins.test.ts#L140) detects a layer placed off the fitted cloth or a wrong wearer surface. [src/internal/skin-keys/dressModelSkins.test.ts#cloth that the fit gives up follows the joints, and the reason is told once](../../src/internal/skin-keys/dressModelSkins.test.ts#L185) detects a lost or repeated finding. [src/internal/skin-keys/dressModelSkins.test.ts#a model without its layers or without a named wearer keeps its skins](../../src/internal/skin-keys/dressModelSkins.test.ts#L478) covers the empty branches. [src/internal/skin-keys/dressModelSkins.test.ts#a garment that is not blended by its links as the others are is refused](../../src/internal/skin-keys/dressModelSkins.test.ts#L355) checks each of the four refusals.

The settled displacement goes back to rest through [restoreSkinOffset](../../src/internal/skinning/restoreSkinOffset.ts). Its limit follows from the drawn tolerance of half a degree, as answered under `prepareFoldOffsets` of `AutoMovieGeometrySkinning`. The operation holds no other threshold than the shared drawn deviation of 1 mm.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Each pose solves the wearer once and hands its unrounded surface and weights to the fit. The link bones of the pose serve the skins, the fit and the lighting, also for a wearer without a solver. [src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys settle a non-empty garment with one wearer solve per pose through edits and undo](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L163) counts the wearer solves and fits.
- Shape construction: Layers and solids are joined into one mesh. [prepareSkinHanging](../../src/internal/skinning/prepareSkinHanging.ts) can widen the rows of each mesh separately, so the join lays all rows to the widest and matches joints by name. Nothing that one mesh states by its own joint or vertex numbers enters the joined skin. [src/internal/skin-keys/dressModelSkins.test.ts#garments are drawn where the fit lays them on the posed skin, each part by a track of its own](../../src/internal/skin-keys/dressModelSkins.test.ts#L140) joins a layer of one influence with a layer and a solid of two in a bent pose. [src/internal/skin-keys/dressModelSkins.test.ts#garments that name their joints in lists and rows of their own are drawn as with one list](../../src/internal/skin-keys/dressModelSkins.test.ts#L324) compares other joint lists and wider rows with one shared list.
- Spatial queries: Each solid searches the nearest cloth face at rest. Each of its vertices searches its nearest face once, and the measure below goes from there to neighbouring faces only as long as the solid crosses their cells. Solids on one layer share one tree. A pose searches nothing. [src/internal/skin-keys/dressModelSkins.test.ts#interleaved riders keep the first nearest face and its weights across poses and new bindings](../../src/internal/skin-keys/dressModelSkins.test.ts#L546) detects a face chosen in another order.
- Coupling: The layers settle together because each lies on those beneath. A solid keeps its places in the frame of its cloth face at rest, and the settled face carries that frame. [src/internal/skin-keys/dressModelSkins.test.ts#a stud turns with the face of the cloth beneath it, and the cloth is lit as it lies](../../src/internal/skin-keys/dressModelSkins.test.ts#L170) and [src/internal/skin-keys/dressModelSkins.test.ts#prepareRider keeps multi-vertex solid riders locked to their cloth face across repeated poses](../../src/internal/skin-keys/dressModelSkins.test.ts#L651) check a turned and a moved face. [src/internal/skin-keys/dressModelSkins.test.ts#garments are drawn where the fit lays them on the posed skin, each part by a track of its own](../../src/internal/skin-keys/dressModelSkins.test.ts#L140) and [src/internal/skin-keys/dressModelSkins.test.ts#cloth that the fit gives up follows the joints, and the reason is told once](../../src/internal/skin-keys/dressModelSkins.test.ts#L185) place the stud from the drawn corners of its cloth face in a bent pose. They detect a stud that the joints alone carry.
- Numerical decisions: [restoreSkinOffset](../../src/internal/skinning/restoreSkinOffset.ts) returns the settled displacement to the rest frame. Under a nearly collapsed linear blend it is damped, and `missed` states the greatest distance that is not reached as `short` and the greatest one of a unit normal as `dulled`. A face without area leaves its solid to the joints. A face that loses its area in a pose has no plane to measure from. The whole distance to its first corner then counts as change, so the report can state too much and never too little. [src/internal/skin-keys/prepareSolidGaps.test.ts#cloth that a pose presses to a line is off by no less than the solid is from it](../../src/internal/skin-keys/prepareSolidGaps.test.ts#L115) and [src/internal/skin-keys/prepareSolidGaps.test.ts#a face without area at rest is passed over to its neighbours](../../src/internal/skin-keys/prepareSolidGaps.test.ts#L128) check both kinds of face. [src/internal/skin-keys/dressModelSkins.test.ts#cloth over a nearly collapsed blend tells how far it and its unit normals stay short, and over an ordinary one nothing](../../src/internal/skin-keys/dressModelSkins.test.ts#L366) compares both with closed values.
- Approximation: The fit writes binary32 buffers. A solid takes the rigid motion of one face, so its distance from that face is the one at rest in every pose, up to rounding, also over an uneven blend. It does not bend with the cloth. [prepareSolidGaps](../../src/internal/skin-keys/prepareSolidGaps.ts) measures in each pose how much the distance changes between the solid and the planes of the cloth faces beneath it. It cuts the faces of the solid at rest by the cell of each cloth face. The cells leave no gap along an edge, also where the cloth bends away. The distance is linear over each piece, so its greatest change lies at a corner of the piece, and all corners are read. Cloth that rises between two vertices of the solid is therefore measured too. Where the change passes the 1 mm of [DRAWN_DEVIATION](../../src/internal/drawn-deviation/DRAWN_DEVIATION.ts), `faults` of `missed` names the solid and the distance. Where more than two edges of the cloth meet, the cells can part by a sliver. The change there differs from that of the piece beside it by at most the width of the sliver times the turn of the face, measured by the change of its unit normal. A place beyond the border of the cloth has no cloth beneath it and no distance to keep. [src/internal/skin-keys/prepareSolidGaps.test.ts#cloth that rises under the middle of one large face is measured there](../../src/internal/skin-keys/prepareSolidGaps.test.ts#L50) and [src/internal/skin-keys/prepareSolidGaps.test.ts#a solid across a fold is measured on both sides of it, over and under it](../../src/internal/skin-keys/prepareSolidGaps.test.ts#L62) compare the change with closed distances. [src/internal/skin-keys/dressModelSkins.test.ts#a solid across a fold of the cloth tells by how much its distance changes, from a millimetre up](../../src/internal/skin-keys/dressModelSkins.test.ts#L609) reads the finding below and above the limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned skins own the joined mesh, its evaluator and the places of each solid in the frame of its face. The solids of one layer share one search and one preparation of the cells of its faces. The cuts are made at binding, and a pose only reads their corners. The wearer skins and poser are kept as they are, and the wearer is solved once for a pose. The garments are blended once for a pose that is solved and lit together. The fit starts from that blend, its matrices carry the settled places back to rest, and [prepareSkinNormalChange](../../src/internal/skinning/prepareSkinNormalChange.ts) reads both for the light. A surface that is lit later is blended again, because a solved surface does not keep the blend. [src/internal/skin-keys/dressModelSkins.test.ts#a dressed pose that is solved, held and lit later is the one that is drawn at once](../../src/internal/skin-keys/dressModelSkins.test.ts#L310) compares both ways bit by bit, with another pose between the two steps.

[The sewn digit control](../../../human/src/internal/model/dressingContacts.test.ts) uses a chart weighted to the fixed link beside a separate mesh. Only the fitted chart receives a track. Rest positions plus its shifts must match the checked layer through a quarter turn and return. The two seam copies, signed face areas and diagonal length check the same chart independently of lighting. The [registered wardrobe comparison](../../../motions/src/executable/cases/staged/wardrobeCases.test.ts) takes a fitted layer, the wearer's rig and the draw mesh from the same request. It applies each solved shift before skinning at the requested pose and compares the resulting coordinates with the fit within one micrometre. The case also checks the declared stretch on the stitches and exact replay when the hand reopens. Execution of that full comparison remains unverified.

All layers and solids are one mesh that settles together, so a changed layer changes the mesh and needs a new call. The call keeps nothing outside its answer, so an undo gives what a fresh dressing gives. [src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys settle a non-empty garment with one wearer solve per pose through edits and undo](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L163) edits and restores the lift, compares each with a fresh dressing and checks that no wearer solve runs at binding. [src/internal/skin-keys/dressModelSkins.test.ts#layers that lie on each other follow an edit of the lowest one and its undo](../../src/internal/skin-keys/dressModelSkins.test.ts#L394) edits and restores the lowest of three layers. [src/internal/skin-keys/dressModelSkins.test.ts#cloth lies on a wearer that is only scaled, through an edit of the scale and its undo](../../src/internal/skin-keys/dressModelSkins.test.ts#L434) compares the skin that the fit is given with closed places at two scales and back. No case counts the blends of a pose.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.prepareGarmentFit

[Public definition](../../src/skinning/AutoMovieGeometrySkinKeys.ts).

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareGarmentFit](../../src/internal/skin-keys/prepareGarmentFit.ts) binds the parts, outputs, prepared skins and fit to a query of one pose. It returns the layer positions and the supplied fitter's report, including findings when the fit fails. Geometry supplies posed meshes. The fitter owns garment behaviour. [registerFitting](../../../compiler/src/internal/staging-compilation/registerFitting.ts) uses this distinction when checking a staging. Any named skinned wearer can carry the layers. With no poser, wearer mesh or layers there is no query. The optional observer belongs to the read. Geometry reports the frame reads, binary64 mesh placements and temporary numeric buffers it dispatches. Compiler owns binary32 layer writes and their reservations. The observer does not change a fit, decide a budget or enter a prepared key.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [The two-layer check](../../src/internal/skin-keys/dressModelSkins.test.ts#L234) counts zero updates at preparation and one per posed query. It covers an absent wearer, empty layers and absent parts. The query builds no tracks, lighting, solid bindings or distance cells.
- Shape construction: The reader starts each layer at its posed mesh or at the declared positions if its mesh is absent. The check compares an unwritten layer with an independent draw and tests written coordinates against the wearer and a separate obstacle.
- Spatial queries: Part names select the meshes once. The positions used by the callback need no nearest-face search for a solid accessory.
- Coupling: [prepareGarmentWearer](../../src/internal/skin-keys/prepareGarmentWearer.ts) places the body with its weights and corrections and puts the named obstacles in the same frame. One update sees every layer in order with contact reporting enabled. A failed update returns its actual layers and original report. The fifth argument passes the current observer unchanged to [the fitter](../../../physics/src/internal/dressing/bindDressingFit.ts). The [separate coverage query](../../../physics/src/internal/dressing/coverDressing.ts) supplies its own draw buffers, accounts for those writes and requests failure descriptions in the sixth slot.
- Numerical decisions: The same joint transforms as for drawing set the initial positions. The fitter decides all contact thresholds. No further sign or distance decision enters the returned report.
- Approximation: The update takes binary32 layer buffers. Each initial component is rounded once from the placed position. The returned buffers are those the fitter wrote. No key quantization or interpolation enters this query.

The boundary control in `src/internal/skin-keys/dressModelSkins.test.ts#a fit charges only the current pose and releases scratch after refusal and failure` compares the ordinary and observed poses. Three links read 21 frame components. Two charts write 18 components into one 9-component buffer, then read those 18 for the copy. The body writes 18 components and one present obstacle writes 9. This gives 66 component operations and 672 bytes traversed at this boundary. No buffer is made for the absent obstacle. A missing chart mesh reads its declared binary64 positions instead. On a corrected body the reader also accounts for reach indices, selected corrections, contact shift indices, offsets written, read and added, and the full offset stream used by the placement. These counts describe the reader's arrays. They do not measure internal blend arithmetic, a skin solver or the supplied fitter.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The bound query keeps the given poser, rest frames, body solver and prepared mesh readers. A changed pose uses those readers again. Each answer owns new layer buffers so later writes cannot alter a previous result. [The obstacle and failure control](../../src/internal/skin-keys/dressModelSkins.test.ts#L234) reads a bend, the rest pose and the bend again, compares the layer bits and checks report identity. A changed mesh or fitter takes a new binding. No binding is stored on the model or outside the returned query.

The reader shares one binary64 placement array across charts, sized to the largest chart. Its read-only `placementBytes` getter returns zero until allocation and then the array's actual byte length. Compiler can sample it after either a successful read or a thrown fit. A refusal before allocation leaves the size at zero. The first observed allocation stays reserved through the update. Later calls reuse the array. The observer for one call is never retained.

The control above counts 72 bytes of placement, 144 for the body and 72 for the obstacle. The cold peak is 288 bytes, including when the fitter throws. The warm call needs 216 fresh bytes. Its 215-byte limit refuses the obstacle before dispatch. Both failures release every outstanding reservation. The first array survives a fitter failure and the next call reserves only the body and obstacle. An offset buffer exists only for a solved skin and ends after that placement.

[The two contact upgrades](../../../human/src/internal/model/dressingContacts.test.ts) compare an ordinary read and a contact read with independent fits at rest and after a translation of two metres. On these held panels the clearance check already prepared the physical points. The upgrade dispatches two gap preparations and three measurements. A second contact request compares coordinates and copies the saved draw and report without those five operations. A refused measurement leaves the previous plain report intact for retry. [The coverage control](../../../physics/src/internal/dressing/measureDressingCoverage.test.ts) compares cold and warm reads after a refused neutral sweep. These charges measure transfers and dispatches at the fitter boundary. Solver arithmetic and the storage still held between calls are separate.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.addScaleTargets

[Public definition](../../src/skinning/AutoMovieGeometrySkinKeys.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[addSkinScaleTargets](../../src/internal/skin-keys/addSkinScaleTargets.ts) serves one part. An attached part, an analytic shape or a mesh without a skin returns before any output is read. [dressModelSkins](../../src/internal/skin-keys/dressModelSkins.ts) uses it for a wearer that has no solver.

[src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys skip idle meshes and empty dressing, sharing scale targets across solves](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L71) checks the name and a coordinate of the added target and that the source mesh stays without targets. [src/internal/skin-keys/addSkinScaleTargets.test.ts#gives a skin one target for each axis that scales it, and leaves every other part alone](../../src/internal/skin-keys/addSkinScaleTargets.test.ts#L16) checks that an attached part, an unskinned part and a part without an output come back as they are. The grouped form of the same operation serves the solved and the drawn models of [prepareModelSkins](../../src/internal/skin-keys/prepareModelSkins.ts) and [buildModelTemplate](../../../render/src/internal/scene-assembly/buildModelTemplate.ts).

The input is one part and the scales that its model declares. The result is the same part with morph targets, which is a shape and part of the model runtime that Geometry owns. The value of a channel stays with the pose. Any part and any of the three axes are accepted, and no threshold is set. The case cited last under calculation scales another mesh along one, two and three axes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One pass over the outputs sums the factor of each channel on each axis of the part. Without one, the part comes back unchanged and no buffer is made.
- Shape construction: [withScaleTargets](../../src/internal/skin-keys/withScaleTargets.ts) writes one position and one normal buffer for each distinct axis. Axes that every channel scales alike form one group, and the first axis of a group carries its normal target. The axes at rest form a group too. With three groups, each pair of channels whose product turns the normal gets one more target, which moves no place.
- Spatial queries: None. Each buffer copies one coordinate of every vertex.
- Coupling: The target carries the name of [skinScaleTarget](../../src/internal/skin-keys/skinScaleTarget.ts), which [prepareTargetShares](../../src/internal/rig-pose/prepareTargetShares.ts) also reads. A target for a pair of channels states its own weight as the product of their values, which [prepareSharedWeights](../../src/internal/rig-pose/prepareSharedWeights.ts) evaluates for the solver and the drawing alike.
- Numerical decisions: Positions and normals are stored in binary32, as they are drawn. Repeated axes collapse to one target, as the case cited last under ownership checks. The value of a channel enters a product through a curve that returns it exactly from zero up to 2^26. Below minus one it rounds by less than 2^-24, the rounding of a stored normal.
- Approximation: The position target is linear in the scale and adds no error beyond storage. The normal targets give the exact direction. With one or two groups they add up to it. With three, the component along one axis is `n (1 + v) (1 + w)` for the weights of the other two. The groups give `n (1 + v + w)`, and the targets for pairs of channels give the rest `n v w`. [src/internal/skin-keys/addSkinScaleTargets.test.ts#a skin that is scaled unevenly keeps the direction of its normals](../../src/internal/skin-keys/addSkinScaleTargets.test.ts#L39) compares uneven scales with the closed direction.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call keeps nothing. A caller with several parts uses `prepareScaleTargets`, which reads the outputs once. [src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys skip idle meshes and empty dressing, sharing scale targets across solves](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L71) edits the size and restores it, and compares the solved mesh with this result each time. The result depends on the part and the outputs alone, and the source mesh is not changed.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.scaleTarget

[Public definition](../../src/skinning/AutoMovieGeometrySkinKeys.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[skinScaleTarget](../../src/internal/skin-keys/skinScaleTarget.ts) is the one place that names a scale target. [withScaleTargets](../../src/internal/skin-keys/withScaleTargets.ts) writes the name and [prepareTargetShares](../../src/internal/rig-pose/prepareTargetShares.ts) looks it up. In Render, [prepareRigOutputs](../../../render/src/internal/skeletal-pose/prepareRigOutputs.ts) reads the drawn weight through it. It accepts any part and axis.

[src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys skip idle meshes and empty dressing, sharing scale targets across solves](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L71) compares the written name with this one and reads the scale channel through it. [src/skinning/AutoMovieGeometrySkinKeys.test.ts#one grouping of the outputs scales every part along its own axes, and reads each output once](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L223) compares the written names of all three axes with stated ones and checks that three parts with similar names never share one. A morph target that a model declares under such a name would join the scale, and model validation does not refuse it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed, nothing to skip. The name depends on the part and the axis alone. No mesh is read.
- Shape construction: Not applicable. The operation returns text.
- Spatial queries: Not applicable. No place is asked for.
- Coupling: Reviewed and applied. The writer and the readers call the same function, so they cannot disagree on a spelling. The axis is one letter and a space ends it, so two different pairs of part and axis never give one name.
- Numerical decisions: Not applicable. No number is read.
- Approximation: Not applicable. No number is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Joining two words costs less than a table of them, so nothing is prepared or kept. The name is made from the arguments alone, so an edit and its undo give the name of a fresh call. No shape is built that an edit could leave out of date.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.listShares

[Public definition](../../src/skinning/AutoMovieGeometrySkinKeys.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[listTargetShares](../../src/internal/rig-pose/listTargetShares.ts) serves one mesh and delegates to [prepareTargetShares](../../src/internal/rig-pose/prepareTargetShares.ts). An empty list of names reads no output. [prepareShapeWeights](../../src/internal/rig-pose/prepareShapeWeights.ts) uses it for the weights of any drawn mesh, such as a wearer without a solver.

[src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys group each output once, retaining order and exact-case priority](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L24) detects a changed order, a repeated output read and a spelling matched to the wrong channel.

The input is the target names of one mesh, the coordinates of a rig and the outputs of its model. The result names the channels and factors of each target. It reads what the model declares and no value of a pose, so it belongs to the model runtime of Geometry. The names come from the caller, and no channel or part is known here. Several meshes on one rig are the request of `prepareShares`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Each output is read once and the channels are passed over twice, whatever the number of names. The cited case counts one read for each of 8 and 16 outputs over as many names. A scan for each name would read their product.
- Shape construction: Not applicable. The answer lists channels and factors.
- Spatial queries: Not applicable. Names are found through maps.
- Coupling: Reviewed, nothing to separate. A channel with any stated output moves only its stated targets, so it is not also matched by its name.
- Numerical decisions: Factors are returned as declared, with the sign of zero. The cited case compares factors 0, 2 and negative zero and three spellings of one name with stated answers.
- Approximation: Not applicable. No number is rounded or fitted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call keeps nothing, so an edited output and its undo are read again. The cited case edits a factor on the same rig three times and compares each answer with a stated one. A caller with several meshes uses `prepareShares`. This entry calls the same function, so the two cannot differ in a spelling.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.prepareMiss

[Public definition](../../src/skinning/AutoMovieGeometrySkinKeys.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareSkinKeyMiss](../../src/internal/skin-keys/prepareSkinKeyMiss.ts) measures how far a solved surface lies from the line between two others. [chooseSkinKeys](../../../kinematics/src/internal/skin-keys/chooseSkinKeys.ts) decides from it where a key is needed. The measure holds no rule about keys.

[src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys measure only reached displacements across the limit and clear earlier corrections](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L126) detects a changed ratio, an extra vertex visit and a correction left from the call before. [packages/render/src/internal/skeletal-pose/prepareModelSkinDrawingCorrectives.test.ts#the keys of a motion hold the solved positions and what is added to the normals](../../../render/src/internal/skeletal-pose/prepareModelSkinDrawingCorrectives.test.ts#L231) reaches the chosen keys of a consumer. Its result on this source is outstanding. The caller gives the reach and the limit of each vertex, so the measure holds no threshold.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Only the reach and the displaced vertices of the three surfaces are visited. The cited case reads five limits in five calls with 8 and with 16 vertices, where a pass over all vertices would read 40 and 80. A surface without correctives counts as zero displacement.
- Shape construction: Reviewed and applied. Stored displacements are compared before skinning, so no surface is posed.
- Spatial queries: Not applicable. No place is searched.
- Coupling: Reviewed and applied. Correctives and contact shifts of one vertex are summed before its distance is taken. A vertex that occurs in several lists is measured once, because its sum is cleared at the first visit.
- Numerical decisions: One square root serves all vertices in the normal range. Outside it the distance is divided by the limit before squaring. The cited case covers scales of 1e-200, 1 and 1e200. [src/internal/skin-keys/prepareSkinKeyMiss.test.ts#measures the farthest vertex from the line between two surfaces](../../src/internal/skin-keys/prepareSkinKeyMiss.test.ts#L30) and [src/internal/skin-keys/prepareSkinKeyMiss.test.ts#measures each vertex by its own limit](../../src/internal/skin-keys/prepareSkinKeyMiss.test.ts#L45) compare correctives and shifts at a quarter of the way with distances worked out by hand.
- Approximation: Displacements are measured in the rest frame, in the units in which they are stored. A drawn picture blends the displacements of two keys and then applies the blend of its own pose. So the drawn distance is the matrix of that blend times the distance measured here. The matrix is a mean of rotations with weights that sum to one, or one rotation for dual quaternions, because [prepareJointTransforms](../../src/internal/skinning/prepareJointTransforms.ts) carries no scale. It lengthens nothing, so the measure bounds the drawn distance up to rounding. Between two pictures nothing is measured, and Kinematics chooses the pictures.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The measure owns one buffer of sums that is zero between calls. Every sum is written at a vertex of the reach or of the three lists, and the same call clears it there. The cited case follows a corrected surface with contact shifts alone, changes the shift, restores it and gets the stated ratio each time. The reach and the limits are read again in each call. Another number of vertices needs a new preparation.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.describe

[Public definition](../../src/skinning/AutoMovieGeometrySkinKeys.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[writePlainBytes](../../src/internal/plain-content/writePlainBytes.ts) writes the bytes that a digest of plain data reads. It names the kind and length of each value and refuses an object that is no plain data. The digest and its storage stay with the caller. No kind of data is tied to a skin, a model or a stage.

The result is a headless record that a digest reads, and Geometry owns those codecs. `AutoMovieGeometryPlainContentOperations.writePlainBytes` is another public name of the same implementation, and the definition of `describe` says so. The calculation exists once, so the two names cannot give different bytes. [keepStageResults](../../../host/src/internal/page/keepStageResults.ts) reads it by the other name for the results of a stage.

[src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys describe distinct text and visit each field once through edits](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L149) detects equal bytes for different text and a repeated field read. [src/internal/plain-content/writePlainBytes.test.ts#differs for every pair of different data](../../src/internal/plain-content/writePlainBytes.test.ts#L7) compares unrelated kinds of data, with maps, sets and typed arrays. [src/internal/plain-content/writePlainBytes.test.ts#reads a view alone, and data beyond its first buffer](../../src/internal/plain-content/writePlainBytes.test.ts#L18) checks the refusals.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Each field is read once, which the cited case counts for 128 and 256 fields. Repeated text is encoded once per call.
- Shape construction: Not applicable. No shape is built.
- Spatial queries: Not applicable. No place is asked for.
- Coupling: Fields, entries and members keep their own order, so two orders of the same fields give different bytes. A digest can then miss a reuse. Each value starts with its kind and its length, so the bytes of plain data can be read back in one way only, and different data never share them.
- Numerical decisions: Numbers are written as binary64 with the sign of zero. An unpaired surrogate is written by code units, because the encoder would replace it. The cited case compares it with the replacement character.
- Approximation: Not applicable. No number is rounded. The bytes of typed arrays and of lists of numbers follow the byte order of the host. The definition states no other host, and the digests of [keepStageResults](../../../host/src/internal/page/keepStageResults.ts) name files in a local folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The encoded texts belong to one call. The buffer at least doubles when it is full, so all growth copies together stay below the final capacity. [writePlainBytes](../../src/internal/plain-content/writePlainBytes.ts) optionally reserves the initial 4096 bytes, then holds the old and new backing together through each copy. Each distinct well-formed text reserves its UTF-8 length once. Numeric lists hold eight bytes per entry through the copy. A refusal releases acquired scratch. Host's [keepStageResults](../../../host/src/internal/page/keepStageResults.ts) holds the remaining store through the digest and drops outstanding reservations in its cleanup. These charges describe backing stores, excluding the JavaScript object graph.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.prepareScaleTargets

[Public definition](../../src/skinning/AutoMovieGeometrySkinKeys.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareScaleTargets](../../src/internal/skin-keys/prepareScaleTargets.ts) groups scale axes by part for [prepareModelSkins](../../src/internal/skin-keys/prepareModelSkins.ts) and [buildModelTemplate](../../../render/src/internal/scene-assembly/buildModelTemplate.ts). [src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys skip idle meshes and empty dressing, sharing scale targets across solves](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L71) checks skipped outputs, source isolation and the first scaled coordinate. [src/skinning/AutoMovieGeometrySkinKeys.test.ts#one grouping of the outputs scales every part along its own axes, and reads each output once](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L223) compares the targets of three parts, one with a repeated axis, with stated ones. The scales are declared by the model, and no part is named here.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Index scale destinations once. Only a requested unattached skinned mesh with matching axes needs target buffers.
- Shape construction: [withScaleTargets](../../src/internal/skin-keys/withScaleTargets.ts) appends one target for each distinct axis in first declaration order. Targets for pairs of channels follow where three groups of axes ask for them. Existing targets survive.
- Spatial queries: Axis projection reads the corresponding packed coordinate. No proximity or containment query enters this operation.
- Coupling: [skinScaleTarget](../../src/internal/skin-keys/skinScaleTarget.ts) supplies the same name to the target writer and channel reader.
- Numerical decisions: Rest coordinates and the normals without the components of their group are stored in Float32 arrays. Missing normals are derived from the original faces. Factors of one channel on one axis are summed before axes are compared. [src/internal/skin-keys/addSkinScaleTargets.test.ts#gives a skin one target for each axis that scales it, and leaves every other part alone](../../src/internal/skin-keys/addSkinScaleTargets.test.ts#L16) compares both buffers of each axis with stated numbers.
- Approximation: Position change is linear in scale relative to unity. The normal targets give the exact direction for any scales, as derived under `addScaleTargets`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned closure owns its factors by part, axis and channel. It reads the supplied part on each call and keeps no mesh, so the order of the parts does not matter. [prepareModelSkins](../../src/internal/skin-keys/prepareModelSkins.ts) makes one grouping at the first skin that it prepares anew, and [buildModelTemplate](../../../render/src/internal/scene-assembly/buildModelTemplate.ts) makes one for all parts of a template. Changed outputs need a new grouping, which costs one pass over them. Factors are summed into new maps, so the outputs are not changed and an undo gives the first targets again. The multi-part case cited under ownership asks one grouping for each part twice, in both orders, and counts one read of each output.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.prepareShares

[Public definition](../../src/skinning/AutoMovieGeometrySkinKeys.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareTargetShares](../../src/internal/rig-pose/prepareTargetShares.ts) indexes channel numbers and explicit outputs for [prepareModelSkins](../../src/internal/skin-keys/prepareModelSkins.ts) and [prepareRigOutputs](../../../render/src/internal/skeletal-pose/prepareRigOutputs.ts). [src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys group each output once, retaining order and exact-case priority](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L24) checks order, exact spelling and output reads through the standalone adapter. [src/skinning/AutoMovieGeometrySkinKeys.test.ts#one binding of the outputs gives each mesh the channels that its own spellings ask for](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L56) compares three lists of names on one binding with stated answers. Channels and outputs come from the model, and no channel is named here.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Outputs are grouped by target once, when the binding is made. The case cited above counts one read for each output at two sizes. Only channels without an output are matched by their name.
- Shape construction: Not applicable. Shares name the channels of a target, and no vertex is read.
- Spatial queries: Not applicable. Stated targets are found by exact names, the others by a map of names in lower case.
- Coupling: Reviewed and applied. The outputs are the same for all meshes and are read once. The spellings belong to one mesh and are resolved for each. [prepareSharedWeights](../../src/internal/rig-pose/prepareSharedWeights.ts) assigns weight slots from the ordered shares.
- Numerical decisions: Factors keep their value and the order of their declaration. A channel that is matched by name adds one, where its exact name is a target of the mesh or no target of the mesh has it. The case cited above compares three spellings of one name with stated answers through `listShares`, which calls this function.
- Approximation: Not applicable. No number is rounded or fitted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The binding writes its maps only while it is made. Each list of names is resolved from them into new records, so neither the order of the meshes nor an edit of an answer reaches a later one. [prepareModelSkins](../../src/internal/skin-keys/prepareModelSkins.ts) makes one binding for all skins of a preparation, at the first mesh with targets, and [prepareRigOutputs](../../../render/src/internal/skeletal-pose/prepareRigOutputs.ts) makes one for a drawn rig. Changed outputs or channels need a new binding, which costs one pass. The first case cited under ownership edits a factor and binds again for each answer. The second one asks one binding for three meshes twice in turn.

- satisfied: true
