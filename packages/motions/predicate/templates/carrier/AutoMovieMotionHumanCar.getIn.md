# src/templates/carrier/AutoMovieMotionHumanCar.ts#AutoMovieMotionHumanCar.getIn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines the declared car-entry clock and operation with a crown keep-clear region through the named aperture; the compiler solves the seated entry.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The caller supplies a doorway and the required crown clearance in metres. HumanBase.carEntry declares the two possible lead feet and the clock. The compiler chooses the side and resolves seat and doorway contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case in `src/templates/carrier/AutoMovieMotionHumanCar.test.ts` checks the order of the entry cues, the linked rest times, and continuity into a seated action.

Prior coverage before the SDK migration follows. The current implementation is unverified.

AutoMovieMotionHumanCar.getIn: Combines the declared car-entry clock and operation with a crown keep-clear region through CAR_ENTRY; the compiler solves the seated entry. The feature case `carrier-car-get-in` in `packages/motions/src/executable/cases/feature/carrierFeatures.ts` stands an average performer beside the driver's door of a stock sedan, facing the car, and plays `getIn` onto the prepared `driverSeat` through the `driverAperture`. It requires `leadIn`, `seated` and `swung` in that order, and the performer to end seated.
