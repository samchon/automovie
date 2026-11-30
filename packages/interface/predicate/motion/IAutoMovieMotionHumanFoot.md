# src/motion/IAutoMovieMotionHumanFoot.ts#IAutoMovieMotionHumanFoot.IPlant

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its meaning and frame: the act's phases and two instants, the foot, the surface frame with +Y its outward normal, the bearing point (the sole when absent), the contact freedom (fixed when absent) and whether the plant reads its surface once or follows it.

## @evidence contracts/development/design.md#principled-representation

A plant is a foot held on a surface frame over a window. The surface is a frame target, so the floor, a ladder rung, a pedal and a partner's thigh are named the same way, and a moving surface is followed by `track` rather than by a second contract.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The window, the foot and the surface are required; the bearing point, the freedom and the tracking are optional with stated defaults.

# src/motion/IAutoMovieMotionHumanFoot.ts#IAutoMovieMotionHumanFoot.IRock

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its meaning and unit: the act's phases, the foot, the socket held on the floor, the peak rock in degrees with its sign, and the four instants of the rise, the held peak and the return, with the defaults of the two optional ones.

## @evidence contracts/development/design.md#principled-representation

A rock is the heel or forefoot rocker of stance (Perry and Burnfield): a rigid foot turned in pitch about a floor point that stays fixed. The peak and the hold are instants, so a rise onto the toes arrives with a reach and holds through its hold without a share of the duration.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The window, the foot, the socket and the angle are required; the peak defaults to the window's middle and the hold to none.

# src/motion/IAutoMovieMotionHumanFoot.ts#IAutoMovieMotionHumanFoot.IPivot

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its meaning and unit: the act's phases, the foot, the socket it turns about, the turn about +Y in degrees with its mirrored sign, and the two instants.

## @evidence contracts/development/design.md#principled-representation

A pivot is a planted foot turned in yaw about a floor point that stays fixed, signed outward for either foot so a left and a right pivot mirror.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Five fields, all required: the turn has no default because only the law knows it.
