# Stages

## Operations as data

Express work a consumer will plan as data it can inspect. A discriminated union of operations lets a compiler validate, order, share and skip work before running any of it. A callback hides its dependencies, so a planner can only run it in order.

Refer to an earlier result by its declared slot, and let each caller name the outputs it requests. A planner can then skip the rest. State which effects, such as events, still run when their result is not requested.

When a contract must admit an external computation, give it its own variant that names the live input and states when it runs, such as an observation that executes once when reached. Keep it distinct from a read bound once at preparation.

## Prepared readers

Split an operation by when its inputs become available. The preparation stage takes everything fixed for the result's lifetime and returns a reader whose parameters are only the inputs that still change, such as a time or a live target.

A reader's type promises that its result depends only on its parameters and the prepared state. Give each sample its own result type, including a refusal where a sample can fail.

Declare on the reader:

- the interval it covers and what it returns outside it, such as the nearest endpoint;
- its response to a non-finite parameter;
- which inputs and published records must stay unchanged while it is in use;
- whether a later preparation that is refused leaves it valid.

## Cheaper reads

Add a member that saves a consumer work only when a consumer uses it, and state its equivalence to the plain read.

- A batch read takes the whole set of sites and shares their common work. Each element equals the corresponding single read.
- A certificate covers an interval, such as proof that a prop stays at rest. `true` lets the consumer read once. `false` or an absent method means unproven, so the consumer samples as before.
