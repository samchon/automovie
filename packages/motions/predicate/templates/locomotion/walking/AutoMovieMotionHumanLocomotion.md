# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.aidWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` with the plants of both feet and of the aid's tip, and a `Grip.on` for each hand that holds the aid.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The aid, its hand, each station with its place, turn, seconds, pause and load, the reach and the clearances are parameters. The template orders the plants on one clock and carries the entered places from station to station; the compiler solves the body over them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `locomotion-aid-walk` asks for `aidReady` before the first plant, for the right hand on the cane's grip from then to the end, for the tip of the cane on its place at each of five plants, for hips that go on by five stations and for a standing end. `locomotion-aid-walk-frame` asks the same of a walking frame in both hands: at each of three stations it is lifted, stands on its place before either foot moves and stays there under both steps. The tests beside the file ask for the order of tip and feet with a walker and with a cane, and for the stated load of a braced station.

Unproven: they are written, not run, and no promise reads how much weight an aid bears in the film. Repair: let a promise read the load of a contact, and run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.crutchAndWalkerNuances

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two crutches and the feet that walk are the contacts of one `Base.support`, under a `Grip.on` for each hand; in a swing a `Reach.leg` holds the spared foot off the floor. The rollator is a `Base.travel` under one `Custody.push` with both handles and a `Mechanism.drive` for each brake lever.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The aids, the spared leg, the stations or the route and the seconds are parameters. The lifts, the lean, the height of the spared foot, the weight on the aids and the squeeze of the brakes are authored choices in the exported presets `CRUTCHES` and `ROLLATOR`, which an author can replace. The spared foot is stated as a place under its own hip in shares of the leg, and the compiler folds the leg for it. Every contact stands to its station as it stood to the walker at the entry, and the walk with the rollator lasts as long as the compiler's travel does. Between them the two crutches bear the whole weight in a swing, half on each.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `locomotion-crutches-swingTo` and `locomotion-crutches-swingThrough` ask for the order of tips and foot, for tips that stay where they stand under the swing and for a spared foot 0.45 breadths of the hand clear of the floor from the first plant to the end. `locomotion-crutches-fourPoint` asks for the order of the four. `locomotion-rollator` asks for both hands on the handles and for wheels that stay at the height of the floor and stop under the brakes, and `locomotion-rollator-seat` for a walker who sits on it afterwards.

Broken: the compiler refuses keys with a posture, a second crutch and a foot that never lands in one support, so the two swings do not play, and the other cases are written, not run. Repair: play such a support, as the `@todo` at `crutchWalk` says, then run them all when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.travel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Step.locomote` along the stated path.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The mode, the path, the facing, the gait and the seconds are parameters. An absent wait or hold lasts no time.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The `locomotion-travel-*` cases ask for `move` before `arrive`, for the root over the last point at `arrive` and for a standing end. In a walk a foot is always on the floor; in the run both leave it between landings and the hips go faster than any walk. The walk also asks for its wait and its hold, `-backpedal` for a body that goes back and faces ahead, and `-facing` for one that goes sideways. `-short-steps` and `-long-steps` ask for steps on both sides of an adult's own over the same way in the same time, `-still-arms` and `-wide-arms` for hands that stay with the chest and hands that swing far apart, `-elbows-out` for the stated angle of both arms from the body. `-speed` asks for the stated speed inside a longer window, and `-elderly` for an older walker whose sixth step lands before the sixth of a younger one of the same build.

Broken: the compiler refuses a stated speed and every profile, so the last two do not play, and the other cases are written, not run. Repair: play a speed within a window and a profile, as the `@todo` at `ITravel` says, then run them all when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.navigate

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Step.locomote` walk within the named floor.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The floor, the place, the gait and the seconds are parameters. The compiler finds the route round holes and obstacles.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `locomotion-navigate` puts a solid across the straight line and `locomotion-navigate-hole` a hole of the same size. Both ask for hips and soles that stay off its whole outline, for the root over the place at `arrive` and for a standing end. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.turnInPlace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Step.locomote` that turns by steps.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The heading or the point to face and the seconds are parameters. The compiler chooses the steps.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `locomotion-turn-in-place` and `locomotion-turn-in-place-to-point` ask for shoulders that lie across the new heading at `arrive`, once a stated yaw and once toward a point behind, for the root still over its place and for a standing end. The first also asks for a foot on the floor all the while. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.sideShuffle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Step.shuffle` whose second foot leaves after the first has landed.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The travel, the seconds of both feet and the hold are parameters. The compiler picks the nearer foot. An absent hold lasts no time.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `locomotion-side-shuffle` asks for `follow` before `step1`, for the root over the place and the hips moved by the stated distance at `step1` and for a standing end. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.crouchWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.travel` with a lowered pelvis that does not bob.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place, the points on the way, the pace, the pelvis lowering and the seconds are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `locomotion-crouch-walk` asks for hips that are lower by the stated share of the legs at three places on the way, for the root over the place at `arrive` and for a standing end. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.routeWithStop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.travel` that passes the stop at `resume`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The stop, the place, the points on the way, the pace and the seconds of both legs are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `locomotion-route-with-stop` asks for the root over the stop at `resume`, over the place at `arrive` and for a standing end. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false
