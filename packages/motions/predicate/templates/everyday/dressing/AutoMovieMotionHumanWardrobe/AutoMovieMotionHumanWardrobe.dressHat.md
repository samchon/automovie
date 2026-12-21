# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dressHat

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Place a hat on the crown with a simultaneous steadying reach by the other hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanWardrobe.dressHat` calls `headwear('dressHat', { ...p, item: 'hat' })`, binding `crown` placement and opposite-hand `palm` temple contact while leaving brim clearance and reach kinematics to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Tests in `packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.test.ts` exercise `Wardrobe.dressHat`, verifying hat wear-socket seating on `crown`, steadying `palm` contact at the temple through `hold` and recovery interruption.