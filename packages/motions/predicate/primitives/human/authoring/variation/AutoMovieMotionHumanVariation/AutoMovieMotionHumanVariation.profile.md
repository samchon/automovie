# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.profile

## @evidence ../../../../../../src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.profile

The one-argument call returns an IProfileQuery with the requested cohort. The context overload compiles that declaration through `src/primitives/compiler/AutoMovieMotionVariationCompiler.ts#AutoMovieMotionVariationCompiler.compile` and binds it to the supplied occurrence. Step locomotion uses the same compiler branch in `src/internal/step-authoring/prepare-step-locomotion/prepare.ts`.

Only binding supplies the rig to `src/internal/seeded-variation/prepareHumanVariationProfile.ts#prepareHumanVariationProfile`. The service selects the cohort row, derives gait and proportions from the body and reports the measurements used. An unsupported cohort keeps the selection refusal.
