# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.on

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`on` is a declarative reference builder exported under `templates/` that wraps `src/internal/statement/onPart.ts` (`IAutoMovieFrameBody`) so primitives (`AutoMovieMotionReach`, `AutoMovieMotionContact`, `AutoMovieMotionPassage`, `AutoMovieMotionPosture`) and templates compose body/site targets without naming raw rig paths.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`on` passes `body` and optional `site` directly to `onPart` with no arithmetic, solver, draw or body-specific numbers.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`src/templates/AutoMovieMotionFrame.test.ts` checks declaration shapes for plain ids, omitted sites, named sites and `names` maps, but does not yet play a composed action through the public SDK or verify manner seed/table variation and outside-`of` isolation.

- satisfied: false

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.beside

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`beside` is a declarative reference builder exported under `templates/` that wraps `src/internal/statement/shifted.ts` (`IAutoMovieFrameOffset`) so primitives and templates compose offset frames over any `IAutoMovieFrameReference`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`beside` passes `frame`, `shift` and optional `rotation` directly to `shifted` with no arithmetic, solver, draw or body-specific numbers.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`src/templates/AutoMovieMotionFrame.test.ts` checks declaration shapes with translational shifts and rotations, but does not yet play a composed action through the public SDK or verify manner seed/table variation and outside-`of` isolation.

- satisfied: false

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.turned

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`turned` is a declarative rotation builder exported under `templates/` that wraps `src/internal/statement/turnedBy.ts` (`IAutoMovieStagingRotation`) for composing oriented frames with `beside`, primitives and templates.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`turned` passes `axis` and `degrees` directly to `turnedBy` with no arithmetic, solver, draw or body-specific numbers.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`src/templates/AutoMovieMotionFrame.test.ts` checks declaration shapes via `beside`, but does not yet play a composed action through the public SDK or verify manner seed/table variation and outside-`of` isolation.

- satisfied: false

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.facing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`facing` is a declarative reference builder exported under `templates/` that wraps `src/internal/statement/facing.ts` (`IAutoMovieFrameOffset`, half-turn about `+Z`) so primitives and templates compose opposing surface contacts.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`facing` passes `site` directly to `facing` (fixed half-turn quaternion about `+Z`) with no arithmetic, solver, draw or body-specific numbers.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`src/templates/AutoMovieMotionFrame.test.ts` checks the opposing quaternion shape, but does not yet play a composed action through the public SDK or verify manner seed/table variation and outside-`of` isolation.

- satisfied: false

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.held

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`held` is a declarative reference builder exported under `templates/` that wraps `src/internal/statement/held.ts` (`IAutoMovieFrameHeld`) so primitives and templates freeze a frame at a declared moment when composing actions.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`held` passes `frame` and `moment` directly to `held` with no arithmetic, solver, draw or body-specific numbers.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`src/templates/AutoMovieMotionFrame.test.ts` checks the held frame reference shape, but does not yet play a composed action through the public SDK or verify manner seed/table variation and outside-`of` isolation.

- satisfied: false

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.moment

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`moment` is a declarative instant builder exported under `templates/` that wraps `src/internal/statement/at.ts` (`IAutoMovieInstantNamed`) so primitives and templates compose shared-clock timing across actions.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`moment` passes `id` and optional `offset` directly to `at` with no arithmetic, solver, draw or body-specific numbers.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`src/templates/AutoMovieMotionFrame.test.ts` checks the instant reference shape with and without an offset, but does not yet play a composed action through the public SDK or verify manner seed/table variation (e.g. drawn/tabled offset) and outside-`of` isolation.

- satisfied: false

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.kept

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`kept` is a declarative direction-hold builder exported under `templates/` that wraps `src/internal/statement/keptFrom.ts` (`Required<IAutoMovieDirections>`) so primitives (`AutoMovieMotionContact`, `AutoMovieMotionPassage`) and templates compose holds frozen at a moment.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`kept` passes `moment` directly to `keptFrom` with no arithmetic, solver, draw or body-specific numbers.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`src/templates/AutoMovieMotionFrame.test.ts` checks the six direction keys bind `{ type: "kept", at }`, but does not yet play a composed action through the public SDK or verify manner seed/table variation and outside-`of` isolation.

- satisfied: false
