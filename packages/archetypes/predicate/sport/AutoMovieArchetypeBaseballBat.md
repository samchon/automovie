# src/sport/AutoMovieArchetypeBaseballBat.ts#AutoMovieArchetypeBaseballBat.create

## @evidence contracts/development/common.md#meaningful-documentation

The bat extends from its knob along local positive Y. Its cylindrical handle gives a full two-hand grip and named single-hand halves. The primary hand sits nearer the barrel and the support hand nearer the knob. The strike frame remains on the sweet spot of the barrel.

## @evidence contracts/development/implementation.md#principled-implementation

The individual grip sites use the physical handle diameter and partition the existing usable interval between the knob and taper. Their centers are the midpoints of the resulting adjacent intervals.

## @evidence contracts/development/implementation.md#efficient-algorithms

All grip frames derive from the same known span and radius from the draw. An added hand site requires no mesh scan or extra geometry.
