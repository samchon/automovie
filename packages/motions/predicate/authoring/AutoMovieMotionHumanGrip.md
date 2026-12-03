# src/authoring/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.IHandBack

## @evidence contracts/development/common.md#meaningful-documentation

The side selects the dorsal hand surface. The site belongs to the performer, the turn uses degrees about the site's local vertical axis, and the three instants are on the supplied clock.

## @evidence contracts/development/design.md#principled-representation

The phase type ties contact, release and return to known instants. The reach command admits their ordering and the fit.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The grip owner composes contact identity and a site claim. The elbow option reuses the arm reach contract.

# src/authoring/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.handBack

## @evidence contracts/development/common.md#meaningful-documentation

The result carries the fitted reach, the claim, the grip and release events in action seconds, and the contact window in action shares.

## @evidence contracts/development/implementation.md#principled-implementation

The reach fits the dorsal surface to the site frame using the requested rotation. The grip and claim use the same instants, and division by action duration maps those instants to contact shares.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation fits one arm trajectory and resolves one claim. It computes the held window's shares before returning, with no additional contact fit during replay.

# src/authoring/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.drive

## @evidence contracts/development/common.md#meaningful-documentation

The mechanism sets its signed travel in metres or degrees. The articulation starts from its entered state, reaches the final travel at `until`, and holds that value afterward.

## @evidence contracts/development/implementation.md#principled-implementation

The ordinary articulated drive records both stop values with its minimum-jerk curve. The film's scalar reader interpolates within those values and returns the exact stop at and after its end, so a valid mechanical endpoint stays in range. The command still checks the requested travel against the articulation's limits.

A fixed-hinge profile records the exact value of every timed stop, including the ends of its holds. Travel to the hinge's limit selects its declared absolute angle during preparation. During the stroke the reader evaluates the minimum-jerk share from the nearer stop, keeping the posed hinge within its range.

## @evidence contracts/development/implementation.md#efficient-algorithms

The command prepares one scalar curve when the drive is authored. A fixed-hinge profile has at most four stops. Playback selects a prepared span and reads its scalar share.
