# Motion primitives

## Motion compiler boundary

The primitive states one reusable outcome under [Write a primitive](../action-design/primitives.md) and the [owners table](../action-design/principle.md#owners).

## No hidden calculation

Its entire call path passes the [hidden calculation test](../action-design/principle.md#recognize-a-hidden-calculation).

## Feature promise test

Test each function through the public SDK. Check its observable outcome, each meaningful input and option, other applicable bodies and props, and refusal of impossible requests with the reason. Check joint limits of each moved body, clearance against each declared obstacle, continuity at each declared instant and determinism under a repeated request. Derive expectations independently from the intended behavior and its evidence.
