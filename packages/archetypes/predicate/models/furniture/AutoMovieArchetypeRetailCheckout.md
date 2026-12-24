# src/models/furniture/AutoMovieArchetypeRetailCheckout.ts#AutoMovieArchetypeRetailCheckout.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The hand scanner has a leaning grip, a trigger that slides into it and a window that looks ahead. The counter has a belt, a scanner glass, a ledge and a bag hook. The belt is a still body here, with no drive declared.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Both layouts are sums and halves of the author's figures. The trigger's hollow front and the hook's quarter curl are outlines the compiler extrudes and sweeps, and each constraint says what the author's figures must leave room for. The window's row takes both chamfers off the head's height, as the row for its width does, and the authored window fits between them. In `createBarcodeScannerArchetype.ts` the trigger's bulge stands half its depth ahead at half its height, a share no author can change. Repair: declare the bulge as a dimension.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The checkout cases stand the head on its grip with the palm square on its back, pass goods from the belt onto the glass at one level and hang a full bag clear of the floor. A unit test reports a packing area that leaves the counter. The pulled trigger takes the finger's place in its hollow front with it. A window one millimetre taller than the flat between the chamfers is reported. That case in `retailCheckoutCases.ts` was changed and not run. Repair: run the suite.

- satisfied: false
