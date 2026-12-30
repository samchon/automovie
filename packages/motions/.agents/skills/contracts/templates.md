# Motion templates

## No hidden calculation

Start with the [declaration checks](../verification/declarations.md).

Identify the public declarations the template combines. Trace its primitives and nested templates on one clock. Show how each phase references the event that starts or ends it.

Pass authored dependencies through as references. Reject a helper that searches for the next departure to determine when support ends, infers a landing from a sampled pose, solves contact or retimes a step.

Check the complete action and each option against independent expectations. Trace a partial result, such as a held direction, rotation or step parameter, into a consuming action and verify its effect there. Test an isolated primitive in its own suite.

Check phase order and continuing contacts. At each join, compare pose, rates and events on both sides while the body is moving. Check [permitted cuts during playback](../verification/playback.md).
