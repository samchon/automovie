# src/primitives/AutoMovieEnvironmentTrack.ts#AutoMovieEnvironmentTrack.section

## @evidence .agents/skills/contracts/clauses.md#api-composition

`section` calls only `src/internal/primitives/declareRideSection.ts`, with `segments` and `finish` defaulting to `RIDE_RAIL`. The catalog case varies `finish` and `segments`.

Defect: the helper computes the section vertices in the package. It halves `width`, offsets two rectangles by minus and plus half the `gauge`, and returns eight points; a gauge of 1.25 with a width of 0.125 puts a rail edge at x = 0.5625. The clause names section vertices as a result that must not be derived locally. The compiler receives no `gauge`, so a gauge no wider than one rail yields overlapping outlines that it cannot diagnose by cause. Cause: `IAutoMovieEnvironmentCarrierSection` can state numeric outlines only. Owner: the interface and compiler owners together with Environments. Repair: add a declared rail pair carrying gauge, width and height, let the compiler derive the outlines and report the gauge, and map to it here.

- satisfied: false

# src/primitives/AutoMovieEnvironmentTrack.ts#AutoMovieEnvironmentTrack.carrier

## @evidence .agents/skills/contracts/clauses.md#api-composition

`carrier` calls only `src/internal/primitives/declareCarrier.ts`, which adds `type: "carrier"` and wraps a raw part or part-model reference of each car as `{ part }`, while keeping a use, a model declaration, a supplied model or another reference. It lays no rail and locates no car itself. `src/primitives/AutoMovieEnvironmentTrack.test.ts` runs a different vehicle on one way by its running site, and the catalog case varies the way slope, `casing`, `stops`, `sections` and `couplings`.

Missing proof: the car's `entrances`, `open`, joints and values are not varied, and the two branches of the model wrapping that keep a model declaration or a non-part reference have no case. Owner: Environments tests. Repair: run those source forms and car fields through this function and read the compiled cars. A related note for the same owner: `src/internal/templates/declareLift.ts` repeats this wrapping expression.

- satisfied: false

# src/primitives/AutoMovieEnvironmentTrack.ts#AutoMovieEnvironmentTrack.trackedRideSpace

## @evidence .agents/skills/contracts/clauses.md#api-composition

`trackedRideSpace` calls `src/internal/primitives/declareTrackedRideSpace.ts`, which uses only the public `AutoMovieEnvironmentFixture.placementSet` and `AutoMovieEnvironmentSpace.compose`. Each car becomes one placement along its named way with an optional running site, the platforms stay as given, and `ways` is assigned as stated. `src/primitives/AutoMovieEnvironmentTrack.test.ts#follows the named running site without a second frame at the platform` checks the running site through it. The catalog case varies nothing because every input is required.

Missing proof: no case adds, removes or reorders cars, changes `ways` or `platforms` in a controlled pair, or names a way that does not exist. Owner: Environments tests. Repair: add those edits and one missing-way fault through this function and check that the other cars stand.

- satisfied: false
