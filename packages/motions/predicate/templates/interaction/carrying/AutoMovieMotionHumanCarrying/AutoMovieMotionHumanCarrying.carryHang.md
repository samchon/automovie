# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryHang

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes loads hanging from one or both hands by declaring a per-side reach goal to the `hang` place, a custody carry per held prop, and a settle/settled timing sequence on the hanging-carry declaration.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/carrying/prepareHumanHangingCarry.ts#prepareHumanHangingCarry`, which builds the literal load, transport-length and `Reach.arm`/`Custody.prepareCarry` declarations and binds them to the precompiled `HANGING_CARRY` template. The Motion compiler solves the arm hang and grip motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrying.carryHang: Motion template. It composes loads hanging from one or both hands by declaring a per-side reach goal to the `hang` place, a custody carry per held prop, and a settle/settled timing sequence on the hanging-carry declaration. The public SDK test `packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.remaining.test.ts` ("carrying carryHang prepares the hanging carry and its settled event") exercises `AutoMovieMotionHumanCarrying.carryHang` directly and asserts that carrying carryHang prepares the hanging carry and its settled event.
