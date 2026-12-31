# src/templates/gym/AutoMovieArchetypeLandmine.ts#AutoMovieArchetypeLandmine.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareLandminePart.ts#declareLandminePart`. That helper emits `stand`, `yoke`, `holder` and `bar` bodies through `declareStandingBodies` using only symbolic `MEASURE` expressions, `STRENGTH_COLORS.landmine` and `dressOf(STRENGTH_DRESSES.landmine, ...)`: base `plate` box and `post` `roundRod`, `arm` and hollow `tube` `roundRod` solids on `holder`, and the `sleeve` round site on `bar`. It connects them with three hinges: `swing` (`[-swing, swing]`), `lift` (`[-lower, raise]`) and endless `spin`, carrying `totalKg: massKg`. All authored dimensions, travel limits, mass, material and colours pass unchanged without local joint, clearance or mass calculation; `@automovie/compiler` and `@automovie/geometry` evaluate the hollow tube, hinge frames, ranges, site and allocated mass.

- satisfied: true