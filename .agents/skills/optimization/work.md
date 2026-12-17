# Choose the work

## Method

Take the first method that gives the required result.

1. Skip the result if no output, effect or check uses it.
2. Evaluate a closed form.
3. Solve for the unknowns that no closed form gives.
4. Simulate motion that depends on its own earlier states, only for the affected parts and interval. If the consumer reads only the final rest, solve for that rest.

Check the conditions the method assumes, such as a fixed topology, a straight path or joints without limits. Use another method for inputs that break one.

## Stage

- Compute each value at the first stage that has all its inputs. Judge each field separately: a moving prop can have fixed dimensions and a fixed grip.
- Return the prepared values as a function of the remaining inputs. Once prepared, calling it runs no solve, search or integration.
- Delay a preparation to the first call only if it cannot refuse.
- Build that function where only the data it uses is in scope. A closure can keep every rejected candidate in memory.
- Derive keys, interval splits and integration steps from the motion and its tolerance, never from the output frame rate.

## Demand

- Follow each requested output back to its inputs. Stop at the first intermediate value that gives the output exactly.
- Make each choice first, then compute only the chosen branch. Work prepared for another branch can refuse a request that never needed it.
- Describe costly work as data before running it, so a planner can skip or share it. An argument the caller already solved has already cost its time.
- Give outputs with different inputs separate operations. Keep limits that must hold together in one solve.
- Run a callback at every place that calls it, unless you record what it reads. Never call it to discover its dependencies.
- When you share a value, keep every event, random draw, check and refusal of each use, in declared order. When you skip a value, only its own refusal may disappear.

## Order

Keep the declared order in every sum and tie. Floating-point addition is not associative. Never let read order, worker count, hash order or completion order change a result.
