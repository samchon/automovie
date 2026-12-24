# src/models/music/AutoMovieArchetypeUprightPiano.ts#AutoMovieArchetypeUprightPiano.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The case is a back, two sides, a floor, a lid and two front panels joined face to face, with the cheeks, the key bed and its blocks before them. Slots in the lower panel let the pedals' levers through. Each group of keys of one shape is one part with a repeat, and every key is a button that goes down by the dip. The fallboard, the lid and the pedals turn on hinges of their own. The compiler places every part, and it reads that the keys keep apart and off the bed, and the pedals apart, off their slots and above the floor. The action, the strings and the keys' levers behind the panels are not made, as the JSDoc says.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

A white key is a seventh of the octave. `listPianoKeys` sorts the stated number of keys by pitch class from the stated lowest one, and counts the white keys below each: those counts are the steps of the repeats. The remaining sizes are declared sums of the author's dimensions and of the inputs `build` and `pedal`. The panels, the back, the play and the colors of `BUILD` are chosen and named as such.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeUprightPiano.test.ts` finds 88 keys from the bass at -X, the white ones a seventh of an octave apart and every black one between its neighbours, for two octave widths and two seeds. A second test reads an octave of 13 keys from C and three pedals from left to right. The cases `instrument-upright-piano-shut`, `-open`, `-of-its-author` and `-crowded-pedals` read the stated sizes, the shut fallboard on the black keys, the open lid, a keyboard of 61 keys and the finding on pedals that enter one another. The second test and the cases have not run yet: read them in the next CI run, then set this line.

- satisfied: false
