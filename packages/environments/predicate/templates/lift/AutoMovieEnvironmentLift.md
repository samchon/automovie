# src/templates/lift/AutoMovieEnvironmentLift.ts#AutoMovieEnvironmentLift.lift

## @evidence .agents/skills/contracts/clauses.md#api-composition

`lift` calls `src/internal/templates/declareLift.ts`, which passes every option to public `Layout.lift`. It changes one thing. A stop written with a `height` receives the tag `type: "height"` that the wider contract uses to tell a height from an anchor. A number or an anchor passes as written, and the stops keep their names and order.

The car, entrances, clearances, landing depth, build, call plate and `unlocking` are therefore the author's and go unread through this function. `IProps.unlocking` is required and has no fallback here or in `Layout.lift`, so no standard or region supplies the width of the unlocking zone.

The shaft, landings and cab become separate rows of one carrier through `Layout.lift` and `Track.carrier`. A stop that is removed takes its own landing, doors and coupling with it, because each of these is made from that stop. The remaining stops keep their names.

A missing car, door or plate model stays on its row, and the compiler reports that use. An unknown entrance is reported by `readCarrier.ts` at the stop with the available names, and the other stops are read separately.

`src/templates/lift/AutoMovieEnvironmentLift.test.ts` checks an unknown entrance and equal demands for a raw and a wrapped car. `src/internal/test/carrierProfiles.test.ts` varies numeric and custom `unlocking`. `Lift.lift shares one supplied model across the car and both call plates` in `src/internal/test/declarationFaults.test.ts` checks a repeated model. `Lift.lift reports a missing landing door and keeps the other stops` in `src/internal/test/missingSources.test.ts` checks an absent one.

Focused runs passed for the car and plate demands, door profiles, repeated call plates, missing landing door and stop edits. Full suites, independent review and CI remain open.

- satisfied: true
