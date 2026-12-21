# src/templates/carrier/AutoMovieMotionHumanCar.ts#AutoMovieMotionHumanCar.getIn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines the declared car-entry clock and operation with a crown keep-clear region through the named aperture; the compiler solves the seated entry.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The caller supplies a doorway and the required crown clearance in metres. HumanBase.carEntry declares the two possible lead feet and the clock. The compiler chooses the side and resolves seat and doorway contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK unit test `"the driver sits through the specified aperture before the trailing foot enters"` in `packages/motions/src/templates/carrier/AutoMovieMotionHumanCar.test.ts` prepares `AutoMovieMotionHumanCar.getIn` followed by a seated hold on a staged `AutoMovieArchetypeVehicle` sedan through `AutoMovieCompiler.motion.prepare`, asserting `leadIn < seated < swung`, aperture clearance, and continuity into the seated action. The test currently fails in `motion.selection` (`path: "$.performers[0].actions[0].parts[0].by"`, `value: "toward"`, `"This side needs additional placement or pose evidence."`), which drops the entry action.
