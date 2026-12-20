# Query boundaries

Write down the smallest result that answers the caller's question. A handoff can require the release time, the position of the ball or a verdict on both hands. Give each result the inputs it reads. Keep constraints that must hold together in one solve.

## Follow the request

| Caller asks for | Follow the request to | Check |
| --- | --- | --- |
| A dimension | The resolved measurement and its source | A supplied value and an equal draw can have different limits |
| A placed handle | The local site, its carrier and the joints that drive it | A moved carrier changes the world frame without changing the handle's form |
| A transfer | The outgoing hold, release, flight and incoming contact | At release the two sides can have the same position and different owners or velocities |
| A shot | The edit's source interval, aim, optics and possible occluders | A performer outside the cast selection can still block the view |

Let declarations name the requested relationship. Let the service with all its inputs compute it once. Pass its result to every dependent service. Keep drawing, file publication and UI state out of the calculation. A headless request must return the same applicable findings as the corresponding inspected result.

## Preserve meaning

Distinguish an authored choice from a measured fact and a derived quantity. Keep the units, coordinate frame, side of an instant and source occurrence available when interpreting a result. Two occurrences can share a calculation while retaining distinct events, random draws and diagnostics.

Report independent failures together where their inputs are available. Identify the failed operand, the observed value, the applicable limit and the action that can correct it. Avoid reporting a dependent failure as a second independent cause.

Distinguish missing input, unsupported operation, proven infeasibility and an inconclusive search. A failed solve can select a declared recovery branch. Preserve that outcome when pruning unused branches. A successful preparation alone does not establish that a requested mesh, binding or motion can be published.

## Bind a reader

Bind the prepared result to the inputs it used. A reader retained across an edit must keep its original meaning. A new request observes the accepted edit. A rejected edit must leave the previous result readable.

Resolve failures that depend only on preparation inputs before handing out the reader. Keep evaluation independent of the last sample requested. A sequential cursor may accelerate a seek only if a cold seek returns the same result.
