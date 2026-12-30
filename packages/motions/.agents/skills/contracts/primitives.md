# Motion primitives

## No hidden calculation

Start with the [declaration checks](../verification/declarations.md).

Name the reusable outcome or input the primitive declares. Trace each authored choice to the public staging data that expresses it. Identify the body, sites, targets, permitted motion and timing dependencies the compiler must resolve.

Leave measurements, pose solving, contact resolution and simulation to the engine. Refer to a moving target by name. Reject a helper that samples its position or corrects a pose from those samples.

Vary each input and option across the bodies and props the primitive accepts. Check the resulting declaration and its observable effect against independent expectations. For a partial declaration, verify its effect through the action that uses it.

When the primitive can express an infeasible request, deliberately make one. For a partial declaration, make it through the action that uses it. Verify that the finding names the request and that the reported gap agrees with the best motion returned. Require proof before accepting an `impossible` verdict.
