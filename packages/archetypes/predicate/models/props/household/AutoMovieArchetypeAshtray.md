# src/models/props/household/AutoMovieArchetypeAshtray.ts#AutoMovieArchetypeAshtray.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A round glass floor and an upright round wall enclose the well. No notch for a cigarette is drawn. The precision pinch comes from below. An ashtray without a rest for a cigarette lacks the part it is for; notches in the rim of `container-geometry/createDishArchetype.ts` add it.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The chosen catalogue row states the diameter, height and mass. The wall is declared from those and the glass thickness, and the compiler fits the inside floor. That thickness is one constant for steel, ceramic and glass alike in `container-geometry/VESSEL_WALL.ts`; it becomes an input with a default.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The household case spans the diameter, puts the rim at the height, and finds the inside floor above the base and below the rim. The dish case repeats it for the catalogued ashtray.

- satisfied: false
