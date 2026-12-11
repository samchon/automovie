# src/motion/IAutoMovieMotionHumanGymMachine.ts#IAutoMovieMotionHumanGymMachine.IBenchPress

## @evidence contracts/development/common.md#meaningful-documentation

Names the bench, holding hand, bar and author-supplied bar frames and seconds.

## @evidence contracts/development/design.md#principled-representation

The back and feet bear while the shaft is fitted at the chest using its actual radius. The second grip follows the same model.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Reuses model affordances, rigid frames and custody.

# src/motion/IAutoMovieMotionHumanGymMachine.ts#IAutoMovieMotionHumanGymMachine.ICycling

## @evidence contracts/development/common.md#meaningful-documentation

The rider names the crank and the ready and revolution times in seconds.

## @evidence contracts/development/design.md#principled-representation

Each cycle advances the existing physical crank by one revolution after the pedal and grip acquisition.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The standard equipment sites carry the five contacts.

# src/motion/IAutoMovieMotionHumanGymMachine.ts#IAutoMovieMotionHumanGymMachine.IRowing

## @evidence contracts/development/common.md#meaningful-documentation

Names the two real sliders, their travel in metres and the ordered drive and recovery spans.

## @evidence contracts/development/design.md#principled-representation

Positive distances are admitted against the existing joints' travel. The two sliders keep their separate configured travels.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The contract reuses the same seated site inputs as cycling.

# src/motion/IAutoMovieMotionHumanGymMachine.ts#IAutoMovieMotionHumanGymMachine.ISites

## @evidence contracts/development/common.md#meaningful-documentation

Defines the machine's seat, paired foot supports and two grips.

## @evidence contracts/development/design.md#principled-representation

The source requires the named surface, articulations and entered seating, then fits each once.

## @evidence contracts/development/design.md#minimal-and-owned-surface

References existing affordances by id.

# src/motion/IAutoMovieMotionHumanGymMachine.ts#IAutoMovieMotionHumanGymMachine.ISideSites

## @evidence contracts/development/common.md#meaningful-documentation

The left and right material sites of the same pair.

## @evidence contracts/development/design.md#principled-representation

The action maps sides to their own prop-local contacts and verifies them through the ride owner.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Only the site's id is needed because the model supplies its geometry.
