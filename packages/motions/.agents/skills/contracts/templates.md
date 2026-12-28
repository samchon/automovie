# Motion templates

## Primitive composition

The template composes declarations from primitives, other templates or both into one action under [Write a template](../action-design/templates.md).

## No hidden calculation

Its entire call path passes the [hidden calculation test](../action-design/principle.md#recognize-a-hidden-calculation).

## Feature promise test

Test through the public SDK the step order, continuity at joins, the whole action and the observable effect of each option. Under a manner, verify that one seed repeats, another seed differs, distinct value sets change tabled quantities, required events still hold and statements outside `of` do not change. Derive expectations independently from the intended behavior, and leave isolated primitive behavior to the primitive's tests.
