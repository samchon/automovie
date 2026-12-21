# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dressGlasses

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Place glasses on the nose bridge with a simultaneous steadying reach by the other hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanWardrobe.dressGlasses` calls `headwear('dressGlasses', { ...p, item: 'glasses' })`, binding `noseBridge` placement and opposite-hand `indexTip` ear contact while leaving frame alignment and reach kinematics to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Tests in `packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.test.ts` exercise `Wardrobe.dressGlasses`, verifying glasses wear-socket seating on `noseBridge`, steadying `indexTip` contact on the ear during `hold` and recovery interruption.