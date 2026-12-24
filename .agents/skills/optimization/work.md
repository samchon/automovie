# Choose the work

## Method

Before designing a solve, a store or a table, read an open-source implementation of the same primitive, where one exists, down to its solver core, primitives and data structures. A keyword search is not research.

Take the first method that gives the required result, and check the conditions it assumes.

1. Skip the result if no output, effect or check uses it.
2. Evaluate a closed form.
3. Solve for the unknowns that no closed form gives.
4. Simulate motion that depends on its own earlier states, only for the affected parts and interval. If the consumer reads only the final rest, solve for that rest.

## Stage

- Compute each value at the first stage that has all its inputs. Judge each field separately: a moving prop can have fixed dimensions and a fixed grip.
- Return the prepared values as a function of the remaining inputs. Once prepared, calling it runs no solve, search or integration.
- Delay a preparation to the first call only if it cannot refuse.
- Derive keys, interval splits and integration steps from the motion and its tolerance, never from the output frame rate.

## Demand

- Make each choice first, then compute only the chosen branch.
- Describe costly work as data before running it, so a planner can skip or share it.
- Never call a callback to discover its dependencies.
- When you share a value, keep every event, random draw, check and refusal of each use, in declared order. When you skip a value, only its own refusal may disappear.

## Order

Keep the declared order in every sum and tie. Never let read order, worker count, hash order or completion order change a result.
