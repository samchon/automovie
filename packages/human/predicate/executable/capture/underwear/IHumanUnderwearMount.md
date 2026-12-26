# src/executable/capture/underwear/IHumanUnderwearMount.ts#IHumanUnderwearMount.checkWearer

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

The binding reads the body, its declared source regions and the independent mesh solids of the prepared rig. Each solid supplies its exact part id. A decoration with no solid contributes no obstacle. Names, measures, sex and pose do not select a method.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The scene graph supplies each parent and model matrix. Each distinct edge between a drawn piece and the model enters the binding once. Preparation visits the solids, drawn regions and their parent paths. Each check visits the retained edges and the physical surfaces once. It compares identity and existing matrix values without a geometric tolerance, a discretization or a time limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

The mount owns its references to one instance, preparation, rest shape and set of parents. The scene and the fit share that check. A missing surface, cyclic path or changed rest shape prevents acquisition. A broken binding or a released mount stops fitting or inspection before a changed drawing can be shown as measured. Returning to the original parent restores the binding. The operation has no state shared between instances.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

`prepareHumanUnderwearMount.test.ts` moves a skin and a separate solid to another group with an identical transform on a tube. `buildHumanUnderwearMatrix.required.test.ts` checks the required layers on another tube fixture. The same parent changes on unrelated full human builds remain unproven.

- satisfied: false

# src/executable/capture/underwear/IHumanUnderwearMount.ts#IHumanUnderwearMount.dispose

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. This member of `IHumanUnderwearMount` is a declaration without computation; it is judged by `prepareHumanUnderwearMount` (`src/executable/capture/underwear/prepareHumanUnderwearMount.ts`), which implements it. I read the public source, but not all of its import closure: 11 of 32 files (2237 lines in the closure) are unread, such as `HUMAN_CAPTURE_KNIT.ts`, `poseGarmentWearer.ts`, `withHumanWarnings.ts`, 8 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Unproven. This member of `IHumanUnderwearMount` is a declaration without computation; it is judged by `prepareHumanUnderwearMount` (`src/executable/capture/underwear/prepareHumanUnderwearMount.ts`), which implements it. I read the public source, but not all of its import closure: 11 of 32 files (2237 lines in the closure) are unread, such as `HUMAN_CAPTURE_KNIT.ts`, `poseGarmentWearer.ts`, `withHumanWarnings.ts`, 8 more. The origin, unit and range of its constants are unchecked. Repair: read those files and state each constant's basis.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

The mount retires its checks and updates before releasing any resource. It detaches each mesh and attempts geometry and material release even if an earlier step failed. `prepareHumanUnderwearMount.test.ts` verifies independent mounts and a failed geometry release. The test does not cover resource substitution after measurement. Check ownership if a consumer replaces the material or geometry before disposal.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanUnderwearMount` is a declaration without computation; it is judged by `prepareHumanUnderwearMount` (`src/executable/capture/underwear/prepareHumanUnderwearMount.ts`), which implements it. Test code that calls it: `packages/human/src/executable/capture/underwear/prepareHumanUnderwearMount.test.ts`, `packages/human/src/executable/capture/underwear/buildHumanDressedMatrix.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/executable/capture/underwear/IHumanUnderwearMount.ts#IHumanUnderwearMount.update

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. This member of `IHumanUnderwearMount` is a declaration without computation; it is judged by `prepareHumanUnderwearMount` (`src/executable/capture/underwear/prepareHumanUnderwearMount.ts`), which implements it. I read the public source, but not all of its import closure: 11 of 32 files (2237 lines in the closure) are unread, such as `HUMAN_CAPTURE_KNIT.ts`, `poseGarmentWearer.ts`, `withHumanWarnings.ts`, 8 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Unproven. This member of `IHumanUnderwearMount` is a declaration without computation; it is judged by `prepareHumanUnderwearMount` (`src/executable/capture/underwear/prepareHumanUnderwearMount.ts`), which implements it. I read the public source, but not all of its import closure: 11 of 32 files (2237 lines in the closure) are unread, such as `HUMAN_CAPTURE_KNIT.ts`, `poseGarmentWearer.ts`, `withHumanWarnings.ts`, 8 more. The origin, unit and range of its constants are unchecked. Repair: read those files and state each constant's basis.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

`prepareHumanUnderwearMount` checks the current shape revision, retained source order and posed copies before running `fit.update` on the actual draw buffers. A required garment stays hidden after a failed update and the error carries the report. The fit still depends on host `Math.hypot` and `Math.atan2` in `src/internal/garment-wearer/measureGarmentWearer.ts`. Route these calls through `AutoMovieGeometryMath` and verify the measurements.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanUnderwearMount` is a declaration without computation; it is judged by `prepareHumanUnderwearMount` (`src/executable/capture/underwear/prepareHumanUnderwearMount.ts`), which implements it. Test code that calls it: `packages/human/src/executable/capture/underwear/prepareHumanUnderwearMount.test.ts`, `packages/human/src/executable/capture/underwear/buildHumanDressedMatrix.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
