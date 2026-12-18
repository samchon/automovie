# Write a template

A template is one action. It combines [primitives](primitives.md) on a clock and returns what the compiler prepares. Apply [Combine movements](composition.md) to layered movements, held props, partners, shared clocks and garments.

## Define success

Describe success in terms an observer can check. Declare an intended miss as a valid outcome.

Let the compiler refuse an infeasible outcome. Return its findings unchanged.

## Write an action for a person

Write one `IAutoMovieMotionHumanComposition` from `@automovie/interface`.

1. Accept the choices an author makes as parameters. Accept each target in the form its primitive accepts.
2. Name the phases in order, each after the instant it starts at. Give a length as a movement to time, or in seconds where the action's data or the author fixes it.
3. Choose the base, the operation that supports the body.
4. List the parts in the order they write. A later part overwrites an earlier one on the same joints. Use an `input` part for an operation that depends on the parameters.
5. Where a part must be solved on the body an earlier part moved, name that part's slot in `over`. Where it must only wait for that part's success, name the slot in `requires`.
6. State the policy: the decisive event, the cuts and the channels another action may take.
7. Compile the composition once with the [compiler](../../../src/primitives/compiler/AutoMovieMotionCompiler.ts), outside the function that each occurrence calls.
8. In that function, turn the parameters into operations, bind them and return the result.

Declare each clock and part by the operation that produces it, never as a [finished result](principle.md#what-a-template-or-primitive-never-holds).

## Write an action for other entities

Write one `IAutoMovieMotionDefinition` that calls the primitives' definitions and orders them by the results they pass on. Compile it once. Bind the inputs of each occurrence.

## Vary the performance

Separate stable character traits from variation between repetitions. Draw by seed, occurrence and quantity so an unrelated branch cannot change the draw.

Vary only freedoms the action leaves open. Vary the declared values, so the compiler's checks cover the varied motion.

Take physical ranges from measurements. Identify artistic choices as artistic.

## Place the files

Place the files [as for a primitive](primitives.md#place-the-files), with two differences in this package:

- Put the public function in a namespace under `src/templates/`, grouped by activity.
- Put the compiled declaration under `src/internal/` too, and compile it through [prepareBuiltinMotion](../../../src/internal/motion-compiler/prepareBuiltinMotion.ts).

## Check the template

Check that the template [exposes its work](../verification/plans.md#expose-the-work). Then check its [displayed performance](../verification/performance.md).
