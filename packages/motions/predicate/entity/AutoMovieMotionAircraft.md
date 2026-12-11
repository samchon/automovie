# src/entity/AutoMovieMotionAircraft.ts#AutoMovieMotionAircraft.IResult

## @evidence contracts/development/common.md#meaningful-documentation

The pose plan in either branch stays on the course's original clock. A failure describes the underivable flight phase or propeller binding with the authored path and the engine's measured bounds where available.

## @evidence contracts/development/design.md#principled-representation

An engine flight refusal carries the admitted prefix or its held starting frame. A propeller refusal leaves the joint at its rest pose and preserves that body motion.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The payload is an ordinary entity plan. The only local error names the authored propeller link. The other errors belong to the flight kernel.

# src/entity/AutoMovieMotionAircraft.ts#AutoMovieMotionAircraft.flight

## @evidence contracts/development/common.md#meaningful-documentation

The wrapper uses the entity's authored legs, starting frame and any named propeller. It reports all independent course and binding findings while retaining a replayable pose.

## @evidence contracts/development/implementation.md#principled-implementation

The flight kernel supplies the root trajectory and phase cues. The propeller turns about the body's normalized forward axis only when the link permits independent continuous travel.

## @evidence contracts/development/implementation.md#efficient-algorithms

One course and one optional propeller reader prepare before sampling. Only retained flight spans enter the rate-law integration. A held entry has zero travel.

# src/entity/AutoMovieMotionAircraft.ts#AutoMovieMotionAircraft.along

## @evidence contracts/development/common.md#meaningful-documentation

The result preserves the supplied trajectory's film window and cues. A refused bank or propeller reports its finding and retains the attempted trajectory.

## @evidence contracts/development/implementation.md#principled-implementation

Engine banking and joint admission are independent. The propeller phase uses the published cruise rate over the retained time window.

## @evidence contracts/development/implementation.md#efficient-algorithms

The trajectory is sampled once per pose read. Propeller travel uses one elapsed-time calculation.
