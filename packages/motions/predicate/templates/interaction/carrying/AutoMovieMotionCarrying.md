# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.slideOnSurface

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The thing goes along its surface by `AutoMovieMotionContact.slide`, and every hand on it holds by `AutoMovieMotionContact.hold` until the slide is over.

The way over the surface, its time and the directions that stay closed are authored. `AutoMovieMotionFrame.facing` turns the site of the thing to the surface. The hands get no way of their own and follow through their holds.

No friction and no push is worked out. `end` is the end of the slide.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.turn

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Turning on the spot with a load is `AutoMovieMotionPassage.turn` beside one `AutoMovieMotionContact.hold` for each grip.

The steps, their number and the angle belong to the input of the turn and pass through whole. The begin of the act replaces a start in that input, and the cut belongs to the act.

The grips last until the turn ends. The act states nothing about where the load swings.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.carry

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Walking with a load is `AutoMovieMotionPassage.steps`, an `AutoMovieMotionContact.hold` for each grip, and `AutoMovieMotionReach.bring` once for how the load is kept and once for where it arrives.

The footfalls and their supports are authored in `steps`. The arrival of the load names the end of the walk, so it is there with the last step and needs no estimate of the way.

`keeps` and `arrival` may be `null`. The load is then led by the grips alone, and no place is put in for it.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.carryHang

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`carryHang` delegates standing to public `AutoMovieMotionContact.bear` or walking to `AutoMovieMotionPassage.steps` by the authored variant, and composes each load's holds, kept places and limb wishes from public `AutoMovieMotionContact.hold`, `AutoMovieMotionReach.bring` and `AutoMovieMotionPosture.show`; all statements last until the standing or walking ends, and absent parts emit nothing. The function performs no pendulum, weight, mass or speed computation and reads no weight of the load; the emitted declarations only pass authored grips, targets and joints to the compiler through `readStaging` and Kinematics through `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

