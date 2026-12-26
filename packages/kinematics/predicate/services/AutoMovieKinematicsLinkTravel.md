# src/services/AutoMovieKinematicsLinkTravel.ts#AutoMovieKinematicsLinkTravel.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the curves and holders of a motion and the link tree of each rig. The call path has 258 declarations in 142 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The covered-way total variation and cubic root bounds cite de Boor (2001), Ch. IV via `@reference` in `packages/kinematics/src/internal/staged-motion/wayOver.ts` (`2c5dbc15ba`) and `packages/geometry/src/internal/cubic-piece/cubicTravel.ts` (`a89d772a9c`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. It keeps nothing between calls, its results and findings follow the order of its inputs, and what it cannot use is told as a finding or refusal, as its own tests named in the promise section show.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`bendLinks` and `varyLinks` use the same per-link bounds as the selected ancestor path in `placeUnits`. The branch test in `placeUnits.test.ts` checks that asking for a second solid does not repeat a shared shoulder or visit another moving rig. The placement test in `AutoMovieKinematicsLinkTravel.test.ts` compares the carried bodies of unlike rigs against both full travel and playback, including the first and last instants and a repeated read. The other cases vary repeating curves, a 600 m drive with a 10 mm gap, missing movements and query order. Run the broader engine suite on the changed implementation before claiming all these controls.

- satisfied: false

# src/services/AutoMovieKinematicsLinkTravel.ts#AutoMovieKinematicsLinkTravel.IPlaces.place

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The prepared body order, carrier links, detached links and curves come from the supplied movement. The second and side select values for that same tree sweep on any rig.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`preparePlacing` uses the same hierarchy traversal as full travel. `placeBody` evaluates each stated cubic in its own frame, then composes the root with the frame of its carrier and runs `AutoMovieKinematicsTreeSweep.sweep`. The destination starts at seven components times the first link number, with three position and four rotation components per link.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

`prepareTravel` resolves the ordered holder chain and records its findings before choosing the requested output. The placement request omits the variation, speed and acceleration tracks. The reader reuses its own scratch buffer per active call and writes the caller's frame array. Missing bodies have a negative first link and no frames. `prepareReader` keeps their findings with the corresponding span.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The placement test in `AutoMovieKinematicsLinkTravel.test.ts` checks the carried hierarchy against the player. The independent movement, missing travel, law changes and reused placement controls in `AutoMovieKinematicsClearanceMeasuring.test.ts` check the reader path. Confirm the detached-link controls on the new version in engine CI.

- satisfied: false
