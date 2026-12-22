# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.disarm

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `meetingLink` with a grip on the wrist and one on the forearm, and, where the weapon is taken, a hand that closes on its handle and one `custodyTransfer`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cast, the weapon, its handle, the hands, both sites, the outcome and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `grappling-hostage-disarm` asks for the knife in the defender's hand alone at the end, and `-disarm-unstaged-knife` for a refusal. The test beside the file asks for no transfer in a denial.

# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.yieldWeapon

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `custodyCarry` that ends at the shared transfer or, in a denial, at the end.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters are those of `disarm`.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `grappling-hostage-disarm` asks for the grip before the release and for an empty hand at the end, and `-yield-without-disarm` for a refusal without the partner's action.

# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.hold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.travel` along the route, a `meetingLink` that leads with the holds, and an optional reach that keeps a point of the weapon on its mark.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The route, the holds, the weapon and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `grappling-hostage-hold` asks for both roles held and loosed at the same seconds, and `-hold-without-hostage` for a refusal. The way walked and a weapon are not asked.

# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.held

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `meetingLink` that follows the holder's action.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters are those of `hold`.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `grappling-hostage-hold` asks for the holder's seconds in this role, and `-held-without-hold` for a refusal without the action to follow. The hostage's steps are not asked.
