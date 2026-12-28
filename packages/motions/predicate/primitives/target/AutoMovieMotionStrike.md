# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.strike

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the striking frame, the target, the attitude, the speed, the windup, the meeting, the bearing of the body and the three times as author inputs (`AutoMovieMotionStrike.ts:89-95`, `364-400`). The way, the timing of the joints and the reaction to the meeting are left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The turning place is declared as a shift of the target held at the contact moment (`AutoMovieMotionStrike.ts:386`) and the speed as a measured rate (`AutoMovieMotionStrike.ts:392-396`). `wound` declares the start offset as a `sum` node (`src/internal/statement/wound.ts:36`), and `act` puts the moments and statements into one labelled group without rewriting names (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). Nothing is solved, negated or retimed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionStrike.test.ts` and `AutoMovieMotionStrike.bodies.test.ts` cover both windups, the speed and its finding, the law, cancellation, `hold`, `approach`, and several bodies, and `AutoMovieMotionStrike.manner.test.ts` passes `strike` under a manner (`9dffc642a8a`). Broken: six cases of `AutoMovieMotionStrike.bodies.test.ts` fail in CI job 161541813975 on `2619dfed0b8`: a blow from a front foot 0 m and 0.4 m ahead, the kick of a horse, that of another body on four feet, two speeds of one touch and something in between.

- satisfied: false

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.swing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Adds the grips and the moment until which the thing is held to the same declarations as `strike`, so what holds the thing and when it lets go are author inputs (`AutoMovieMotionStrike.ts:118-130`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each grip becomes one declared join during the authored window (`AutoMovieMotionStrike.ts:123-126`), `wound` declares its offset as a `sum` node (`src/internal/statement/wound.ts:36`), and `act` puts the moments and statements into one labelled group without rewriting names (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). Nothing is computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionStrike.test.ts` observes `holds: null` and finite `holds`, `hold`, `approach`, `speed: null` and a stated `speed`, a second body/thing (excavator swinging a held mass), and the finding for a grip that cannot be kept. `AutoMovieMotionStrike.manner.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged. Every `swing` case states `bearings: []` and `balanced: []` and none states `speed.reflect`, so those inherited inputs of `swing` are not observed.

- satisfied: false

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.launch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the thrown frame, its grips until the release, the windup, the release and either the speed or the place with which it leaves (`AutoMovieMotionStrike.ts:202-224`). The flight and the throwing movement are left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

A speed leaving is a goal on the velocity and a place leaving a goal at the arrival (`AutoMovieMotionStrike.ts:219`); `wound` declares its offset as a `sum` node (`src/internal/statement/wound.ts:36`), and `act` puts the moments and statements into one labelled group without rewriting names (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The builder computes no flight or speed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionStrike.test.ts` observes throwing to a place with `hold`, `leaves` with a speed and its tolerances, a `windup` of place, `release`, empty `grips`, and the finding for a throw that cannot be made. `AutoMovieMotionStrike.manner.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged. Every `launch` case states `bearings: []` and `balanced: []`, so neither input of the stance is observed for a throw.

- satisfied: false

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.send

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the thing and how it leaves what has met it, and leaves the needed speed of the striker to the compiler (`AutoMovieMotionStrike.ts:244-254`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

One goal on the velocity or on the place; nothing is computed. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionStrike.test.ts` observes `leaves` of speed (including `turnTolerance`), `leaves` of place with `hold` and `arrives`, and the finding for a speed that cannot be given. `AutoMovieMotionStrike.manner.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged.

- satisfied: true

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.outcomes

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Declares the cases, the deadline `latest` via the general `{ type: "after", moment: outward(latest) }` predicate inside the `met` event, the `outcome` choice, and the outward renaming of branch statements (`AutoMovieMotionStrike.ts:314-350`). Emits no dummy `condition` statement and produces no unasked report findings.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares an event (`any` over touching predicates and `{ type: "after", moment: latest }`), a choice, and labelled group scope (`AutoMovieMotionStrike.ts:314-350`). Computes nothing from a body or a way and rewrites no caller names.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionStrike.test.ts` covers one touched case, one missed case, several cases, tie-breaking order when cases touch at once, `after` later than start, and verifies that the report contains only the promised `begin`, `met`, `end` moments outside the taken branch with zero unasked conditions or unmet answers. `AutoMovieMotionStrike.manner.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged.

- satisfied: true
