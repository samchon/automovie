# Motion templates

## Primitive composition

The template combines primitives into one action under [Write a template](../action-design/templates.md) and [Combine movements](../action-design/composition.md).

## No hidden calculation

Its entire call path passes the [hidden calculation test](../action-design/principle.md#recognize-a-hidden-calculation).

## Feature promise test

Test each function through the public SDK. Check the step order, continuity at joins, the whole action and the observable effect of each option. Derive expectations independently from the intended behavior and its evidence. Leave isolated primitive behavior to the primitive's tests.
