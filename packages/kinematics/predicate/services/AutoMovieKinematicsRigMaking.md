# src/services/AutoMovieKinematicsRigMaking.ts#AutoMovieKinematicsRigMaking.siteNames

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`siteNames` delegates to `siteNamesModule.siteNames` (`src/internal/rig-making/siteNames.ts`), mapping published site names and adding `#contact` when a name collides with a link. It is a generic naming utility with no mass, gravity, equilibrium, or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: One Set of links and one Map of names are built; only colliding names are suffixed.
- Direct calculation: Names are assigned by direct membership tests.
- Solving: No solve or simulation.
- Decomposition: Each published name is disambiguated independently.
- Bounds: Suffixing increments until a free name is found; no numeric tolerance.
- Simplification: Set lookup avoids repeated scans; literal names take precedence.
- Approximation: Exact string mapping.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`siteNames` is stateless and retains no cache; callers reuse its returned Map for one rig construction.

- satisfied: true

# src/services/AutoMovieKinematicsRigMaking.ts#AutoMovieKinematicsRigMaking.model

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`model` delegates to `modelRig` (`src/internal/rig-making/modelRig.ts`), which builds pure kinematic links (`modelLinks` sets `mass: null` and places geometric solids and forms), declared joints (`tree.joints`, `modelStrengths`, `layHomes`), sites (`modelSites`, `modelWheels`), materials (`modelMaterials` without rolling-resistance physics), symmetries (`chartSymmetries`), and ends (`placeEnds`). It is generic across models and rigs, uses only Geometry and Interface, and performs zero mass, inertia, fluid-drag, cord/sheet, rolling-resistance, or elastic-beam physics calculations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Each model part and affordance is processed once with per-part error isolation, performing zero mass, gravity, volume, inertia, equilibrium, or dynamics work.
- Direct calculation: Rig tree frames, joints, solids, sites, wheels, materials, symmetries, and ends are assembled directly from the supplied geometric products (`modelTree`, `modelSites`, `modelLinks`, `modelWheels`, `modelMaterials`, `layStated`).
- Solving: No animation pose, cord/sheet equilibrium, or beam-mechanics solve runs; zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Tree construction, sites, rigid links, rolling wheels, materials, stated rig extensions, symmetries, and ends are computed in independent passes with localized findings.
- Bounds: Geometry model checks and `assumedBorders` report declared range/joint findings without relaxing tolerances.
- Simplification: Omitting legacy fluid-drag, inertia-combination, cord, sheet, and spring passes reduces rig construction to pure geometric assembly.
- Approximation: Geometric transforms and declared solids are copied directly with no physical discretization or approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`model` is stateless per call, builds a fresh pure-kinematic rig with `mass: null` on every link, and retains no module-level or cross-request cache.

- satisfied: true

# src/services/AutoMovieKinematicsRigMaking.ts#AutoMovieKinematicsRigMaking.partModel

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`partModel` delegates to `partModelRig` (`src/internal/rig-making/partModelRig.ts`), which shifts finite joint ranges by `jointHomes`, attaches compiled controls, and calls pure-kinematic `modelRig` (`src/internal/rig-making/modelRig.ts`) with `omitMass: true` and without invoking `measurePartFills`. It is generic over compiled part models and performs zero mass, inertia, volume, gravity, cord/sheet, or dynamics calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Compiled joints, solids, affordances, sites, controls, and rolling bands are processed once with `omitMass: true` and zero mass, fill, inertia, gravity, or equilibrium work.
- Direct calculation: Joint home shifts, controls, and geometric products are passed directly into `modelRig` and assembled directly.
- Solving: No pose, cord/sheet, or dynamics solve runs; zero weighing.
- Decomposition: Joint home shifting, control mapping, and `modelRig` assembly run independently with localized findings.
- Bounds: Compiled finite joint ranges are shifted per axis without altering tolerances or inventing ranges.
- Simplification: Unshifted joints and axes are shared directly without copying; `omitMass: true` skips all fill and mass measurement work.
- Approximation: Exact geometric conversion with no physical approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`partModel` is stateless per call, delegates cleanly to `modelRig`, and retains no cache; repeated calls on the same compiled part produce identical pure-kinematic rigs.

- satisfied: true

# src/services/AutoMovieKinematicsRigMaking.ts#AutoMovieKinematicsRigMaking.garment

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`garment` delegates to `garmentRig` (`src/internal/rig-making/garmentRig.ts`), which explicitly rejects excluded cloth-physics garment sheet and inertia rig preparation with an `unsupported` finding and `value: null`. It imports no Physics cloth, garment-sheet, inertia, or gravity modules and performs zero mass, gravity, inertia, or cloth-simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Performs O(1) rejection with zero cloth-property, gravity, mass, volume, inertia, or sheet-discretization work.
- Direct calculation: Returns a structured `unsupported` finding directly via `rigFinding`.
- Solving: Zero solves, zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Single direct refusal without downstream helper dispatch.
- Bounds: Explicit `unsupported` finding with no tolerance relaxation.
- Simplification: Short-circuits immediately before any cloth or mesh work.
- Approximation: No approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`garment` is completely stateless per call, retains no cache, and returns deterministic refusal results.

- satisfied: true

# src/services/AutoMovieKinematicsRigMaking.ts#AutoMovieKinematicsRigMaking.dressing

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`dressing` delegates to `dressingRig` (`src/internal/rig-making/dressingRig.ts`), which returns a pure-kinematic root rig with `mass: null` and explicitly reports an `unsupported` finding for each cloth layer rather than invoking `AutoMoviePhysicsGarmentSheet` or `AutoMoviePhysicsLinkInertia`. It performs zero cloth-sheet, mass, gravity, inertia, or dynamics calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Builds a single `mass: null` root link and one finding per supplied layer, performing zero cloth-property, mass, inertia, gravity, or equilibrium work.
- Direct calculation: Constructs the empty root rig and per-layer `unsupported` findings directly via `rigAnswer` and `rigFinding`.
- Solving: Zero solves, zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Each layer produces an independent localized finding.
- Bounds: Explicit `unsupported` findings per layer without relaxing tolerances.
- Simplification: Avoids all garment-sheet writing and inertia combination.
- Approximation: No approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`dressing` is completely stateless per call, retains no cache, and builds fresh pure-kinematic output deterministically.

- satisfied: true

# src/services/AutoMovieKinematicsRigMaking.ts#AutoMovieKinematicsRigMaking.environment

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`environment` delegates to `environmentRig` (`src/internal/rig-making/environmentRig.ts`), which builds static ground links, optional riding links and joints, sites, materials, and release metadata from the environment collision world. It declares link `mass: null`, performs no mass, inertia, or gravity calculation, and only converts geometric shapes, anchors, and placements; explicit releases are preserved as declarations. It is generic over environments and rigs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Anchored solids, anchors, and riding places are processed once; no body motion or excluded physics calculation runs.
- Direct calculation: Solids, sites, flat-patch triangulation, and riding-local frames are computed directly by Geometry helpers (`anchoredSolid`, `flatGroundPatch`, `triangulateRegion`).
- Solving: No coordinate or target pose is solved; only direct local-frame composition for riding links.
- Decomposition: Static ground vs ordered riding links are separated; each riding path builds parent-before-child joints and link-local solids and sites.
- Bounds: Sites and frames are placed at declared frames; ambiguous surface bindings are excluded and reported via reserved-name logic, and no tolerance is changed.
- Simplification: Flat ground patches are triangulated once; duplicate riding paths are deduplicated, and release metadata is attached to placements without recomputation.
- Approximation: Flat patches are triangulated into the declared ground geometry; no dynamic or physical approximation is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`environment` is stateless per call and builds fresh rig objects; it keeps no cache and declares all ground and ride links once in parent-before-child order.

- satisfied: true

# src/services/AutoMovieKinematicsRigMaking.ts#AutoMovieKinematicsRigMaking.solid

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`solid` delegates to `anchoredSolid` (`src/internal/rig-making/anchoredSolid.ts`), converting an environment collision shape into an `IAutoMovieRigSolid` with its id, material, and transform. It is a direct geometric conversion with no mass, gravity, equilibrium, or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: It reads only the supplied shape fields once; no body, span, or physics work.
- Direct calculation: The solid object is assembled directly from shape fields and frame; hull points and terrain ground are passed through.
- Solving: No solve or simulation.
- Decomposition: One shape maps to one solid.
- Bounds: No numeric bound or tolerance is evaluated.
- Simplification: Direct object construction with no intermediate physics prep.
- Approximation: Exact shape conversion; no approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`solid` is stateless and retains no cache; the returned solid is reused by the environment rig builder.

- satisfied: true

# src/services/AutoMovieKinematicsRigMaking.ts#AutoMovieKinematicsRigMaking.drawn

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`drawn` delegates to `modelDrawn` (`src/internal/rig-making/modelDrawn.ts`), which measures drawn clearance outside solids via `AutoMovieGeometrySurfaceClearanceOperations.measureDrawnClearance`. It is a generic geometric measurement using Geometry and Interface, and performs no mass, gravity, equilibrium, or dynamics simulation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only links with both a solid and drawn part are measured; loose moving parts are excluded from link drawing via `attachedParts`, and no physics work runs.
- Direct calculation: Drawn clearance is measured directly by Geometry `measureDrawnClearance` from the model tree, placed parts, and rig solids.
- Solving: No coordinate or target solve; geometry clearance is measured directly.
- Decomposition: Model tree and parts-by-link map are built once; each link's drawn clearance is measured independently.
- Bounds: Returns the Geometry-measured displacement per link; missing solids or parts are omitted without inventing a value.
- Simplification: `modelTree`/`linkParts` reuse shared tree construction; placed part ids are marked once.
- Approximation: Geometry measurement uses its exact shape-based clearance operation; no extra fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`drawn` is stateless per call and reuses the Geometry model-tree and clearance operations with no retained cache; `attachedParts` filters loose movers from the measured drawing.

- satisfied: true
