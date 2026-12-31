# src/templates/props/tool/AutoMovieArchetypeShear.ts#AutoMovieArchetypeShear.ringHandle

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`ringHandle` delegates once to `src/internal/templates/shear/declareShearRingHandle.ts#declareShearRingHandle`. The public file imports only `@automovie/interface` and its helper; the helper imports only interface types and public `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeTurned`. It maps ring bore and rim into a torus leaf mounted on a frame with a grip contact and base port, passing measured or density matter unchanged. Geometry builds the torus, frame and site while the compiler resolves expressions and reports invalid dimensions.

- satisfied: true

# src/templates/props/tool/AutoMovieArchetypeShear.ts#AutoMovieArchetypeShear.blade

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`blade` delegates once to `src/internal/templates/shear/declareShearBlade.ts#declareShearBlade`. The helper imports only interface types and public `AutoMovieArchetypeBar`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure` and `AutoMovieArchetypePart`. It composes a boxed blade and bar shank on frame ports, exports the handle mount and declares cut-edge and tip contacts through `Contact`. Blade, shank and contact positions are symbolic `Measure` expressions; Geometry builds solids and sites while the compiler resolves values and reports faults.

- satisfied: true

# src/templates/props/tool/AutoMovieArchetypeShear.ts#AutoMovieArchetypeShear.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/shear/declareShearPart.ts#declareShearPart`. The helper imports only interface types and public `AutoMovieArchetypeBar`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeTurned`. It composes lower and hinged upper blade, shank and ring leaves with supplied-part slots, publishes pivot control and ring, edge and tip contacts through `Contact`, and allocates the authored total mass. Positions, ring radius and hinge range are symbolic `Measure` expressions; Geometry builds solids, hinge and sites while the compiler resolves values and reports invalid dimensions.

- satisfied: true
