# src/authoring/AutoMovieMotionHumanCrossing.ts#AutoMovieMotionHumanCrossing.IPreparedVault

## @evidence contracts/development/common.md#meaningful-documentation

The result gives the grounded crossing's action seconds and the authoring part that plays it, including fixture and floor contacts.

## @evidence contracts/development/design.md#principled-representation

The crossing planner binds the timed support sequence and its fixture geometry. Both the duration and the part come from that plan after a successful fit.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The consuming template sizes its clock from the duration and puts the part on it. The intermediate crossing fit and clearance queries stay with the crossing planner.

# src/authoring/AutoMovieMotionHumanCrossing.ts#AutoMovieMotionHumanCrossing.prepareVault

## @evidence contracts/development/common.md#meaningful-documentation

The action reads the planted entry, one named fixed top and the bearing hand. The body crosses while that palm and the opposite foot bear, then leaves the obstacle on both feet. A tilted or unreachable top and a collision are refusals.

## @evidence contracts/development/implementation.md#principled-implementation

The London Parkour Step Vault 02 contact sequence is fitted by the existing named crossing planner. Support windows and collision geometry belong to the declared fixture. The authoring command converts that fitted result to the base with its recorded cues.

## @evidence contracts/development/implementation.md#efficient-algorithms

The duration and support plan are computed in preparation. Playback reads the prepared posture track using the caller's action second and does not search for a crossing again.
