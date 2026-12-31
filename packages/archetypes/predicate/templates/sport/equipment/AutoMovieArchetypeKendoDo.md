# src/templates/sport/equipment/AutoMovieArchetypeKendoDo.ts#AutoMovieArchetypeKendoDo.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareKendoDoPart.ts#declareKendoDoPart`. The helper imports only `@automovie/interface`, public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`), and its own internal helpers (`kendoDoPlateForm.ts#kendoDoPlateForm`, `SPORT_FRAMES.ts#SPORT_FRAMES`). It declares the curved plate extrusion (allocated share `0.65`) with swept bevelled-edge drawing (`AutoMovieArchetypeSketch.sweep`), the padded chest extrusion over `90 ± chestArc / 2` (share `0.35`, default `chestArc` `110` degrees), the `wear`, `hidariDo` and `migiDo` contact sites using symbolic `cos(45)`/`sin(45)` offsets, and optional `pressed` fabric rig material. Authored measures, colours, mass and material parameters pass unchanged to the compiler without local evaluation, tolerances, random draws, fallback repairs or stores. The compiler and geometry/physics owners evaluate extrusions, sweep geometry, mass allocation, site placement and pressed material response.

- satisfied: true
