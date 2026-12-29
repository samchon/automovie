# src/templates/lift/AutoMovieEnvironmentLift.ts#AutoMovieEnvironmentLift.lift

## @evidence .agents/skills/contracts/clauses.md#api-composition

`lift` calls `src/internal/templates/declareLift.ts`, which uses only the public `AutoMovieEnvironmentLayout.lift`. It wraps a raw part or part-model car as `{ part }` and tags a height stop with `type: "height"`, keeping numbers and anchors. `src/templates/lift/AutoMovieEnvironmentLift.test.ts#rejects an undeclared entrance even when a site has its name` checks that a wrong entrance is reported at its stop while the other landing stands, and the catalog case varies `runs` and `call`.

Defect: everything it declares comes from `Layout.lift`, so an empty `entrances` record here also reaches the compiler as stops with a fabricated `entrance: ""`, and the car and plate inherit the local `Math.min` merge and silent demand drop of `Feature.demand`. Owner: Environments. Repair: apply those two repairs, then run the empty-entrance case and a stop removal through this function.

- satisfied: false
