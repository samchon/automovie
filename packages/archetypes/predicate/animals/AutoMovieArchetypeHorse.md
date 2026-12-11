# src/animals/AutoMovieArchetypeHorse.ts#AutoMovieArchetypeHorse.create

## @evidence contracts/development/common.md#meaningful-documentation

The optional breed determines the body and gait table. Free dimensions use the seed or their midpoint, and the tack, saddle seat and rein choices are admitted before adding geometry.

## @evidence contracts/development/implementation.md#principled-implementation

Base, Icelandic and alternate gait profiles each retain their own bands and figures. Selection errors aggregate with each dimension that applies to an admitted profile. An invalid breed leaves dependent dimensions unevaluated.

## @evidence contracts/development/implementation.md#efficient-algorithms

The selected body and tack are laid once after the catalogue and dimension checks.
