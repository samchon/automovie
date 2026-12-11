# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IStrike

## @evidence contracts/development/common.md#meaningful-documentation

The request names the prop, impact cue, displayed effector and outgoing aim. A held effector can name its carrying hand. A segment names a particular face along one of the performer's links. The caller may require the struck sphere to touch that effector's material face.

## @evidence contracts/development/design.md#principled-representation

The impact cue belongs to the prepared action's clock. The custody command checks the prop is loose, resolves the effector on the fitted body, and admits the actual collider for a sphere contact. Deflection adds a check on the incoming flight and outward normal.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The caller selects the contact policy and the aim separately. The strike keeps the radius, held transform and film tolerance at their existing owners.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.StrikeEffector

## @evidence contracts/development/common.md#meaningful-documentation

The strike addresses either one of the established effectors or a named face along an acting performer's link.

## @evidence contracts/development/design.md#principled-representation

A segment must name a face so the collision has an exterior position and outward normal in the displayed posture.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Link shares, face conventions and collider geometry come from the existing segment target and its fitted frame reader.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IMeasurePush

## @evidence contracts/development/common.md#meaningful-documentation

The request names the carrier, one or two distinct gripping hands, the travel direction and an authored force or loaded resistance. A drag puts the handles behind the travel heading.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Measurement and playback share the same handle declarations and resistance input. Direction selects lean and handle placement while the prepared carrier track keeps the same rigid joint and prop bindings.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IPress

## @evidence contracts/development/common.md#meaningful-documentation

The prop subject and named palm sites use the existing handle descriptors. A push applies forward force and a pull applies backward force, in newtons.

## @evidence contracts/development/design.md#principled-representation

The direction and horizontal force select pressure and body lean while the entered support supplies the plant. The input has no prop path.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IPreparedPress

## @evidence contracts/development/design.md#principled-representation

The prepared aim gives the shared phase clock its distance and target width. Placement consumes that clock and the stationary base, without resolving the palm faces again.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IPressPlacement

## @evidence contracts/development/common.md#meaningful-documentation

The planted base is retained while the palms approach, bear between the two named cues, and return by the act's end.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.ILaunch

## @evidence contracts/development/common.md#meaningful-documentation

Launch takes a stated aim or inherits the fitted grip's world motion at the named release cue.

## @evidence contracts/development/design.md#principled-representation

The inherited aim uses the displayed frame and both rates together. The spin follows the exact local axis of a nonspherical body's measured angular velocity.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The release reads the existing prepared grip. The flight owns propagation from that state.
