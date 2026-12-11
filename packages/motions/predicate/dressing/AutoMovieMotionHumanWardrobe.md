# src/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.bindPartner

## @evidence contracts/development/common.md#meaningful-documentation

The action reads the partner and the staged prop from the cast.

## @evidence contracts/development/implementation.md#principled-implementation

The wearing and connection begin on the placed prop cues and the hand returns after the transfer.

## @evidence contracts/development/implementation.md#efficient-algorithms

The existing dressing planner computes a held reach and one custody transfer. Playback reads the resulting track and connection.

# src/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.prepareJacketSeat

## @evidence contracts/development/common.md#meaningful-documentation

The entered carrying hand and the garment's wear socket define the held goal. The garment also declares both sleeve openings.

## @evidence contracts/development/implementation.md#principled-implementation

The sleeve commands and seating command use the same collar frame. The standard custody placement ends the hand contact when the chest wearing starts.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation reads the collar and its chest-relative transform once. The seat uses the caller's shared clock and the existing reach and custody planners.

# src/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.jacketOn

## @evidence contracts/development/common.md#meaningful-documentation

At `jacketWorn` the performer releases the seated jacket. `relax` leaves each hand available for its own sleeve thread.

## @evidence contracts/development/implementation.md#principled-implementation

The template composes the public jacket seating command with the entered body support and phases. The held socket is the transport effector on the shared clock.

## @evidence contracts/development/implementation.md#efficient-algorithms

The measured travel supplies both moving phases. Playback reads the prepared custody parts and timed tracks.

# src/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.coatPartner

## @evidence contracts/development/common.md#meaningful-documentation

The performer enters with a held jacket and names a distinct partner and positive hold.

## @evidence contracts/development/implementation.md#principled-implementation

The jacket's wear socket and the recipient's chest frame determine the fit. Admission refuses accessories with an incompatible socket.

## @evidence contracts/development/implementation.md#efficient-algorithms

The collar target, movement length and phase timing are prepared once before the carried reach is read.

# src/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dressPartner

## @evidence contracts/development/common.md#meaningful-documentation

The performer brings a held accessory to the recipient's named region.

## @evidence contracts/development/implementation.md#principled-implementation

The custody owner ends the grip at the same instant the wearable's attachment begins.

## @evidence contracts/development/implementation.md#efficient-algorithms

A single reach action prepares the accessory's socket placement and the body's support.

# src/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.thread

## @evidence contracts/development/common.md#meaningful-documentation

Footwear uses the authored shoe and seat, the grounded companion foot, and the carrying or reaching hand. Footwear clearance is measured from the world floor when the exchange rises.

## @evidence contracts/development/implementation.md#principled-implementation

The existing attached-body placement and ranked presentation fallback adapt MoveIt2 and MoveIt Task Constructor. The material reader applies MoveIt2's `touch_links` rule to the grasping hand and digits during the attachment, with all other pairs still checked against the staged chair and garment. The axial roll uses Drake's shortest quaternion representative before extracting the signed twist. The heel-wall contact uses a bounded orientation region coupled with the elbow swivel. [MoveIt2 attached body](https://github.com/moveit/moveit2/blob/7c7fcaefc/moveit_core/robot_state/src/attached_body.cpp) · [MoveIt2 touch links](https://github.com/moveit/moveit2/blob/7c7fcaefc/moveit_core/collision_detection_fcl/src/collision_common.cpp#L121-L145) · [Drake closest quaternion](https://github.com/RobotLocomotion/drake/blob/3111d8cc63b787f492f34824265f7a665bd7948f/math/quaternion.h) · [Berenson et al. pose regions](https://doi.org/10.1177/0278364910396389)

## @evidence contracts/development/implementation.md#efficient-algorithms

The existing footwear passage separates geometric presentation search from swept arm certification. Leg range and material feasibility now bound the raised search before wrist admission. The held-arm validity check rejects failed floor and raised keys before the expensive trajectory. [MoveIt2 IK validity callback](https://github.com/moveit/moveit2/blob/7c7fcaefc/moveit_core/robot_state/src/robot_state.cpp#L1612-L1628) · [MoveIt Task Constructor fallbacks](https://github.com/moveit/moveit_task_constructor/blob/8762faeab116/core/src/container.cpp#L835-L844)

# src/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.presentHand

## @evidence contracts/development/common.md#meaningful-documentation

The hand defaults to the left, and the authored positive hold is in seconds.

## @evidence contracts/development/implementation.md#principled-implementation

The presentation target is placed in the entry body frame and remains available through the hold.

## @evidence contracts/development/implementation.md#efficient-algorithms

The reach target and phases are prepared once and carried by the existing hand planner.

# src/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.slipRing

## @evidence contracts/development/common.md#meaningful-documentation

A partner must already present the hand that receives the held ring.

## @evidence contracts/development/implementation.md#principled-implementation

The recipient's phalanx keeps the worn ring and the dresser's other hand steadies the forearm through the transfer.

## @evidence contracts/development/implementation.md#efficient-algorithms

The planner prepares one set of phases and contact tracks. It reads the presented frame through the partner reader.

# src/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.tipHat

## @evidence contracts/development/common.md#meaningful-documentation

The prop is already worn and names a brim grip the free hand can reach.

## @evidence contracts/development/implementation.md#principled-implementation

The lift passes the hat from its wearing frame to the hand and reseats it at its existing offset.

## @evidence contracts/development/implementation.md#efficient-algorithms

The owner prepares the grip, lift and return paths with one sequence of phase times.
