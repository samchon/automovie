# AutoMovie and Godot feature comparison

AutoMovie compiles a scripted performance into scenes, sampled motion, review frames and film deliverables. Godot runs interactive applications. Their closest overlap is the path from a model and its animation to a rendered frame. The largest differences concern who controls time, how an author describes an action and what the system delivers.

| Feature group | Entries | What the entries count |
| --- | ---: | --- |
| [Shared](#shared) | 86 | A common operation with different inputs, scope or execution models |
| [AutoMovie only](#automovie-only) | 76 | Production or modeling tasks with no direct Godot counterpart found |
| [Godot only](#godot-only) | 88 | Engine or editor facilities with no direct AutoMovie counterpart found |

## Where the boundary falls

| Task | AutoMovie | Godot |
| --- | --- | --- |
| Stage a handoff | Declare participants, ownership, grip and timing. The planner can reject an infeasible action. | Combine clips, attachment nodes, inverse kinematics and game logic. The project defines ownership and success. |
| Build a human | Generate surfaces, skin and a rig from measurements. Reuse a prepared archive. | Import or construct a mesh, map a skeleton and animate bones and blend shapes. A humanoid profile describes bones. |
| Model a room | Resolve walls, openings, service runs and clearances. Derive drawings and quantities. | Arrange scene nodes, grid cells, meshes and collision shapes. The project supplies building semantics. |
| Produce a film | Compile shots and edit points. Render guide passes, mix dialogue and check encoded media. | Record a running scene at a fixed frame rate. The project supplies shot planning and delivery checks. |
| Ship an interactive product | Mount the viewer in a browser and drive it from a host application. | Export a project with input handling, a live scene tree and platform-specific runtime services. |

## Scope and method

The snapshots are [AutoMovie](https://github.com/samchon/automovie/tree/522c2949308c6e3b47ceee6823f3662ca44ecac8) at `522c2949308c6e3b47ceee6823f3662ca44ecac8` and [Godot](https://github.com/godotengine/godot/tree/7c97c297793ce4711679491d34693a5719a79ebe) at `7c97c297793ce4711679491d34693a5719a79ebe` ([4.8 RC](https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/version.py)). The comparison uses the two local source trees. Each link below opens the corresponding revision.

The unit is an author or developer task. Each of the 250 rows counts once. A shared operation can have a separate, narrower capability on one side. For example, both produce video. Only the AutoMovie tree specifies the listed MP4 delivery checks. These counts give the size of the inventory. They do not measure completeness, performance or implementation effort.

AutoMovie coverage includes the contracts in `interface`, the computations in `core`, the `human`, `motions` and `archetypes` libraries, `ingest`, `recovery`, `render`, `viewer`, `cli`, `template` and the optional review integration. Links starting with `IAutoMovie` identify contracts. A contract describes what a caller can request or receive. A link into an internal module identifies implementation machinery.

Godot coverage includes core, scene, servers, modules, editor, drivers and platform code. Class links open the engine's API descriptions. Build modules and platform features depend on the selected export and build settings.

The comparison includes functionality exposed through dependencies such as Three.js, FFmpeg and Jolt. It excludes unrelated dependency APIs, third-party add-ons, project scripts, gallery examples, experimental trees and the separate examples repository. A scripted workaround does not count as a built-in capability. The film guidance rows cover data prepared for external diffusion or speech systems. They imply no bundled generative model.

The review compared package exports with class and module inventories, then checked source paths and alternate names for potential overlaps. A negative finding is limited to these snapshots. Runtime behavior and visual results remain unverified. The inventory groups related APIs and omits individual overloads, content variants and platform permutations.

## Shared

### Runtime and authoring

| ID | Task | AutoMovie | Godot | Scope difference |
| --- | --- | --- | --- | --- |
| S01 | Property interpolation | [AutoMovieCoreMotionSampling][src1] | [Tween][src2] | Evaluate authored motion by time versus scheduling interpolated properties. |
| S02 | Project creation | [AutoMovieCliScaffold][src3] | [project_dialog.cpp][src4] | CLI generates a TypeScript production. Godot projects load engine settings and a main scene. |
| S03 | Scene graph | [IAutoMovieSceneNode][src5] | [Node][src6] | Resolve authored scene data versus a live node tree with lifecycle callbacks. |
| S04 | Reusable objects | [AutoMovieCoreModel][src7] | [PackedScene][src8] | Model data and placements versus serialized node subtrees. |
| S05 | Transform hierarchy | [AutoMovieCoreRigidTransform][src9] | [Node3D][src10] | Rigid transforms versus local and global node transforms including scale. |
| S06 | Vector and matrix math | [AutoMovieCoreMatrix4][src11] | [Projection][src12] | Matrix and projection operations. Coordinate and storage conventions require conversion. |
| S07 | Rotation interpolation | [AutoMovieCoreQuaternion][src13] | [Quaternion][src14] | Quaternion operations underlie pose sampling in both. |
| S08 | Random streams | [AutoMovieCoreRandom][src15] | [RandomNumberGenerator][src16] | Reproducible draws do not imply matching sequences across engines. |
| S09 | Validation | [AutoMovieCoreShotContract][src17] | [Node][src6] | Shot constraints versus per-node configuration warnings. |
| S10 | Command-line execution | [AutoMovieCliCommand][src18] | [main.cpp][src19] | Production commands versus running projects and scripts from the engine. |
| S11 | Workers | [createHumanSkinContactWorkerPool][src20] | [WorkerThreadPool][src21] | Host-managed skin contact workers versus a public task pool. |
| S12 | Inspection | [AutoMovieViewerInspector][src22] | [EditorInspector][src23] | Scene paths and findings versus live object properties and editing. |
| S13 | Performance reporting | [AutoMovieCoreRenderMeasure][src24] | [Performance][src25] | Inventory and render cost versus runtime monitors. |

### Geometry and assets

| ID | Task | AutoMovie | Godot | Scope difference |
| --- | --- | --- | --- | --- |
| S14 | Primitive shapes | [box][src26] | [PrimitiveMesh][src27] | Generated geometry versus reusable mesh resources. |
| S15 | Procedural triangle meshes | [AutoMovieCoreSolidMeshTessellate][src28] | [ArrayMesh][src29] | Tessellation produces mesh data. Godot accepts vertex and index arrays. |
| S16 | Curve paths | [AutoMovieCoreSpline][src30] | [Curve3D][src31] | Numeric splines versus editable Bézier curves and baked samples. |
| S17 | Profile extrusion | [AutoMovieCoreSweep][src32] | [CSGPolygon3D][src33] | Sweep guides and profiles versus polygon depth, spin and path modes. |
| S18 | Solid combination | [AutoMovieCoreSolidMerge][src34] | [CSGCombiner3D][src35] | Construction boundaries versus a tree of constructive solid geometry operations. |
| S19 | Solid subtraction | [AutoMovieCoreSolidDiff][src36] | [CSGShape3D][src37] | Both expose subtraction. Their input solids and output seams differ. |
| S20 | Geometric intersections | [AutoMovieCoreSolidIntersection][src38] | [Geometry3D][src39] | Surface intersection traces versus geometric intersection utilities. |
| S21 | Spatial queries | [AutoMovieCoreGeometry][src40] | [RayCast3D][src41] | Cast rays into meshes versus query the physics space. |
| S22 | Convex hulls | [AutoMovieCorePhysicalHull][src42] | [ConvexPolygonShape3D][src43] | Query physical hulls versus construct a collision shape from points. |
| S23 | Height fields | [AutoMovieCoreWorld][src44] | [HeightMapShape3D][src45] | Authored terrain and ground queries versus a height-based collision shape. |
| S24 | Asset decoding | [AutoMovieIngestExternalModel][src46] | [GLTFDocument][src47] | glTF and GLB admission versus scene import and export. |
| S25 | Embedded animations | [AutoMovieIngestExternalModel][src46] | [GLTFAnimation][src48] | Adopt motion from model bytes versus an interchange track representation. |
| S26 | Image data | [AutoMovieIngestPpmImage][src49] | [Image][src50] | A PPM decoder versus a general raster image API. |
| S27 | Font data | [AutoMovieIngestFont][src51] | [FontFile][src52] | TrueType decoding versus a font resource and its rendering settings. |
| S28 | Texture loading | [AutoMovieRenderTextureLoader][src53] | [Texture2D][src54] | Resolve texture assets for Three.js versus an engine texture resource. |

### Rendering

| ID | Task | AutoMovie | Godot | Scope difference |
| --- | --- | --- | --- | --- |
| S29 | 3D cameras | [AutoMovieCoreCamera][src55] | [Camera3D][src56] | Planned camera state versus a viewport camera node. |
| S30 | Lens controls | [IAutoMovieFilmOptics][src57] | [CameraAttributesPhysical][src58] | Film optics settings versus a physical camera model. Controls differ. |
| S31 | Visibility | [AutoMovieCoreProjection][src59] | [Camera3D][src56] | Projection and frustum tests against staged subjects versus viewport tests. |
| S32 | Light sources | [AutoMovieRenderSceneLighting][src60] | [Light3D][src61] | Apply light states versus scene light nodes. |
| S33 | Shadows | [AutoMovieRenderSceneShadow][src62] | [Light3D][src61] | Shadow configuration and resources depend on each renderer. |
| S34 | Environment lighting | [AutoMovieRenderSceneEnvironment][src63] | [WorldEnvironment][src64] | Three.js environment setup versus an environment resource. |
| S35 | Participating media | [AutoMovieRenderMedium][src65] | [FogVolume][src66] | Film medium shading versus a spatial fog volume. |
| S36 | Physical materials | [IAutoMovieMaterial][src67] | [BaseMaterial3D][src68] | Metallic and roughness parameters overlap. Extensions and shading models vary. |
| S37 | Shader customization | [AutoMovieRenderProceduralShading][src69] | [ShaderMaterial][src70] | Product shaders for procedural surfaces versus a general shader resource. |
| S38 | Subsurface shading | [AutoMovieRenderSubsurfaceShading][src71] | [BaseMaterial3D][src68] | Different approximations for light scattering beneath a surface. |
| S39 | Material detail | [AutoMovieRenderDetailNormalShading][src72] | [BaseMaterial3D][src68] | Detail normals modify surface shading in both. |
| S40 | Surface graphics | [AutoMovieRenderSurfaceGraphic][src73] | [Decal][src74] | Layered images and text on surfaces versus projected textures. |
| S41 | Instancing | [AutoMovieRenderInstanceSet][src75] | [MultiMesh][src76] | Repeated mesh placements share rendering resources. |
| S42 | Level of detail | [IAutoMovieModelLod][src77] | [ImporterMesh][src78] | Authored population tiers versus generated mesh levels. |
| S43 | Particle effects | [AutoMovieRenderEffect][src79] | [GPUParticles3D][src80] | Prepared effect recipes versus GPU particle systems. |
| S44 | Exposure | [AutoMovieCoreExposure][src81] | [CameraAttributes][src82] | Film metering versus camera exposure controls. |
| S45 | Post-processing | [AutoMovieRenderFilmResponseStage][src83] | [Environment][src84] | Film response versus environment post-processing settings. |
| S46 | Offscreen rendering | [AutoMovieRenderSceneFramebuffer][src85] | [SubViewport][src86] | Renderer targets versus independent viewports. |
| S47 | Text rendering | [AutoMovieRenderTypography][src87] | [Label3D][src88] | Film typography versus text drawn in a 3D scene. |
| S48 | Gradient noise | [AutoMovieRenderProceduralNoiseGlsl][src89] | [FastNoiseLite][src90] | Procedural shader noise versus a configurable noise resource. |
| S49 | Picking | [IAutoMovieInspectionPick][src91] | [CollisionObject3D][src92] | Inspection hit selection versus input picking on collision objects. |

### Animation and motion

| ID | Task | AutoMovie | Godot | Scope difference |
| --- | --- | --- | --- | --- |
| S50 | Keyframes | [AutoMovieCoreMotionKeyCurve][src93] | [Animation][src94] | Scalar, vector and rotation curves versus property and animation tracks. |
| S51 | Clips | [AutoMovieCoreMotionClip][src95] | [AnimationPlayer][src96] | Sampled motion data versus animation playback and queuing. |
| S52 | Layered motion | [AutoMovieCoreMotionStack][src97] | [AnimationNodeBlendTree][src98] | Composed motion layers versus a blend graph. |
| S53 | Root motion | [AutoMovieCoreMotionClip][src95] | [AnimationMixer][src99] | Extract root motion from a clip versus reading the mixed root track. |
| S54 | Skeletal pose | [AutoMovieCoreSkeletonPose][src100] | [Skeleton3D][src101] | Bone pose computation versus a node containing a bone hierarchy. |
| S55 | Skin binding | [AutoMovieCoreSkinning][src102] | [Skin][src103] | Compute deformation from rest and posed bones versus bind data consumed by the renderer. |
| S56 | Morph targets | [AutoMovieRenderSkinnedMesh][src104] | [MeshInstance3D][src105] | Morph weights versus named blend shapes. |
| S57 | Retargeting | [AutoMovieCoreMotionRetargeting][src106] | [RetargetModifier3D][src107] | Rig mapping and motion conversion versus copying compatible bone transforms. |
| S58 | Humanoid mapping | [IAutoMovieCoreMotionRetargetChains][src108] | [SkeletonProfileHumanoid][src109] | Chains with planting rules versus a standard humanoid bone profile. |
| S59 | Two-bone inverse kinematics | [AutoMovieCoreMotionTwoBone][src110] | [TwoBoneIK3D][src111] | Joint solving versus a skeleton modifier. |
| S60 | Chain solving | [AutoMovieCoreMotionChain][src112] | [ChainIK3D][src113] | Chain operations versus a base modifier for multi-bone inverse kinematics. |
| S61 | Iterative inverse kinematics | [applyIterativeIK][src114] | [JacobianIK3D][src115] | Iterative scene constraints versus a specific Jacobian solver. |
| S62 | Gaze | [AutoMovieMotionHumanLook][src116] | [LookAtModifier3D][src117] | Action targets versus a bone aimed at a node. |
| S63 | Secondary movement | [AutoMovieCoreMotionSecondary][src118] | [SpringBoneSimulator3D][src119] | Prepared secondary motion versus spring bones and colliders. |
| S64 | Attachments | [IAutoMovieCompileAttach][src120] | [BoneAttachment3D][src121] | Attach props to actors versus parenting nodes to a bone. |

### World and simulation

| ID | Task | AutoMovie | Godot | Scope difference |
| --- | --- | --- | --- | --- |
| S65 | Navigation meshes | [AutoMovieCoreNavigationMesh][src122] | [NavigationMesh][src123] | Plan paths through obstacle and link geometry versus baked walkable surfaces. |
| S66 | Crowd movement | [AutoMovieCoreMotionCrowd][src124] | [NavigationAgent3D][src125] | Planned crowd paths versus agent path following and avoidance. |
| S67 | Vehicle motion | [AutoMovieCoreMotionVehicle][src126] | [VehicleBody3D][src127] | Prescribed travel versus a wheel-based physics simulation. |
| S68 | Collision detection | [AutoMovieCorePhysics][src128] | [PhysicsDirectSpaceState3D][src129] | Pair and shape queries versus queries on a physics space. |
| S69 | Rigid bodies | [AutoMovieCoreXpbdBody][src130] | [RigidBody3D][src131] | Constraint simulation versus physics-server bodies. |
| S70 | Articulation | [AutoMovieCoreXpbdJoint][src132] | [Joint3D][src133] | Joint constraints with different solver and lifetime models. |
| S71 | Soft bodies | [AutoMovieCoreSoftBody][src134] | [SoftBody3D][src135] | Prepared deformable surfaces versus simulation of a mesh. |
| S72 | Physical skeletons | [AutoMovieCorePhysicalWorldJointTracking][src136] | [PhysicalBoneSimulator3D][src137] | Physical joint tracking versus physical bones. |
| S73 | Gravity | [AutoMovieCoreGravity][src138] | [Area3D][src139] | Standard downward acceleration versus local overrides in a physics space. |
| S74 | Simulation state | [AutoMovieCoreXpbdSnapshot][src140] | [PhysicsDirectBodyState3D][src141] | Capture simulation state versus access current body state within a physics step. |
| S75 | Wind | [AutoMovieCoreWind][src142] | [Area3D][src139] | Authored wind versus forces on soft bodies. |

### Audio and output

| ID | Task | AutoMovie | Godot | Scope difference |
| --- | --- | --- | --- | --- |
| S76 | Wave audio | [AutoMovieIngestAudio][src143] | [AudioStreamWAV][src144] | PCM metadata and sample decoding versus a playable stream. |
| S77 | Spatial sound | [AutoMovieCoreSound][src145] | [AudioStreamPlayer3D][src146] | Offline propagation rules versus positional playback. |
| S78 | Room response | [IAutoMovieAcousticResponseProfile][src147] | [AudioEffectReverb][src148] | Profiles tied to room analysis versus an audio effect. |
| S79 | Mixing | [IAutoMovieMixFilmSound][src149] | [AudioServer][src150] | Film sound mix versus a live bus graph. |
| S80 | Spectrum analysis | [AutoMovieCoreSound][src145] | [AudioEffectSpectrumAnalyzer][src151] | Offline spectrograms versus runtime frequency-band readings. |
| S81 | Audio playback | [AutoMovieViewerAudio][src152] | [AudioStreamPlayer][src153] | Viewer playback versus an engine audio player. |
| S82 | Playback controls | [AutoMovieViewerTransport][src154] | [AnimationPlayer][src96] | Seek and playback on a film versus an animation timeline. |
| S83 | Fixed-rate capture | [AutoMovieCoreFrameClock][src155] | [MovieWriter][src156] | Frame boundaries on a production clock versus a fixed simulation delta. |
| S84 | Video recording | [AutoMovieCliFfmpeg][src157] | [MovieWriter][src156] | External FFmpeg encoding versus built-in OGV, AVI or PNG sequence and WAV. |
| S85 | Still images | [AutoMovieCorePicture][src158] | [Image][src50] | PNG output for the production pipeline versus general image saving. |
| S86 | Browser delivery | [AutoMovieViewer][src159] | [export_plugin.cpp][src160] | A browser viewer versus an engine web export with JavaScript interoperation. |

## AutoMovie only

### Film production

| ID | Task | AutoMovie | Scope |
| --- | --- | --- | --- |
| A01 | Commission and scaffold | [AutoMovieTemplateScaffold][src161] | Shipped story, production, audio and video instructions accompany a generated project. |
| A02 | Screenplay to performance | [AutoMovieCorePerformance][src162] | Compile a cast's staged actions and launch cues into a performance. |
| A03 | Story alignment | [AutoMovieCoreStory][src163] | Relate story times to staged beats and synchronization points. |
| A04 | Edit decisions | [AutoMovieCoreEditorial][src164] | Derive cut, event and marker timelines across shots. |
| A05 | Shot predicates | [IAutoMovieShotPredicate][src165] | Express distance, joint angle and position conditions for named participants. |
| A06 | Continuity across cuts | [AutoMovieCoreGrammar][src166] | Inspect cinematic grammar across observations of adjacent shots. |
| A07 | Camera coverage | [AutoMovieCoreCamera][src55] | Compile planned coverage of named subjects through a camera move. |
| A08 | Camera clearance | [AutoMovieCoreCameraClearance][src167] | Check camera motion against obstacles through time. |
| A09 | Prop placement | [IAutoMoviePropAnchorFrame][src168] | Resolve a world frame on a staged affordance for relative placement. |
| A10 | Asset provenance | [IAutoMovieAssetProvenance][src169] | Track the source, license and processing of an asset at its production uses. |
| A11 | Reviewed subject revisions | [IAutoMovieSubjectDiff][src170] | Compare compiled subject inventories by stable identity. |
| A12 | Capture sheets | [AutoMovieRenderCapture][src171] | Select samples and arrange comparison cells for inspection. |
| A13 | Guidance output | [IAutoMovieControlRecord][src172] | Specify semantic and positional masks, pose, depth, normal and albedo outputs on a film clock. |
| A14 | Pose sidecars | [IAutoMoviePoseKeypointSidecar][src173] | Export actor keypoints by frame beside rendered media. |
| A15 | Render preflight | [AutoMovieRenderBudgetPreflight][src174] | Budget a shot by contributor, target and resource before rendering. |
| A16 | Delivery conformity | [IAutoMovieProductionVideoProfile][src175] | Check MP4 brands, H.264 picture parameters, timing and color against a production profile. |
| A17 | Encoded output audit | [IAutoMovieDeliveryContentAudit][src176] | Track content, stream, loudness and true-peak findings on delivered media. |
| A18 | Dialogue timing | [AutoMovieCoreSound][src145] | Convert phonemes into timed visemes and measure lip-sync lag. |
| A19 | Direct sound across cuts | [IAutoMovieSoundPropagationProfile][src177] | Choose physical propagation parameters and a cut-boundary policy. |
| A20 | Voice receipts | [IAutoMovieProductionTtsReceipt][src178] | Bind externally synthesized dialogue to a voice and conditioning record. |
| A21 | Film loudness | [AutoMovieCoreEbuR128Loudness][src179] | Measure loudness using EBU R128 in the mastering path. |
| A22 | Caption sidecars | [IAutoMovieCaptionSidecar][src180] | Represent beat captions and language identity separately from the picture. |
| A23 | Playback review | [AutoMovieCliReview][src181] | Record review observations for a particular production playback. |
| A24 | Optional review integration | [AutoMovieEvidenceConfig][src182] | Configure the separate integration for existing project review data. |

### Characters and action

| ID | Task | AutoMovie | Scope |
| --- | --- | --- | --- |
| A25 | Parametric anatomy | [AutoMovieHumanF1][src183] | Construct a human from numerical body and facial controls. Godot's humanoid profile maps bones. |
| A26 | Conic body construction | [AutoMovieHumanConicLoft][src184] | Construct sections and loft anatomical forms from conic controls. |
| A27 | Body variation | [AutoMovieHumanParametricShape][src185] | Apply parameter changes to a prepared human shape. |
| A28 | Prepared skin archive | [prepareHumanSkinArchive][src186] | Serialize and reuse a prepared skin with a versioned representation. |
| A29 | Face articulation | [AutoMovieHumanTonguePose][src187] | Compute tongue poses for an articulated mouth. |
| A30 | Human inspection sets | [buildHumanCaptureVisemeMatrix][src188] | Generate prescribed mouth views for viseme inspection. |
| A31 | VRM admission | [AutoMovieIngestExternalModel][src46] | Admit the vrm-humanoid-v1 profile. Godot includes VRM-derived spring logic. |
| A32 | Motion verdicts | [AutoMovieMotionHumanVerdicts][src189] | Report action-level feasibility and reasons for rejection. |
| A33 | Action affordances | [AutoMovieMotionHumanAffordance][src190] | Plan a door opening or operation against an object's controls. |
| A34 | Hand and prop ownership | [AutoMovieMotionHumanCustody][src191] | Track control of a prop through a handoff. |
| A35 | Dressing | [AutoMovieMotionHumanDressing][src192] | Plan body and garment actions for dressing. |
| A36 | Conversation | [AutoMovieMotionHumanConversation][src193] | Author conversational movement as a performance. |
| A37 | Instrument performance | [AutoMovieMotionHumanMusic][src194] | Plan instrument-specific actions with hand targets. |
| A38 | Exercise and sports | [AutoMovieMotionHumanGymnastics][src195] | Compose human actions against sports apparatus. |
| A39 | Surface tasks | [AutoMovieMotionHumanSurfaceTasks][src196] | Plan human tool and hand movements on work surfaces. |
| A40 | Animal gaits | [AutoMovieMotionQuadruped][src197] | Use animal gait data with species-specific rigs and foot contacts. |
| A41 | Vehicle choreography | [AutoMovieMotionHumanVehicleRiding][src198] | Plan an actor's movement relative to a moving vehicle. |
| A42 | Aquatic performance | [AutoMovieMotionHumanAquaticCrew][src199] | Author coordinated human actions for watercraft. |
| A43 | Nonhuman motion | [AutoMovieMotionFlock][src200] | Provide actor laws for flocks alongside fish and articulated animal motion. |
| A44 | Population formation | [IAutoMovieFormationDesign][src201] | Specify slots, ground adaptation and reforming groups. |
| A45 | Reusable set objects | [AutoMovieArchetypeAssembly][src202] | Compose articulated objects such as carriages from placed members. |
| A46 | Balance recovery | [AutoMovieCorePhysicalPushRecovery][src203] | Compute balance recovery under disturbance. |
| A47 | Foot support | [AutoMovieCorePhysicalStancePressure][src204] | Weight center-of-pressure, yaw and momentum objectives in stance control. |
| A48 | Branching takes | [AutoMovieCliMotionTake][src205] | Save, reopen and branch a reproducible human performance. |
| A49 | Cable motion | [AutoMovieCoreMotionCatenary][src206] | Prepare the hanging curve of a suspended span. |
| A50 | Minimum-snap paths | [AutoMovieCoreMotionMinimumSnap][src207] | Plan smooth trajectories with an explicit high-order derivative objective. |
| A51 | Motion assessment | [AutoMovieCoreMotionAudit][src208] | Inspect physical motion against authored constraints. |

### Geometry and reconstruction

| ID | Task | AutoMovie | Scope |
| --- | --- | --- | --- |
| A52 | Guided lofts | [AutoMovieCoreLoftSection][src209] | Evaluate shape sections by station and phase. |
| A53 | Construction ports | [AutoMovieCoreConstructionPortCurve][src210] | Represent shared boundaries and controlled sampling at attachments. |
| A54 | Metaball fields | [AutoMovieCoreMetaball][src211] | Prepare an implicit field for sampling. This records existing functionality only. |
| A55 | Inverse shape fitting | [AutoMovieRecoveryReconstruction][src212] | Fit metaballs and reconstruct model domains from observations. |
| A56 | Mesh cross sections | [AutoMovieRecoveryMeshSections][src213] | Recover section observations from reference geometry. |
| A57 | Curve recovery | [AutoMovieRecoveryConicApproximation][src214] | Approximate observed curves as conics. |
| A58 | Camera recovery | [AutoMovieRecoveryCameraMap][src215] | Relate calibrated views and observed features to reconstruction. |
| A59 | Surface charts | [AutoMovieRecoveryChartFit][src216] | Fit surface charts for reconstruction and atlas compilation. |
| A60 | Subdivision recovery | [IAutoMovieFitSubdivisionLimit][src217] | Fit a subdivision limit to geometric input. |
| A61 | Soft furnishing | [AutoMovieCoreSoftFurnishing][src218] | Prepare furnishings for deformation within a scene. |
| A62 | Water simulation | [AutoMovieCoreFluid][src219] | Budget domain steps, sample surface geometry and spray, and digest state. |
| A63 | Plant generation | [AutoMovieCorePlanting][src220] | Check installation, growth limits and pruning against a planting domain. |

### Architectural design

| ID | Task | AutoMovie | Scope |
| --- | --- | --- | --- |
| A64 | Building topology | [AutoMovieCoreBuiltEnvironment][src221] | Model boundaries, openings, rooms and placement support together. |
| A65 | Connector routes | [AutoMovieCoreBuiltRoute][src222] | Plan through floor sections and operating connectors with clearance rules. |
| A66 | Construction assemblies | [AutoMovieCoreArchitectureAssembly][src223] | Resolve layered building components and junctions. |
| A67 | Design lineage | [AutoMovieCoreDesignLineage][src224] | Relate revisions, derived artifacts and design observations. |
| A68 | Drafting | [AutoMovieCoreDrawing][src225] | Derive projected linework, dimensions, sections and SVG drawings. |
| A69 | Schedules and quantities | [AutoMovieCoreDrawing][src225] | Measure contributors and derive drawing schedules from the model. |
| A70 | Service networks | [AutoMovieCoreService][src226] | Check service ports, loads, routing, crossings and maintenance access. |
| A71 | Surface patterns | [IAutoMovieSurfacePattern][src227] | Lay out modules on a building face with zone-specific quantities. |
| A72 | Wet zones | [AutoMovieCoreService][src226] | Derive drainage and validate wet zones. |
| A73 | Indoor acoustics | [AutoMovieCoreAnalysis][src228] | Run declared acoustic studies with sources, receivers and surfaces. |
| A74 | Daylight studies | [AutoMovieCoreAnalysis][src228] | Evaluate illumination against declared study points and sky conditions. |
| A75 | Envelope analysis | [AutoMovieCoreAnalysis][src228] | Evaluate assemblies and thermal bridges under specified conditions. |
| A76 | Indoor air analysis | [AutoMovieCoreAnalysis][src228] | Run a space-air study with declared inputs and report unsupported cases. |

## Godot only

### Runtime and scripting

| ID | Task | Godot | Scope |
| --- | --- | --- | --- |
| G01 | Live scene lifecycle | [SceneTree][src229] | Process, pause, group and remove running nodes. |
| G02 | Signals | [Signal][src230] | Connect and emit engine object events. |
| G03 | Reflection | [ClassDB][src231] | Inspect registered engine classes and properties at runtime. |
| G04 | Variant system | [Variant][src232] | Exchange dynamically typed values through a common engine API. |
| G05 | Resource identifiers | [ResourceUID][src233] | Preserve references across resource path changes. |
| G06 | Resource persistence | [ResourceSaver][src234] | Save engine resources using registered format savers. |
| G07 | Resource packs | [PCKPacker][src235] | Package resource files and load packs at runtime. |
| G08 | Embedded language | [GDScript][src236] | Execute engine scripts with editor support. |
| G09 | Managed language | [config.py][src237] | Build the C# integration through the .NET module. |
| G10 | Native extensions | [GDExtension][src238] | Load native classes through the engine extension interface. |
| G11 | Virtual file system | [FileAccess][src239] | Access project resources and per-user files from the runtime. |
| G12 | Process and OS services | [OS][src240] | Expose operating system services through a portable singleton. |
| G13 | Timers | [Timer][src241] | Emit events from running scene timers. |
| G14 | Thread primitives | [Semaphore][src242] | Synchronize application threads directly through engine objects. |

### Input and user interfaces

| ID | Task | Godot | Scope |
| --- | --- | --- | --- |
| G15 | Action dispatch | [InputEventAction][src243] | Generate mapped actions independently of a physical device. |
| G16 | Input actions | [InputMap][src244] | Map devices to configurable game actions. |
| G17 | Controller support | [Input][src245] | Read gamepad axes, buttons and vibration state. |
| G18 | Touch gestures | [InputEventMagnifyGesture][src246] | Dispatch platform gestures to a viewport. |
| G19 | Window management | [DisplayServer][src247] | Manage native windows, screens, cursors and clipboard access. |
| G20 | GUI framework | [Control][src248] | Compose runtime controls with focus, anchors and input dispatch. |
| G21 | Container layout | [Container][src249] | Lay out live controls using sizing rules. |
| G22 | Widget themes | [Theme][src250] | Share style boxes, colors, fonts and icons by control type. |
| G23 | Rich text | [RichTextLabel][src251] | Use formatted, selectable text with embedded content. |
| G24 | Localization | [TranslationServer][src252] | Resolve translated messages and locale fallback. |
| G25 | Text shaping | [TextServerAdvanced][src253] | Provide advanced shaping, bidirectional text and font handling. |
| G26 | Accessibility | [accessibility_server_accesskit.cpp][src254] | Send accessibility information to platform services. |

### 2D engine

| ID | Task | Godot | Scope |
| --- | --- | --- | --- |
| G27 | Canvas hierarchy | [CanvasItem][src255] | Draw and transform a dedicated 2D scene tree. |
| G28 | 2D camera | [Camera2D][src256] | Scroll and constrain a canvas view. |
| G29 | Animated sprites | [AnimatedSprite2D][src257] | Play sprite frames from a frame library. |
| G30 | Tile layers | [TileMapLayer][src258] | Paint tile maps with terrain, collision and navigation data. |
| G31 | Parallax | [Parallax2D][src259] | Scroll repeating layers at separate rates. |
| G32 | 2D lights and shadows | [LightOccluder2D][src260] | Cast light shadows from canvas occluders. |
| G33 | 2D particles | [GPUParticles2D][src261] | Simulate particles on the canvas. |
| G34 | 2D skeleton | [Skeleton2D][src262] | Rig a two-dimensional bone hierarchy. |
| G35 | 2D physics | [PhysicsServer2D][src263] | Simulate independent 2D spaces, bodies, areas and joints. |
| G36 | 2D navigation | [NavigationServer2D][src264] | Maintain navigation maps, agents and avoidance in two dimensions. |

### Games, scenes and animation

| ID | Task | Godot | Scope |
| --- | --- | --- | --- |
| G37 | 3D grid maps | [GridMap][src265] | Place mesh-library cells with collision and navigation. |
| G38 | Character controller | [CharacterBody3D][src266] | Move a player body with sliding, floor and slope responses. |
| G39 | Physics backends | [PhysicsServer3DManager][src267] | Choose between registered 3D physics servers including Jolt. |
| G40 | Navigation agents | [NavigationServer3D][src268] | Maintain live navigation maps and agent avoidance across simulation ticks. |
| G41 | Grid path finding | [AStarGrid2D][src269] | Solve paths over cells with movement and heuristic policies. |
| G42 | Animation state machines | [AnimationNodeStateMachine][src270] | Travel between states via configured transitions. |
| G43 | Parameterized blend spaces | [AnimationNodeBlendSpace2D][src271] | Blend animations across a triangulated parameter plane. |
| G44 | Animation editor | [animation_track_editor.cpp][src272] | Edit tracks and keys on an interactive timeline. |
| G45 | Ragdoll node graph | [PhysicalBone3D][src273] | Configure physical bones as scene nodes for runtime simulation. |

### Rendering infrastructure

| ID | Task | Godot | Scope |
| --- | --- | --- | --- |
| G46 | Renderer abstraction | [RenderingServer][src274] | Submit low-level graphics resources and commands to engine backends. |
| G47 | Driver selection | [rendering_device_driver_vulkan.cpp][src275] | Provide Vulkan, Direct3D 12, Metal and OpenGL ES drivers. |
| G48 | Compute pipelines | [RenderingDevice][src276] | Create storage buffers, compute pipelines and dispatch lists. |
| G49 | Visual shaders | [VisualShader][src277] | Build shader programs as node graphs. |
| G50 | Light baking | [LightmapGI][src278] | Bake indirect light into lightmaps for static scenes. |
| G51 | Voxel lighting | [VoxelGI][src279] | Bake voxel data for indirect lighting in a bounded volume. |
| G52 | Signed distance GI | [Environment][src84] | Configure signed distance field global illumination. |
| G53 | Reflection capture | [ReflectionProbe][src280] | Update cubemap probes for local reflections. |
| G54 | Occlusion culling | [OccluderInstance3D][src281] | Use occluder geometry for rendering visibility decisions. |
| G55 | Texture streaming | [config.py][src282] | Include the engine's texture-streaming module. |

### Media and networking

| ID | Task | Godot | Scope |
| --- | --- | --- | --- |
| G56 | Interactive music | [AudioStreamInteractive][src283] | Transition between clips under gameplay control. |
| G57 | Audio effects rack | [AudioEffectChorus][src284] | Insert configurable effects in audio buses. |
| G58 | Microphone | [AudioStreamMicrophone][src285] | Capture live microphone input. |
| G59 | MIDI device events | [InputEventMIDI][src286] | Receive musical device events. AutoMovie uses note numbers in authored actions. |
| G60 | Camera feed | [CameraFeed][src287] | Expose a live device camera to the engine. |
| G61 | Compressed audio | [AudioStreamOggVorbis][src288] | Decode and play compressed Vorbis and MP3 streams through engine modules. |
| G62 | Video playback node | [VideoStreamPlayer][src289] | Display video streams as synchronized GUI content. |
| G63 | Replication | [MultiplayerSynchronizer][src290] | Synchronize scene properties between peers. |
| G64 | Network spawning | [MultiplayerSpawner][src291] | Replicate scene instantiation and removal. |
| G65 | Remote procedure calls | [MultiplayerAPI][src292] | Dispatch remote calls to multiplayer peers. |
| G66 | Network transports | [ENetMultiplayerPeer][src293] | Provide an ENet peer for multiplayer sessions. |
| G67 | HTTP client | [HTTPRequest][src294] | Run network requests as scene operations. |
| G68 | WebSockets | [WebSocketPeer][src295] | Exchange WebSocket messages through an engine peer. |
| G69 | Peer connections | [WebRTCPeerConnection][src296] | Negotiate connections and data channels. |
| G70 | Transport security | [TLSOptions][src297] | Configure certificates for client or server connections. |

### Editor, imports and deployment

| ID | Task | Godot | Scope |
| --- | --- | --- | --- |
| G71 | Scene editor | [EditorInterface][src298] | Operate on selected nodes and edited scenes in an integrated editor. |
| G72 | Editor plugins | [EditorPlugin][src299] | Add docks, inspectors and editor tools. |
| G73 | Script editor | [ScriptEditor][src300] | Edit source and navigate script locations in the engine. |
| G74 | Editor history | [EditorUndoRedoManager][src301] | Keep independent undo histories for scenes and project resources. |
| G75 | Debugger | [EditorDebuggerSession][src302] | Attach debugging sessions to running projects. |
| G76 | Version control | [EditorVCSInterface][src303] | Integrate repository operations into the editor. |
| G77 | Asset library | [asset_library_editor_plugin.cpp][src304] | Browse and install contributed assets. |
| G78 | Texture importer | [ResourceImporterTexture][src305] | Generate compressed textures and mipmaps from source files. |
| G79 | Import pipeline | [EditorImportPlugin][src306] | Reimport source assets using project settings and importer plugins. |
| G80 | FBX scenes | [FBXDocument][src307] | Import FBX models and scenes. |
| G81 | OBJ meshes | [ResourceImporterOBJ][src308] | Import Wavefront mesh resources. |
| G82 | Scene export | [GLTFDocument][src47] | Serialize scene hierarchies to glTF. A limited mesh export does not imply scene export. |
| G83 | Font atlas generation | [config.py][src309] | Support multichannel signed distance fields for glyph rendering. |
| G84 | Project export | [EditorExportPlatform][src310] | Package a runnable application with platform templates and presets. |
| G85 | Native targets | [export_plugin.cpp][src311] | Deploy to desktop and mobile targets from the platform source tree. |
| G86 | XR tracking | [XRServer][src312] | Manage headset interfaces, tracked poses and controller data. |
| G87 | OpenXR | [OpenXRInterface][src313] | Connect to an OpenXR runtime. |
| G88 | Browser XR | [WebXRInterface][src314] | Start WebXR sessions through the web platform. |

## Distinctions that affect reuse

- The [VRM import profile](https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/ingest/src/internal/gltf/EXTERNAL_MODEL_PROFILES.ts) admits humanoid input. The [Godot spring bone implementation](https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/scene/3d/spring_bone_simulator_3d.cpp#L39) credits VRM motion logic. That attribution establishes no VRM importer.
- AutoMovie stores [simulation snapshots](https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/physics/AutoMovieCoreXpbdSnapshot.ts). [Jolt soft bodies](https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/jolt_physics/objects/jolt_soft_body_3d.cpp#L202) also use extended position-based dynamics. Solver state, material parameters and replay guarantees need separate comparison.
- AutoMovie uses [MIDI note numbers](https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/motions/src/internal/gesture-vocabulary/phrases/measure-human-hand-voice/midi.ts) for authored gestures. A live MIDI event source belongs to the Godot input system.
- AutoMovie can derive a 2D drawing from a model and place graphics on a surface. A live canvas with tile maps, physics and input is a separate facility.
- [Godot movie recording](https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/MovieWriter.xml) supports Theora and Vorbis in OGV, MJPEG and PCM in AVI, or PNG frames with WAV. The [AutoMovie delivery profile](https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/render/IAutoMovieProductionVideoProfile.ts) specifies H.264 in MP4. A common frame rate does not make these outputs interchangeable.

[src1]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/motion/AutoMovieCoreMotionSampling.ts
[src2]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Tween.xml
[src3]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/cli/src/scaffold/AutoMovieCliScaffold.ts
[src4]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/editor/project_manager/project_dialog.cpp
[src5]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/scene/IAutoMovieSceneNode.ts
[src6]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Node.xml
[src7]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/model/AutoMovieCoreModel.ts
[src8]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/PackedScene.xml
[src9]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/math/AutoMovieCoreRigidTransform.ts
[src10]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Node3D.xml
[src11]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/math/AutoMovieCoreMatrix4.ts
[src12]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Projection.xml
[src13]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/math/AutoMovieCoreQuaternion.ts
[src14]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Quaternion.xml
[src15]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/random/AutoMovieCoreRandom.ts
[src16]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/RandomNumberGenerator.xml
[src17]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/film/AutoMovieCoreShotContract.ts
[src18]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/cli/src/command/AutoMovieCliCommand.ts
[src19]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/main/main.cpp
[src20]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/cli/src/internal/page/createHumanSkinContactWorkerPool.ts
[src21]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/WorkerThreadPool.xml
[src22]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/viewer/src/inspector/AutoMovieViewerInspector.ts
[src23]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/EditorInspector.xml
[src24]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/render/AutoMovieCoreRenderMeasure.ts
[src25]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Performance.xml
[src26]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/internal/primitive-meshing/box.ts
[src27]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/PrimitiveMesh.xml
[src28]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/geometry/AutoMovieCoreSolidMeshTessellate.ts
[src29]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/ArrayMesh.xml
[src30]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/geometry/AutoMovieCoreSpline.ts
[src31]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Curve3D.xml
[src32]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/geometry/AutoMovieCoreSweep.ts
[src33]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/csg/doc_classes/CSGPolygon3D.xml
[src34]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/geometry/AutoMovieCoreSolidMerge.ts
[src35]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/csg/doc_classes/CSGCombiner3D.xml
[src36]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/geometry/AutoMovieCoreSolidDiff.ts
[src37]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/csg/doc_classes/CSGShape3D.xml
[src38]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/geometry/AutoMovieCoreSolidIntersection.ts
[src39]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Geometry3D.xml
[src40]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/geometry/AutoMovieCoreGeometry.ts
[src41]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/RayCast3D.xml
[src42]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/physics/AutoMovieCorePhysicalHull.ts
[src43]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/ConvexPolygonShape3D.xml
[src44]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/space/AutoMovieCoreWorld.ts
[src45]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/HeightMapShape3D.xml
[src46]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/ingest/src/model/AutoMovieIngestExternalModel.ts
[src47]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/gltf/doc_classes/GLTFDocument.xml
[src48]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/gltf/doc_classes/GLTFAnimation.xml
[src49]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/ingest/src/image/AutoMovieIngestPpmImage.ts
[src50]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Image.xml
[src51]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/ingest/src/font/AutoMovieIngestFont.ts
[src52]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/FontFile.xml
[src53]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/render/src/scene/AutoMovieRenderTextureLoader.ts
[src54]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Texture2D.xml
[src55]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/film/AutoMovieCoreCamera.ts
[src56]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Camera3D.xml
[src57]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/cinematics/IAutoMovieFilmOptics.ts
[src58]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/CameraAttributesPhysical.xml
[src59]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/film/AutoMovieCoreProjection.ts
[src60]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/render/src/scene/AutoMovieRenderSceneLighting.ts
[src61]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Light3D.xml
[src62]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/render/src/scene/AutoMovieRenderSceneShadow.ts
[src63]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/render/src/scene/AutoMovieRenderSceneEnvironment.ts
[src64]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/WorldEnvironment.xml
[src65]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/render/src/scene/AutoMovieRenderMedium.ts
[src66]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/FogVolume.xml
[src67]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/material/IAutoMovieMaterial.ts
[src68]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/BaseMaterial3D.xml
[src69]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/render/src/scene/AutoMovieRenderProceduralShading.ts
[src70]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/ShaderMaterial.xml
[src71]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/render/src/scene/AutoMovieRenderSubsurfaceShading.ts
[src72]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/render/src/scene/AutoMovieRenderDetailNormalShading.ts
[src73]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/render/src/scene/AutoMovieRenderSurfaceGraphic.ts
[src74]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Decal.xml
[src75]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/render/src/scene/AutoMovieRenderInstanceSet.ts
[src76]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/MultiMesh.xml
[src77]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/production/IAutoMovieModelLod.ts
[src78]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/ImporterMesh.xml
[src79]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/render/src/scene/AutoMovieRenderEffect.ts
[src80]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/GPUParticles3D.xml
[src81]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/render/AutoMovieCoreExposure.ts
[src82]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/CameraAttributes.xml
[src83]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/render/src/scene/AutoMovieRenderFilmResponseStage.ts
[src84]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Environment.xml
[src85]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/render/src/scene/AutoMovieRenderSceneFramebuffer.ts
[src86]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/SubViewport.xml
[src87]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/render/src/typography/AutoMovieRenderTypography.ts
[src88]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Label3D.xml
[src89]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/render/src/scene/AutoMovieRenderProceduralNoiseGlsl.ts
[src90]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/noise/doc_classes/FastNoiseLite.xml
[src91]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/render/IAutoMovieInspectionPick.ts
[src92]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/CollisionObject3D.xml
[src93]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/motion/AutoMovieCoreMotionKeyCurve.ts
[src94]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Animation.xml
[src95]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/motion/AutoMovieCoreMotionClip.ts
[src96]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/AnimationPlayer.xml
[src97]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/motion/AutoMovieCoreMotionStack.ts
[src98]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/AnimationNodeBlendTree.xml
[src99]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/AnimationMixer.xml
[src100]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/kinematics/AutoMovieCoreSkeletonPose.ts
[src101]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Skeleton3D.xml
[src102]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/skinning/AutoMovieCoreSkinning.ts
[src103]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Skin.xml
[src104]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/render/src/scene/AutoMovieRenderSkinnedMesh.ts
[src105]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/MeshInstance3D.xml
[src106]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/motion/AutoMovieCoreMotionRetargeting.ts
[src107]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/RetargetModifier3D.xml
[src108]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/motion/IAutoMovieCoreMotionRetargetChains.ts
[src109]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/SkeletonProfileHumanoid.xml
[src110]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/motion/AutoMovieCoreMotionTwoBone.ts
[src111]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/TwoBoneIK3D.xml
[src112]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/motion/AutoMovieCoreMotionChain.ts
[src113]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/ChainIK3D.xml
[src114]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/internal/scene-graph/resolve/applyIterativeIK.ts
[src115]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/JacobianIK3D.xml
[src116]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/motions/src/authoring/AutoMovieMotionHumanLook.ts
[src117]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/LookAtModifier3D.xml
[src118]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/motion/AutoMovieCoreMotionSecondary.ts
[src119]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/SpringBoneSimulator3D.xml
[src120]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/production/IAutoMovieCompileAttach.ts
[src121]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/BoneAttachment3D.xml
[src122]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/space/AutoMovieCoreNavigationMesh.ts
[src123]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/NavigationMesh.xml
[src124]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/motion/AutoMovieCoreMotionCrowd.ts
[src125]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/NavigationAgent3D.xml
[src126]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/motion/AutoMovieCoreMotionVehicle.ts
[src127]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/VehicleBody3D.xml
[src128]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/physics/AutoMovieCorePhysics.ts
[src129]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/PhysicsDirectSpaceState3D.xml
[src130]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/physics/AutoMovieCoreXpbdBody.ts
[src131]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/RigidBody3D.xml
[src132]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/physics/AutoMovieCoreXpbdJoint.ts
[src133]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Joint3D.xml
[src134]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/soft/AutoMovieCoreSoftBody.ts
[src135]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/SoftBody3D.xml
[src136]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/physics/AutoMovieCorePhysicalWorldJointTracking.ts
[src137]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/PhysicalBoneSimulator3D.xml
[src138]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/physics/AutoMovieCoreGravity.ts
[src139]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Area3D.xml
[src140]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/physics/AutoMovieCoreXpbdSnapshot.ts
[src141]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/PhysicsDirectBodyState3D.xml
[src142]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/physics/AutoMovieCoreWind.ts
[src143]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/ingest/src/audio/AutoMovieIngestAudio.ts
[src144]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/AudioStreamWAV.xml
[src145]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/sound/AutoMovieCoreSound.ts
[src146]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/AudioStreamPlayer3D.xml
[src147]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/production/IAutoMovieAcousticResponseProfile.ts
[src148]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/AudioEffectReverb.xml
[src149]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/render/IAutoMovieMixFilmSound.ts
[src150]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/AudioServer.xml
[src151]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/AudioEffectSpectrumAnalyzer.xml
[src152]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/viewer/src/audio/AutoMovieViewerAudio.ts
[src153]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/AudioStreamPlayer.xml
[src154]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/viewer/src/transport/AutoMovieViewerTransport.ts
[src155]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/film/AutoMovieCoreFrameClock.ts
[src156]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/MovieWriter.xml
[src157]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/cli/src/ffmpeg/AutoMovieCliFfmpeg.ts
[src158]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/render/AutoMovieCorePicture.ts
[src159]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/viewer/src/mount/AutoMovieViewer.ts
[src160]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/platform/web/export/export_plugin.cpp
[src161]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/template/src/scaffold/AutoMovieTemplateScaffold.ts
[src162]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/film/AutoMovieCorePerformance.ts
[src163]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/film/AutoMovieCoreStory.ts
[src164]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/film/AutoMovieCoreEditorial.ts
[src165]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/production/IAutoMovieShotPredicate.ts
[src166]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/film/AutoMovieCoreGrammar.ts
[src167]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/film/AutoMovieCoreCameraClearance.ts
[src168]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/production/IAutoMoviePropAnchorFrame.ts
[src169]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/production/IAutoMovieAssetProvenance.ts
[src170]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/production/IAutoMovieSubjectDiff.ts
[src171]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/render/src/capture/AutoMovieRenderCapture.ts
[src172]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/render/IAutoMovieControlRecord.ts
[src173]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/render/IAutoMoviePoseKeypointSidecar.ts
[src174]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/render/src/renderBudgetPreflight/AutoMovieRenderBudgetPreflight.ts
[src175]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/render/IAutoMovieProductionVideoProfile.ts
[src176]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/render/IAutoMovieDeliveryContentAudit.ts
[src177]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/production/IAutoMovieSoundPropagationProfile.ts
[src178]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/production/IAutoMovieProductionTtsReceipt.ts
[src179]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/sound/AutoMovieCoreEbuR128Loudness.ts
[src180]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/render/IAutoMovieCaptionSidecar.ts
[src181]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/cli/src/review/AutoMovieCliReview.ts
[src182]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/evidence/src/config/AutoMovieEvidenceConfig.ts
[src183]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/human/src/generation/AutoMovieHumanF1.ts
[src184]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/human/src/generation/AutoMovieHumanConicLoft.ts
[src185]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/human/src/skeleton/AutoMovieHumanParametricShape.ts
[src186]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/human/src/executable/prepareHumanSkinArchive.ts
[src187]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/human/src/skeleton/AutoMovieHumanTonguePose.ts
[src188]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/human/src/capture/buildHumanCaptureVisemeMatrix.ts
[src189]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/motions/src/audit/AutoMovieMotionHumanVerdicts.ts
[src190]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/motions/src/affordance/AutoMovieMotionHumanAffordance.ts
[src191]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/motions/src/authoring/AutoMovieMotionHumanCustody.ts
[src192]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/motions/src/dressing/AutoMovieMotionHumanDressing.ts
[src193]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/motions/src/everyday/AutoMovieMotionHumanConversation.ts
[src194]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/motions/src/music/AutoMovieMotionHumanMusic.ts
[src195]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/motions/src/sport/AutoMovieMotionHumanGymnastics.ts
[src196]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/motions/src/tasks/AutoMovieMotionHumanSurfaceTasks.ts
[src197]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/motions/src/legged/AutoMovieMotionQuadruped.ts
[src198]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/motions/src/carrier/AutoMovieMotionHumanVehicleRiding.ts
[src199]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/motions/src/authoring/AutoMovieMotionHumanAquaticCrew.ts
[src200]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/motions/src/entity/AutoMovieMotionFlock.ts
[src201]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/production/IAutoMovieFormationDesign.ts
[src202]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/archetypes/src/core/AutoMovieArchetypeAssembly.ts
[src203]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/physics/AutoMovieCorePhysicalPushRecovery.ts
[src204]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/physics/AutoMovieCorePhysicalStancePressure.ts
[src205]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/cli/src/motionTake/AutoMovieCliMotionTake.ts
[src206]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/motion/AutoMovieCoreMotionCatenary.ts
[src207]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/motion/AutoMovieCoreMotionMinimumSnap.ts
[src208]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/physics/AutoMovieCoreMotionAudit.ts
[src209]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/geometry/AutoMovieCoreLoftSection.ts
[src210]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/geometry/AutoMovieCoreConstructionPortCurve.ts
[src211]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/geometry/AutoMovieCoreMetaball.ts
[src212]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/recovery/src/reconstruction/AutoMovieRecoveryReconstruction.ts
[src213]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/recovery/src/observation/AutoMovieRecoveryMeshSections.ts
[src214]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/recovery/src/curves/AutoMovieRecoveryConicApproximation.ts
[src215]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/recovery/src/observation/AutoMovieRecoveryCameraMap.ts
[src216]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/recovery/src/fitting/AutoMovieRecoveryChartFit.ts
[src217]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/geometry/IAutoMovieFitSubdivisionLimit.ts
[src218]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/soft/AutoMovieCoreSoftFurnishing.ts
[src219]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/fluid/AutoMovieCoreFluid.ts
[src220]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/soft/AutoMovieCorePlanting.ts
[src221]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/architecture/AutoMovieCoreBuiltEnvironment.ts
[src222]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/architecture/AutoMovieCoreBuiltRoute.ts
[src223]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/architecture/AutoMovieCoreArchitectureAssembly.ts
[src224]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/architecture/AutoMovieCoreDesignLineage.ts
[src225]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/drawing/AutoMovieCoreDrawing.ts
[src226]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/service/AutoMovieCoreService.ts
[src227]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/interface/src/architecture/IAutoMovieSurfacePattern.ts
[src228]: https://github.com/samchon/automovie/blob/522c2949308c6e3b47ceee6823f3662ca44ecac8/packages/core/src/analysis/AutoMovieCoreAnalysis.ts
[src229]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/SceneTree.xml
[src230]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Signal.xml
[src231]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/ClassDB.xml
[src232]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Variant.xml
[src233]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/ResourceUID.xml
[src234]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/ResourceSaver.xml
[src235]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/PCKPacker.xml
[src236]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/gdscript/doc_classes/GDScript.xml
[src237]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/mono/config.py
[src238]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/GDExtension.xml
[src239]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/FileAccess.xml
[src240]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/OS.xml
[src241]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Timer.xml
[src242]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Semaphore.xml
[src243]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/InputEventAction.xml
[src244]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/InputMap.xml
[src245]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Input.xml
[src246]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/InputEventMagnifyGesture.xml
[src247]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/DisplayServer.xml
[src248]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Control.xml
[src249]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Container.xml
[src250]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Theme.xml
[src251]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/RichTextLabel.xml
[src252]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/TranslationServer.xml
[src253]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/text_server_adv/doc_classes/TextServerAdvanced.xml
[src254]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/drivers/accesskit/accessibility_server_accesskit.cpp
[src255]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/CanvasItem.xml
[src256]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Camera2D.xml
[src257]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/AnimatedSprite2D.xml
[src258]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/tilemap/doc_classes/TileMapLayer.xml
[src259]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Parallax2D.xml
[src260]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/LightOccluder2D.xml
[src261]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/GPUParticles2D.xml
[src262]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/Skeleton2D.xml
[src263]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/PhysicsServer2D.xml
[src264]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/NavigationServer2D.xml
[src265]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/gridmap/doc_classes/GridMap.xml
[src266]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/CharacterBody3D.xml
[src267]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/PhysicsServer3DManager.xml
[src268]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/NavigationServer3D.xml
[src269]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/AStarGrid2D.xml
[src270]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/AnimationNodeStateMachine.xml
[src271]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/AnimationNodeBlendSpace2D.xml
[src272]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/editor/animation/animation_track_editor.cpp
[src273]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/PhysicalBone3D.xml
[src274]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/RenderingServer.xml
[src275]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/drivers/vulkan/rendering_device_driver_vulkan.cpp
[src276]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/RenderingDevice.xml
[src277]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/visual_shader/doc_classes/VisualShader.xml
[src278]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/LightmapGI.xml
[src279]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/VoxelGI.xml
[src280]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/ReflectionProbe.xml
[src281]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/OccluderInstance3D.xml
[src282]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/texture_streaming/config.py
[src283]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/interactive_music/doc_classes/AudioStreamInteractive.xml
[src284]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/AudioEffectChorus.xml
[src285]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/AudioStreamMicrophone.xml
[src286]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/InputEventMIDI.xml
[src287]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/CameraFeed.xml
[src288]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/vorbis/doc_classes/AudioStreamOggVorbis.xml
[src289]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/VideoStreamPlayer.xml
[src290]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/multiplayer/doc_classes/MultiplayerSynchronizer.xml
[src291]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/multiplayer/doc_classes/MultiplayerSpawner.xml
[src292]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/MultiplayerAPI.xml
[src293]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/enet/doc_classes/ENetMultiplayerPeer.xml
[src294]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/HTTPRequest.xml
[src295]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/websocket/doc_classes/WebSocketPeer.xml
[src296]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/webrtc/doc_classes/WebRTCPeerConnection.xml
[src297]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/TLSOptions.xml
[src298]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/EditorInterface.xml
[src299]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/EditorPlugin.xml
[src300]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/ScriptEditor.xml
[src301]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/EditorUndoRedoManager.xml
[src302]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/EditorDebuggerSession.xml
[src303]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/EditorVCSInterface.xml
[src304]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/editor/asset_library/asset_library_editor_plugin.cpp
[src305]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/ResourceImporterTexture.xml
[src306]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/EditorImportPlugin.xml
[src307]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/fbx/doc_classes/FBXDocument.xml
[src308]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/ResourceImporterOBJ.xml
[src309]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/msdfgen/config.py
[src310]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/EditorExportPlatform.xml
[src311]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/platform/android/export/export_plugin.cpp
[src312]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/doc/classes/XRServer.xml
[src313]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/openxr/doc_classes/OpenXRInterface.xml
[src314]: https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/webxr/doc_classes/WebXRInterface.xml
