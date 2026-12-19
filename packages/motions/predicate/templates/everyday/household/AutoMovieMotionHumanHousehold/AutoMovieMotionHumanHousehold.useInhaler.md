# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.useInhaler

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held inhaler's raise to the lips, a pressing digit sequence at the actuator and the timed lowering, with custodyMove poses for sealed, lower and lowered and a handSequence key at `actuated`, decisive at `actuated`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/physical-care/prepareHumanInhalerAction.ts#prepareHumanInhalerAction`, which builds literal custodyMove pose records and a handSequence operand from the authored mouth frame, poses, digit press and cue lengths, binding them to the precompiled `INHALER` template. The Motion compiler solves the inhaler, hand and digit motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHousehold.useInhaler: Motion template. It composes a held inhaler's raise to the lips, a pressing digit sequence at the actuator and the timed lowering, with custodyMove poses for sealed, lower and lowered and a handSequence key at `actuated`, decisive at `actuated`. The feature case `household-use-inhaler` in `packages/motions/src/executable/cases/feature/householdFeatures.ts` has an average performer stand 0.3 seconds, pick up a 0.09 m slim inhaler whose mouthpiece juts 30 mm from its near side by its `grip`, and play `useInhaler` of it with the right hand in the `mouth` site frame, sealing with the mouthpiece on the frame origin and pressing with the index finger. It requires `sealed` to come no later than `actuated`, the inhaler's `mouthpiece` site to meet the mouth region at `sealed` and at `actuated`, and the right hand to grip the inhaler at the end of the film.
