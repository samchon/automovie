# src/motion/IAutoMovieMotionGoal.ts#IAutoMovieMotionGoal

## @evidence contracts/development/design.md#principled-representation

One goal contract serves every entity: the effector is the vocabulary's own type parameter, and the target is a frame reference read at the sampled second, so a goal on a moving thing follows it without the goal knowing what moves. The window is left to the command that takes the goal, so one goal is reused across stages, and every refinement (alignment, approach, straight segments, freedom, tolerance, margin, tracking, reaction delay) is an optional field whose absence has one stated meaning.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two required fields fix the contact (which point, which frame); the optional ones are the constraint forms the owners actually read, after Drake's inverse-kinematics constraints and Unity's two-bone and aim settings. Nothing in it is human-specific: the human vocabulary binds it as `IAutoMovieMotionHumanEffectorGoal`.

# src/motion/IAutoMovieMotionGoal.ts#IAutoMovieMotionGoal.ITolerance

## @evidence contracts/development/design.md#principled-representation

A tolerance splits into the region the point may lie in and the region the turn may lie in, the two independent constraint kinds a solver satisfies; either part absent falls back to the vocabulary's default for that part alone.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two optional fields, each a closed union.

# src/motion/IAutoMovieMotionGoal.ts#IAutoMovieMotionGoal.Position

## @evidence contracts/development/design.md#principled-representation

A closed union of the two point regions a solver can test in closed form, a ball and an axis-aligned box in the target frame, tagged by `type`.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two variants; another region is an additive variant.

# src/motion/IAutoMovieMotionGoal.ts#IAutoMovieMotionGoal.Rotation

## @evidence contracts/development/design.md#principled-representation

A closed union of the two turn regions: an angle about any axis, and a cone that frees the turn about one axis (a gaze, a pointing tool), tagged by `type`.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two variants; another region is an additive variant.

# src/motion/IAutoMovieMotionGoal.ts#IAutoMovieMotionGoal.IBall

## @evidence contracts/development/design.md#principled-representation

A ball about the goal point is fixed by its radius alone, in metres.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag and one number.

# src/motion/IAutoMovieMotionGoal.ts#IAutoMovieMotionGoal.IBox

## @evidence contracts/development/design.md#principled-representation

An axis-aligned box in the target frame is fixed by its least and greatest corners, so a slot longer than it is wide (a shelf, a rail) is one region.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag and two corners.

# src/motion/IAutoMovieMotionGoal.ts#IAutoMovieMotionGoal.IAngle

## @evidence contracts/development/design.md#principled-representation

A turn within an angle of the goal's, about any axis, is fixed by the largest angle in degrees.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag and one number.

# src/motion/IAutoMovieMotionGoal.ts#IAutoMovieMotionGoal.ICone

## @evidence contracts/development/design.md#principled-representation

The effector's axis in its own frame, the cone's axis in the target frame and the half angle fix the region; the turn about the axis stays free, which is what an aimed tool or a gaze needs.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag, two unit vectors and one angle.

# src/motion/IAutoMovieMotionGoal.ts#IAutoMovieMotionGoal.Margin

## @evidence contracts/development/design.md#principled-representation

A closed union of the two ways a reach is bounded before the body is recruited: a share of the limb's length, or a least bend of its middle joint, tagged by `type`.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two variants.

# src/motion/IAutoMovieMotionGoal.ts#IAutoMovieMotionGoal.IShare

## @evidence contracts/development/design.md#principled-representation

A share in (0, 1] of the limb's full length, so the bound scales with the body.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag and one number.

# src/motion/IAutoMovieMotionGoal.ts#IAutoMovieMotionGoal.IBend

## @evidence contracts/development/design.md#principled-representation

A least flexion of the elbow or knee in degrees, the form Morrey et al. 1981 report for tasks of daily living.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag and one number.
