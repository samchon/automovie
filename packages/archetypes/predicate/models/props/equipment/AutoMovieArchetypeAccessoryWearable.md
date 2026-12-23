# src/models/props/equipment/AutoMovieArchetypeAccessoryWearable.ts#AutoMovieArchetypeAccessoryWearable.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

An open belt is a strap, a square buckle, a pin on its hinge and a keeper, and the compiler hangs the strap when the author gives its cloth. The fault is `createFastenedBelt.ts`: a worn belt is a second, rigid model, so it cannot be buckled, tightened or let out. A strap that the compiler bends round the waist and closes in the buckle replaces it.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The keeper of the fastened belt is an input with a default and lies where a cast meets the tongue. The fault is the `constraints` of `createBelt.ts` and `createFastenedBelt.ts`: they judge by formulas of this model whether the strap passes the buckle and the parts lie apart. A general check of parts that meet replaces them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Each belt is built at two sizes. The lifted pin leaves the buckle's frame open and refuses to turn past its stop, a fastened strap leaves the waist's breadth free, its tongue runs on past the buckle and its keeper holds the tongue beside it. A strap wider than its buckle, one as thick as it is wide and a waist too narrow for the keeper are refused. These tests have not run since the source changed.

- satisfied: false
