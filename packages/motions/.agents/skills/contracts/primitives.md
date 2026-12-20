# Motion primitives

## Motion compiler boundary

A primitive states a distinct reusable outcome under the [ownership rules](../action-design/principle.md#owners). Its parameters express the choices an author needs. Follow [Write a primitive](../action-design/primitives.md) for the declaration.

## No hidden calculation

The entire call path satisfies the [arithmetic and ownership test](../action-design/principle.md#recognize-a-hidden-calculation). The primitive returns data without calling an execution service.

## Feature promise test

Test each function through the public SDK. Check its observable outcome, each meaningful input and option, other applicable bodies and props, and refusal of impossible requests with the reason. Check joint limits, clearance, continuity and determinism where applicable. Derive expectations independently from the intended behavior and its evidence.
