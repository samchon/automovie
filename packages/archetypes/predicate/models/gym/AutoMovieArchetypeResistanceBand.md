# src/models/gym/AutoMovieArchetypeResistanceBand.ts#AutoMovieArchetypeResistanceBand.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A loop is two bends with an upper and a lower run between them. A tube is two halves with a handle on each. Three hinges in series let the band point anywhere from where it is held down, and a slider draws its free end out. The compiler moves the ends and lays every run again between them, so the band stays whole at any length and angle.

- satisfied: false

The part that is missing: the compiler has no line that stretches elastically. The runs in `src/internal/strength-equipment/createLoopBand.ts` and `createTubeBand.ts` keep their thickness when drawn and pull nothing back, and a flat run is drawn as five round cords. A `@todo` in each file names the elastic line that replaces them. Until then a motion reads the measured force from the dimension `pull`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Length, width, thickness, opening, tube, handles, weight, greatest stretch and pull are the author's own, with no range from one product. The one refusal is a flat band thicker than it is wide. The five places of the cords across a flat run are fixed shares in `src/internal/strength-equipment/createLoopBand.ts` and go with that `@todo`. The case takes the Rogue Monster Band #4: 41 inches long, 1.75 inches wide, 0.18 inch thick, 65 pounds at twice its length.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Tests lay a long loop, a short one open for the legs and a tube on the floor and read their sizes and weights. They draw the far end out, turn a drawn loop about its near end in three directions, and draw one half of a tube while the other stays. They read the measured pull and see a band thicker than it is wide refused. The tests are written and not run.

- satisfied: false
