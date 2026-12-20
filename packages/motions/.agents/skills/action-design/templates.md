# Write a template

A template expresses one action as [primitive declarations](primitives.md) on a clock. Apply [Combine movements](composition.md) to layered movements, held props, partners, shared clocks and garments.

## Define success

Describe success in terms an observer can check. Declare an intended miss as a valid outcome.

Identify the additional promise made by the combination. If a single primitive already meets the whole promise, reuse it directly. Keep the order, contacts, control changes and timing relationships that distinguish this composition.

## Declare the action

Use the motion authoring types in `@automovie/interface` for every entity.

1. Accept the choices an author makes as parameters. Accept each target in the form its primitive accepts.
2. Name the phases in order, each after the instant it starts at. Give a length as a movement to time, or in seconds where the action's data or the author fixes it.
3. Name the operation that supports the body, where applicable. Declare the channels each role controls and the instants at which control passes.
4. Express dependencies by slot. Distinguish a read of an earlier pose from a requirement that an earlier operation succeed. Name each result used by a repeat or choice. The compiler resolves the result and selects the declared branch.
5. State the decisive event, permitted cuts and channels another action may take.
6. Return the composition as data. The compiler binds each occurrence to its entry state and clock and reports infeasible outcomes.

## Vary the performance

Separate stable character traits from variation between repetitions. Declare the stream, seed inputs, repeat identity and quantity for the compiler to draw. An unrelated branch must leave that draw unchanged.

Vary only freedoms the action leaves open. Vary the declared values, so the compiler's checks cover the varied motion.

Take physical ranges from measurements. Identify artistic choices as artistic.

## Place the files

Place the files [as for a primitive](primitives.md#place-the-files), with the public function under `src/templates/` grouped by activity.

## Check the template

Check that the template [exposes its work](../verification/plans.md#expose-the-work). Then check its [displayed performance](../verification/performance.md).
