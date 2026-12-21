# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieStill

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Use lieDown for the specified pose and hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates props to lieDown with from set to "standing" so the requested lying or seated posture follows the standing descent stages and holds for props.hold. Computes no posture settling offsets or ground-plane elevations.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts` (`"a lateral descent turns from the grounded back onto the named side"` and `"a turn via the left side and a longitudinal half turn follow a prone entry"`). The tests prepare `lieStill` for `lateralLeft`, `lateralRight`, and `prone` through `AutoMovieCompiler.motion.prepare`, checking `seatContact < supine < settled` with final lateral orientation and `kneeContact < handsDown < prone`.
