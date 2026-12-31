# src/templates/furniture/AutoMovieArchetypeFloorCushion.ts#AutoMovieArchetypeFloorCushion.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/floor-cushion/declareFloorCushionPart.ts#declareFloorCushionPart`, which selects the authored kind and emits boxes, tubes, rods, pads and an optional bolster slide through `assemble.ts` and its local helpers over public primitives. Dimension expressions stay symbolic; contact frames, yields, solid intersections, mass and allowed travel belong to the compiler and geometry. No local fit, slump integration, clearance or random draw is performed. Written cases `src/templates/furniture/AutoMovieArchetypeFloorCushion.test.ts#floor cushion zabuton exposes its seat and edge grip` and `#floor cushion bean bag can sink its bolster independently` were not executed in this review.

- satisfied: false
