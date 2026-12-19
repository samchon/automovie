# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryHang

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes loads hanging from one or both hands by declaring a per-side reach goal to the `hang` place, a custody carry per held prop, and a settle/settled timing sequence on the hanging-carry declaration, which is an overlay played over the walk or stand beneath.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/carrying/prepareHumanHangingCarry.ts#prepareHumanHangingCarry`, which builds the literal load, transport-length and `Reach.arm`/`Custody.prepareCarry` declarations and binds them to the precompiled `HANGING_CARRY` template. The Motion compiler solves the arm hang and grip motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrying.carryHang promises that loads held in the hands, played over a walk, hang from straight arms from `settled` on and stay in their hands after the action. The feature case `carry-hang-kettlebells` in `packages/motions/src/executable/cases/feature/carryingFeatures.ts` stages two stock kettlebells on the floor at (±0.25, 0, 0.3). The left and right hands each pick one up by its `grip`, and the person then walks 1.5 m ahead with `carryHang` (both bells, 3 s) played over the walk. The case requires each hand to grip its own bell at `settled` and at the film's end, and the hips to have travelled at least half the walk.
