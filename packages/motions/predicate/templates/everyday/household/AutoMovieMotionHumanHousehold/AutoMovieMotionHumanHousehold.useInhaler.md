# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.useInhaler

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held inhaler's raise to the lips, a pressing digit sequence at the actuator and the timed lowering, with custodyMove poses for sealed, lower and lowered and a handSequence key at `actuated`, decisive at `actuated`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/physical-care/prepareHumanInhalerAction.ts#prepareHumanInhalerAction`, which builds literal custodyMove pose records and a handSequence operand from the authored mouth frame, poses, digit press and cue lengths, binding them to the precompiled `INHALER` template. The Motion compiler solves the inhaler, hand and digit motion.
