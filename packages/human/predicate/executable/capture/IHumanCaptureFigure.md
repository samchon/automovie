# src/executable/capture/IHumanCaptureFigure.ts#IHumanCaptureFigure.dispose

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. This member of `IHumanCaptureFigure` is a declaration without computation; it is judged by `buildPreparedPoseMatrix` (`src/executable/buildPreparedPoseMatrix.ts`), which implements it. I read the public source, but not all of its import closure: 205 of 335 files (27019 lines in the closure) are unread, such as `HUMAN_CAPTURE_CARTOON.ts`, `HUMAN_CAPTURE_SURVEYS.ts`, `HUMAN_CAPTURE_FACES.ts`, 202 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanCaptureFigure` is a declaration without computation; it is judged by `buildPreparedPoseMatrix` (`src/executable/buildPreparedPoseMatrix.ts`), which implements it. `src/executable/capture/HUMAN_CAPTURE_RASTER.ts:2` sets 960 px and states no origin. `src/executable/capture/describeHumanCartoon.ts:44` and `:47` smooth skin over 0.008 m and cloth over 0.015 m for every size of figure. `src/executable/capture/hair/buildHumanCaptureHairMatrix.ts:68` fixes a 0.1 m sphere for every head. 12 further places of this kind are in the closure. Repair: state why this resolution; scale both by a measure of the figure; size the sphere from the head.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanCaptureFigure` is a declaration without computation; it is judged by `buildPreparedPoseMatrix` (`src/executable/buildPreparedPoseMatrix.ts`), which implements it. `src/executable/capture/listHumanCaptureShots.ts:18` discards a different action that has the same name, without saying so. `src/executable/capture/outfit/declareHumanOutfit.ts:42-43` throws without the authored arm, hand and knee girths, and `src/executable/buildPreparedPoseMatrix.ts:117` passes only the authored anatomy, so a person who does not state them is drawn without the outfit although the resolved body could be measured. `src/executable/capture/prepareHumanDrawSource.ts:18` keeps a `WeakMap`. 8 further places of this kind are in the closure. Repair: report or refuse the second action; pass the resolved body's girths; replace it with a plain map owned by the call.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. This member of `IHumanCaptureFigure` is a declaration without computation; it is judged by `buildPreparedPoseMatrix` (`src/executable/buildPreparedPoseMatrix.ts`), which implements it. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false

# src/executable/capture/IHumanCaptureFigure.ts#IHumanCaptureFigure.light

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. This member of `IHumanCaptureFigure` is a declaration without computation; it is judged by `createHumanMatrixStage` (`src/executable/createHumanMatrixStage.ts`), which implements it. I read its one file. No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanCaptureFigure` is a declaration without computation; it is judged by `createHumanMatrixStage` (`src/executable/createHumanMatrixStage.ts`), which implements it. `src/executable/createHumanMatrixStage.ts:64` sets the near plane at 0.05 m and `:90` the widest hollow at 0.04 m (ESTIMATE); neither scales with the figure. Repair: state both as shares of the figure's size.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanCaptureFigure` is a declaration without computation; it is judged by `createHumanMatrixStage` (`src/executable/createHumanMatrixStage.ts`), which implements it. The code it imports calls host math that is not exactly rounded at `src/executable/createHumanMatrixStage.ts:77` (`Math.log2`). Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanCaptureFigure` is a declaration without computation; it is judged by `createHumanMatrixStage` (`src/executable/createHumanMatrixStage.ts`), which implements it. Test code that calls it: `packages/human/src/internal/test/skin-rig/createHumanCaptureTubeFigure.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/executable/capture/IHumanCaptureFigure.ts#IHumanCaptureFigure.touch

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. This member of `IHumanCaptureFigure` is a declaration without computation; it is judged by `prepareHumanCaptureTouch` (`src/executable/capture/prepareHumanCaptureTouch.ts`), which implements it. I read the 4 files of its import closure (`prepareHumanCaptureTouch.ts`, `nameHumanRigValues.ts`, `takeHumanProduct.ts`, `AutoMovieHumanoidBoneParents.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanCaptureFigure` is a declaration without computation; it is judged by `prepareHumanCaptureTouch` (`src/executable/capture/prepareHumanCaptureTouch.ts`), which implements it. `src/executable/capture/prepareHumanCaptureTouch.ts:81` sets a 0.0005 m, 0.5 degree, 0.001 s tolerance and states no origin. Repair: state the origin and scale the length by the person.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Holds. This member of `IHumanCaptureFigure` is a declaration without computation; it is judged by `prepareHumanCaptureTouch` (`src/executable/capture/prepareHumanCaptureTouch.ts`), which implements it. I read the 4 files of its import closure (`prepareHumanCaptureTouch.ts`, `nameHumanRigValues.ts`, `takeHumanProduct.ts`, `AutoMovieHumanoidBoneParents.ts`). It reads no clock or random source, keeps no module-level cache or `WeakMap`, calls no inexact host math, and I found no silent default, clamp or dropped part.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanCaptureFigure` is a declaration without computation; it is judged by `prepareHumanCaptureTouch` (`src/executable/capture/prepareHumanCaptureTouch.ts`), which implements it. Test code that calls it: `packages/human/src/executable/capture/prepareHumanCaptureTouch.test.ts`, `packages/human/src/executable/capture/underwear/buildHumanDressedMatrix.test.ts`, `packages/human/src/executable/capture/underwear/prepareHumanUnderwearMount.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
