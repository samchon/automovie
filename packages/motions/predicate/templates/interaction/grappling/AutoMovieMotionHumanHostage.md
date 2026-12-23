# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.disarm

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `meetingLink` with a grip on the wrist and one on the forearm, and, where the weapon is taken, a hand that closes on its handle and one `custodyTransfer`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The cast, the weapon, its handle, the hands, both sites, the outcome and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`grappling-hostage-disarm` asks for the defender's grip on the wrist and then for the knife in the defender's hand alone at the end, `-disarm-denied` for the left hand on the wrist and the knife where it was, and `-disarm-unstaged-knife` for a refusal. The test beside the file asks for no transfer in a denial.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.yieldWeapon

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `custodyCarry` that ends at the shared transfer or, in a denial, at the end.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters are those of `disarm`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`grappling-hostage-disarm` asks for the grip before the release and for an empty hand at the end, `-disarm-denied` for a hand that still holds the knife, and `-yield-without-disarm` for a refusal without the partner's action.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.hold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.travel` along the route, a `meetingLink` that leads with the holds, and an optional reach that keeps a point of the weapon on its mark.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The route, the holds, the weapon and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`grappling-hostage-hold` asks for the palm on the hostage's shoulder on the whole way, for the stated way and for both roles held and loosed at the same seconds, `-hold-blade` for the point of the blade at its stated distance all the while, and `-hold-without-hostage` for a refusal.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.held

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `meetingLink` that follows the holder's action.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters are those of `hold`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`grappling-hostage-hold` asks for the holder's seconds and for a way as long as the holder's, and `-held-without-hold` for a refusal without the action to follow.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false
