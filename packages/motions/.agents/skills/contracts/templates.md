# Motion templates

## Primitive composition

A template combines primitives into a distinct observable action. Its roles, order, contacts and changes of control meet the promise under [Write a template](../action-design/templates.md) and [Combine movements](../action-design/composition.md).

## No hidden calculation

The entire call path satisfies the [arithmetic and ownership test](../action-design/principle.md#recognize-a-hidden-calculation). The template returns data without compiling or binding an occurrence.

## Feature promise test

Test each function through the public SDK. Check the step order, continuity at joins, the whole action and the observable effect of each option. Derive expectations independently from the intended behavior and its evidence. Leave isolated primitive behavior to the primitive's tests.
