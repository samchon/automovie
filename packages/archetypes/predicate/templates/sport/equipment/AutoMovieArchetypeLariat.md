# src/templates/sport/equipment/AutoMovieArchetypeLariat.ts#AutoMovieArchetypeLariat.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareLariatPart.ts#declareLariatPart`, composing `loop` frame, `hondo`, `spokeAndCoils`, counted `length`/`coil` groups (`lengths >= 4`, `turns >= 1`) with `course` coil stacks, `strand` strut, and `loop`/`hondo`/`eye`/`tail`/`spoke`/`coils` sites via `AutoMovieArchetypePart`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeFinish`. When rigid, it declares the `closing` loop morph, `close` and follower `draw` slides coupled by the `ropeLength` sum coupling, `eyeRadius` table coupling and `lines.given` span; when `matter` is supplied, it emits yielding `cord` leaves and a loose coiled stack. All dimensions, counts, couplings and cord matter pass unchanged to `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics` for evaluation, constraint checking and mass allocation.

- satisfied: true
