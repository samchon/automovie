# Write a template

A template is one action. It combines [primitives](primitives.md) on a clock and returns what the compiler prepares. Read [what it may hold](principle.md) first.

## Define success

Describe success in terms an observer can check. An intended miss is a valid outcome, so declare it as one. Let the compiler refuse an infeasible outcome, and return its findings unchanged.

## Write an action for a person

Write one `IAutoMovieMotionHumanComposition`, the type in `@automovie/interface` that lists every clock, part and policy.

1. Accept the choices an author makes as parameters. Accept a target as a reference to a site, body part or prop.
2. Name the phases in order, each after the instant it starts at. Give a length as a movement to time, or in seconds where the action's data or the author fixes it.
3. Choose the base, the operation that supports the body.
4. List the parts in order. A later part writes over an earlier one on the same joints. Use an `input` part for an operation that depends on the parameters.
5. Where a part must be solved on the body an earlier part moved, name that part's slot in `over`. Where it must only wait for that part's success, name the slot in `requires`.
6. State the policy: the decisive event, the cuts and the channels another action may take.
7. Compile the composition once with the [compiler](../../../src/primitives/compiler/AutoMovieMotionCompiler.ts), outside the function that each occurrence calls.
8. In that function, turn the parameters into operations, bind them and return the result.

Declare a clock and a part by the operation that produces it. A clock or part of type `prepared` carries a finished result that the compiler cannot open.

## Write an action for other entities

Write one `IAutoMovieMotionDefinition` that calls the primitives' definitions and orders them by the results they pass on. Compile it once and bind the occurrence's inputs.

## Combine movements

Declare layered movements, held props, partners, shared clocks and garments under [Combine movements](composition.md).

## Vary the performance

Separate stable character traits from variation between repetitions. Draw by seed, occurrence and quantity so an unrelated branch cannot change the draw.

Vary only freedoms the action leaves open. Ground physical ranges in measurements and identify artistic choices as such. Vary the declared values, so the compiler's checks cover the varied motion.

## Place the files

In this package:

- Put the public function in a namespace under `src/templates/`, grouped by activity.
- Put its parameter types in `@automovie/interface`.
- Put the compiled declaration, the private function that binds it and the action's data under `src/internal/`. Compile the declaration through [prepareBuiltinMotion](../../../src/internal/motion-compiler/prepareBuiltinMotion.ts), which waits for the first use.

In a production, keep them in the production's source.

Then check that the template [exposes its work](../verification/plans.md#expose-the-work) and [looks right](../verification/performance.md).
