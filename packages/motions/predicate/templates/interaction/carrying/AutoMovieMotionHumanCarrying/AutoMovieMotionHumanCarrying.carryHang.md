# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryHang

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes loads hanging from one or both hands by declaring a per-side reach goal to the `hang` place, a custody carry per held prop, and a settle/settled timing sequence on the hanging-carry declaration.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/carrying/prepareHumanHangingCarry.ts#prepareHumanHangingCarry`, which builds the literal load, transport-length and `Reach.arm`/`Custody.prepareCarry` declarations and binds them to the precompiled `HANGING_CARRY` template. The Motion compiler solves the arm hang and grip motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCarrying.carryHang` keeps its promise: Motion template. It composes loads hanging from one or both hands by declaring a per-side reach goal to the `hang` place, a custody carry per held prop, and a settle/settled timing sequence on the hanging-carry declaration. The namespace SDK cases in `packages/motions/src/executable/cases/feature/carryingFeatures.ts` (carry-box, carry-tray, carry-lift-two-hand) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
