# Stages

## Operations as data

Express work a consumer will plan as data it can inspect. A discriminated union of operations lets a compiler validate, order, share and skip work before running any of it. A callback hides its dependencies, so a planner can only run it in order.

When a contract must admit an external computation, give it its own variant that names the live input and states when it runs, such as an observation that executes once when reached. Keep it distinct from a read bound once at preparation.

## Prepared readers

Split an operation by when its inputs become available. The preparation stage takes everything fixed for the result's lifetime and returns a reader whose parameters are only the inputs that still change, such as a time or a live target.

A reader's type promises that its result depends only on its parameters and the prepared state. Give each sample its own result type, including a refusal where a sample can fail.
