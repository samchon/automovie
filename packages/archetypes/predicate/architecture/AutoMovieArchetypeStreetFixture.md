# src/architecture/AutoMovieArchetypeStreetFixture.ts#AutoMovieArchetypeStreetFixture.create

## @evidence contracts/development/common.md#meaningful-documentation

Read a saved streetFixture recipe and call the corresponding fixed producer. The result supplies the typed stock model or null with findings on the authored inputs.

## @evidence contracts/development/implementation.md#principled-implementation

The dispatch selects one of the documented kinds. That model producer owns catalogue and dimension findings for the selected kind and returns those findings at the original input paths.

## @evidence contracts/development/implementation.md#efficient-algorithms

One dispatch invokes one named producer. Preparation, model selection, and part construction occur in that producer.
