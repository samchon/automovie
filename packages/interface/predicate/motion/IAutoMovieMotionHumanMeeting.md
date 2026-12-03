# src/motion/IAutoMovieMotionHumanMeeting.ts#IAutoMovieMotionHumanMeeting.IShareOrdinary

## @evidence contracts/development/common.md#meaningful-documentation

Ordinary meeting kinds can name their prop and film window. The start is the contact request, and the interval between supplied bounds sets the dwell.

## @evidence contracts/development/design.md#principled-representation

The ordinary variant accepts role-defined placement and the authored window. Fixed tabletop seating keeps its distinct contact inputs and scheduling rules.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The ordinary share reuses the meeting's existing window type instead of requiring the caller to unpack film bounds into time and duration.

# src/motion/IAutoMovieMotionHumanMeeting.ts#IAutoMovieMotionHumanMeeting.ILink

## @evidence contracts/development/common.md#meaningful-documentation

The link names its partner and action-clock window. Following hands and segment bearing require the partner's earlier placed action.

## @evidence contracts/development/design.md#principled-representation

The role selects independent motion or a lagged native gait. The anchor binds each bearing variant to the placed partner span containing the entire half-open hold. Moving segment bearing needs two complete fixed poses with identical world displacement from one affine or quadratic cell or matching minimum-jerk cells. Each intersecting minimum-jerk cell uses the same stop times on the film clock.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The bearing variant reuses the same action anchor, named instants and material target shared by the link.

# src/motion/IAutoMovieMotionHumanMeeting.ts#IAutoMovieMotionHumanMeeting.ILinkHold

## @evidence contracts/development/common.md#meaningful-documentation

The hold names the actor's material effector, the receiver's named region and whether the contact grips or bears.

## @evidence contracts/development/design.md#principled-representation

The canonical posterior elbow, forearm midpoint or sternum retains a single no-load bearing contact. The sternum meets the receiver's upper back. Each site can also bear while fixed poses follow the same affine, constant-acceleration or minimum-jerk translation. Matching minimum-jerk cells keep the same offset between the roots at each shared stop. Position, opposing normals and collider separation are measured on the displayed bodies.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Bearing uses the shared effector tags and site target. The contact uses the same prepared part as a hand hold.

# src/motion/IAutoMovieMotionHumanMeeting.ts#IAutoMovieMotionHumanMeeting.ILinkPair

## @evidence contracts/development/common.md#meaningful-documentation

The pair supplies each role's gait source and clock, the spring parameters, and an authored horizontal rest offset from leader to follower in world metres.

## @evidence contracts/development/design.md#principled-representation

Preparation checks that the hold fits both clocks and that both actor entries can use the linked gait. The rest offset is horizontal so it cannot request a change of floor height.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One shared declaration supplies the rest separation and timing once for both roles.

# src/motion/IAutoMovieMotionHumanMeeting.ts#IAutoMovieMotionHumanMeeting.ILinkLeader

## @evidence contracts/development/common.md#meaningful-documentation

The leader provides an action context, its clock and a native prepared level-ground walk.

## @evidence contracts/development/design.md#principled-representation

The native walk defines the action-space root, foot events and foot supports. The pair admits the complete walk before it prepares the follower.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The role uses the same prepared part that the step command returns. The link needs the leader's clock bounds and no second gait vocabulary.

# src/motion/IAutoMovieMotionHumanMeeting.ts#IAutoMovieMotionHumanMeeting.ILinkFollower

## @evidence contracts/development/common.md#meaningful-documentation

The role provides its entry and names the instant it closes and releases its holds on the leader. A separately fitted straight walk begins at that opening before the declared lag is applied.

## @evidence contracts/development/design.md#principled-representation

The clock type limits the start and end to its declared instants. The pair checks their order and admits holds on this leader. The optional follower walk must start at the linked opening, use its own body's level-ground support geometry and match the leader's relative footfall schedule.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The role reuses the link's hold and clock declarations and the step command's existing prepared-part shape. The prepared pair resolves the other role and places the follower gait on its lagged clock.

# src/motion/IAutoMovieMotionHumanMeeting.ts#IAutoMovieMotionHumanMeeting.IPreparedLinkPair

## @evidence contracts/development/common.md#meaningful-documentation

The prepared pair binds one linked base each for the leader and follower.

## @evidence contracts/development/design.md#principled-representation

Both prepared roles come from the same admission of the actors, spring and window.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The link selects the role fitted to the actor's context and returns that body's existing prepared-part representation.

# src/motion/IAutoMovieMotionHumanMeeting.ts#IAutoMovieMotionHumanMeeting.IPreparedLinkRole

## @evidence contracts/development/common.md#meaningful-documentation

The role records the performer, body and time-zero film offset for its prepared part.

## @evidence contracts/development/design.md#principled-representation

The prepared part is bound to a body and clock. Link selection verifies these before giving the part to an actor.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The identity lets the public command select its actor's part without storing the whole action context.

# src/motion/IAutoMovieMotionHumanMeeting.ts#IAutoMovieMotionHumanMeeting.ILinkPairPart

## @evidence contracts/development/common.md#meaningful-documentation

The link takes the admitted pair and selects the role for the supplied context.

## @evidence contracts/development/design.md#principled-representation

The pair field distinguishes selection of a prepared pair from planning a one-way hold on an earlier actor.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Selection needs only the pair and the existing link context. The body, subject and clock come from their owners.
