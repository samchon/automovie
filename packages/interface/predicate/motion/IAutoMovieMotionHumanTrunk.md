# src/motion/IAutoMovieMotionHumanTrunk.ts#IAutoMovieMotionHumanTrunk.Toward

## @evidence contracts/development/design.md#principled-representation

A closed union tagged `type` of the two ways a lean points: a fixed azimuth in the performer's floor frame, or a frame target read like every other target.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two variants, each with only the fields its direction needs.

# src/motion/IAutoMovieMotionHumanTrunk.ts#IAutoMovieMotionHumanTrunk.IHeading

## @evidence contracts/development/common.md#meaningful-documentation

The field states its unit, its frame (about +Y from the facing at the window's opening) and its sign, with the three cardinal values.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One field, the azimuth.

# src/motion/IAutoMovieMotionHumanTrunk.ts#IAutoMovieMotionHumanTrunk.ITarget

## @evidence contracts/development/common.md#meaningful-documentation

The comment states the direction it gives (horizontal, from the hips to the target's origin); each field states what reads it, `away`'s reversal and the tracking's default.

## @evidence contracts/development/design.md#principled-representation

The target is an `IAutoMovieMotionFrameTarget`, so a lean toward a person, a prop or a place is one variant, read once or live.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The target is required; `away` and `track` are optional with one stated meaning each.

# src/motion/IAutoMovieMotionHumanTrunk.ts#IAutoMovieMotionHumanTrunk.Share

## @evidence contracts/development/common.md#meaningful-documentation

Each member states which joints take the lean and in what shares, naming the defaults keys and the cited lumbopelvic rhythm (Esola et al. 1996).

## @evidence contracts/development/design.md#principled-representation

A closed literal union of the three distributions the trunk owner knows, so a law names a distribution and never writes joint weights.

# src/motion/IAutoMovieMotionHumanTrunk.ts#IAutoMovieMotionHumanTrunk.ILean

## @evidence contracts/development/common.md#meaningful-documentation

The comment states the two forms (a stated angle, the least lean for goals) and how they combine and keep the planted feet; each field states its unit, its pairing rule, its default, and for `within` what reach a hand or a head goal must meet and how a refusal reports the feasible offset.

## @evidence contracts/development/design.md#principled-representation

It extends the generic influence, so a lean is placed and ramped like every command. Goals are the shared `IAutoMovieMotionHumanEffectorGoal`, the same records a reach states, so the act's one lean is solved over every part's goals.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Only the phases are required; a stated lean needs `toward` and `angle` together, a goal lean needs `within`. The spine's shares and the reach margin are defaults the owner reads and reports, not fields.

# src/motion/IAutoMovieMotionHumanTrunk.ts#IAutoMovieMotionHumanTrunk.IWithin

## @evidence contracts/development/common.md#meaningful-documentation

The comment states who builds it (`act`, from every part's `leans`) and the field its order.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One field: the goals, each with its own window.

# src/motion/IAutoMovieMotionHumanTrunk.ts#IAutoMovieMotionHumanTrunk.Turn

## @evidence contracts/development/design.md#principled-representation

A closed union of a stated yaw and a target's yaw, sharing `ITarget` with the lean so one target form serves both.

# src/motion/IAutoMovieMotionHumanTrunk.ts#IAutoMovieMotionHumanTrunk.IYaw

## @evidence contracts/development/common.md#meaningful-documentation

The field states its unit, when it applies (at full weight) and its sign.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One field, the yaw.

# src/motion/IAutoMovieMotionHumanTrunk.ts#IAutoMovieMotionHumanTrunk.ITurn

## @evidence contracts/development/common.md#meaningful-documentation

The comment states how the yaw is shared (the defaults' twist shares, each joint within its range, the rest to the other) and what a target's yaw is; `righting` states the reflex it models and its default.

## @evidence contracts/development/design.md#principled-representation

The generic influence plus one `Turn`, so a turn is ramped like a lean and its amount is either stated or read from a target.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases and the turn are required; `righting` is optional with one meaning.

# src/motion/IAutoMovieMotionHumanTrunk.ts#IAutoMovieMotionHumanTrunk.ICrouch

## @evidence contracts/development/common.md#meaningful-documentation

The comment states where the legs are planted; each field states its unit, its sign or domain, and how a knee depth constrains `pitch`, `back` and `legs`.

## @evidence contracts/development/design.md#principled-representation

The depth is a closed `Depth` union: a drop in metres where a height matters, or a knee flexion that fits every body alike.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases, the depth and the pitch are required; the travel back and the planted legs are optional and refused with a knee depth, which fixes both.

# src/motion/IAutoMovieMotionHumanTrunk.ts#IAutoMovieMotionHumanTrunk.IHead

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what the command brings (a head point, the body's own surface region), how the goal is tracked by default and the window's four instants; each field states its role.

## @evidence contracts/development/design.md#principled-representation

The goal is the shared effector goal with a head effector, so a head contact reads its target, offset and tracking exactly as a hand's does, and its window uses the reach's instants.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Four required fields and `until`, optional with a stated default. The chain, the solver and the tolerance are the owner's.

# src/motion/IAutoMovieMotionHumanTrunk.ts#IAutoMovieMotionHumanTrunk.Depth

## @evidence contracts/development/design.md#principled-representation

A metres number or the tagged `IKnee`: two measures of one depth, discriminated by type.

# src/motion/IAutoMovieMotionHumanTrunk.ts#IAutoMovieMotionHumanTrunk.IKnee

## @evidence contracts/development/common.md#meaningful-documentation

The comment states how the leg's angles follow from the knee flexion, naming the `crouch.ankle` default and its source and the heel-off of a range-limited ankle; `heels` names the `crouch.heel` default.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The knee flexion is required; the heels are optional with one default.

# src/motion/IAutoMovieMotionHumanTrunk.ts#IAutoMovieMotionHumanTrunk.IBow

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what pitches and what stays (the legs, the head on the trunk's line); each field states its unit and domain.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases and the angle are required; the travel back is optional.

# src/motion/IAutoMovieMotionHumanTrunk.ts#IAutoMovieMotionHumanTrunk.ICounterbalance

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what moves (the hips along the facing) and by what rule (the least shift that balances the posture at `at`).

## @evidence contracts/development/design.md#minimal-and-owned-surface

One field beyond the window: the instant of fullest extension. The shift is solved, never stated.

# src/motion/IAutoMovieMotionHumanTrunk.ts#IAutoMovieMotionHumanTrunk.IInclineResult

## @evidence contracts/development/common.md#meaningful-documentation

The comment states the rhythm's split and the backward case; each field states its unit.

# src/motion/IAutoMovieMotionHumanTrunk.ts#IAutoMovieMotionHumanTrunk.IRegionResult

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its frame and unit: a world point in metres and a world unit normal.

# src/motion/IAutoMovieMotionHumanTrunk.ts#IAutoMovieMotionHumanTrunk.ISurfaceResult

## @evidence contracts/development/common.md#meaningful-documentation

The comment states which colliders a ray meets and why limbs are left out; each field states its frame and unit.
