# src/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.text

## @evidence contracts/development/common.md#meaningful-documentation

The stationary screen keeps two-thumb typing. The held screen uses the free thumb and states wrist position in the registered screen frame. The same tap, release, lift and recovery cues keep their authored seconds.

## @evidence contracts/development/implementation.md#principled-implementation

The entered holding hand determines the phone's rigid offset, as in Drake's FixedOffsetFrame. The typing wrist rides that hand over the whole contact interval. The digit solver fits the thumb at its keys and keeps those fitted angles until each release. Actual screen width and depth constrain the keys, and the moving path retains the existing hand custody.

## @evidence contracts/development/implementation.md#efficient-algorithms

Custody fits the optional presentation once. The typing wrist and digits are fitted at keys, and the same relative frames are composed at playback. The sampler reads prepared limb and joint curves.

# src/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.IText

## @evidence contracts/development/common.md#meaningful-documentation

The tap sequence uses seconds, preserves each named event and defines how the hand returns. The held form names the prop already in custody.

## @evidence contracts/development/design.md#principled-representation

Each tap has one thumb and its own key, lift and dwell. The held screen binding fixes the typing wrist in the material frame. The preparation verifies that each press uses the free thumb and addresses the finite surface.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The established tap contract serves both compositions. The added shape contains the screen and wrist reference needed by the command.

# src/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.IHeldText

## @evidence contracts/development/common.md#meaningful-documentation

The screen is a registered surface of the entered phone. The wrist frame is relative to that surface, and an optional move names the prop pose at the last tap.

## @evidence contracts/development/design.md#principled-representation

Preparation reads the entered prop ownership and measures both hands in the same rigid frame. It checks the key and hover geometry before binding the digit curves.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The contract reuses frame targets and rigid transforms, with the existing custody command applying the optional phone movement.
