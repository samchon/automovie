---
name: stages
description: Expresses operations as data, prepared readers and cheaper reads.
---

# Stages

## Operations as data

Express work a consumer will plan under the root `optimization` skill as a discriminated union of operations instead of a callback.

Refer to an earlier result by its declared slot, and let each caller name the outputs it requests. State which effects, such as events, still run when their result is not requested.

When a contract must admit an external computation, give it its own variant that names the live input and states when it runs, such as an observation that executes once when reached. Keep it distinct from a read bound once at preparation.

## Prepared readers

Give each sample its own result type, including a refusal where a sample can fail.

Declare on the reader:

- the interval it covers and what it returns outside it, such as the nearest endpoint;
- its response to a non-finite parameter;
- which inputs and published records must stay unchanged while it is in use;
- whether a later preparation that is refused leaves it valid.

## Cheaper reads

Add a member that saves a consumer work only when a consumer uses it, and state its equivalence to the plain read.

- A batch read takes the whole set of sites and shares their common work. Each element equals the corresponding single read.
- A certificate covers an interval, such as proof that a prop stays at rest. `true` lets the consumer read once. `false` or an absent method means unproven, so the consumer samples as before.
