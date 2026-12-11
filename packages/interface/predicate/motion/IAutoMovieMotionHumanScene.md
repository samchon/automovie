# src/motion/IAutoMovieMotionHumanScene.ts#IAutoMovieMotionHumanScene.IMountedPropDisplay

## @evidence contracts/development/common.md#meaningful-documentation

The contract identifies the seat, ride and inert prop display, with optional mounting and film cue. Without a cue, the display starts with the ride.

## @evidence contracts/development/design.md#principled-representation

The recipe reuses the sit, ride and prop cue contracts. It refuses assigning a carrier site to the display hand. Placement checks the carrier and overlay span.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The added values only compose existing actions. Those actions still own their motion, units and frames.

# src/motion/IAutoMovieMotionHumanScene.ts#IAutoMovieMotionHumanScene.IPropCueResponse

## @evidence contracts/development/common.md#meaningful-documentation

The first actor's display anchor identifies the accent used to time the second actor's response.

## @evidence contracts/development/design.md#principled-representation

The response is a tagged variant with only the inputs used by its template. The recipe requires distinct actors, and the chain's sync resolves the anchor.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The contract holds the display, its anchor and the response. The templates own movement and support.

# src/motion/IAutoMovieMotionHumanScene.ts#IAutoMovieMotionHumanScene.PropCueResponse

## @evidence contracts/development/common.md#meaningful-documentation

The response is an independent fall, exit or brief reaction at the display accent.

## @evidence contracts/development/design.md#principled-representation

The tag determines the movement and the payload that applies. The selected template checks its own prerequisites.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The alternatives reuse the existing movement inputs and add only a response discriminator.

# src/motion/IAutoMovieMotionHumanScene.ts#IAutoMovieMotionHumanScene.IFallResponse

## @evidence contracts/development/common.md#meaningful-documentation

The actor settles to the floor and can stay down for the requested seconds. The knockdown template supplies the default when absent.

## @evidence contracts/development/design.md#principled-representation

The fall tag requires no target, and the knockdown template bounds the hold and admits the floor route.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The scene passes through the time on the floor. The fall template owns its trajectory and contacts.

# src/motion/IAutoMovieMotionHumanScene.ts#IAutoMovieMotionHumanScene.IExitResponse

## @evidence contracts/development/common.md#meaningful-documentation

The actor leaves on the cue along an authored walk.

## @evidence contracts/development/design.md#principled-representation

The exit tag requires the ordinary walk inputs. The gait template admits the destination and route.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The scene passes the walk parameters through to their owner.

# src/motion/IAutoMovieMotionHumanScene.ts#IAutoMovieMotionHumanScene.IGroupResponse

## @evidence contracts/development/common.md#meaningful-documentation

The actor gives a brief grounded response while tracking the authored focus.

## @evidence contracts/development/design.md#principled-representation

The reaction tag requires an ordinary grounded reaction payload, which the group command admits.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The scene passes the focus and response through to their existing owner.
