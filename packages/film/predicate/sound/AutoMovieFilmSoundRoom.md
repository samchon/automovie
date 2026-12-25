# src/sound/AutoMovieFilmSoundRoom.ts#AutoMovieFilmSoundRoom.faces

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the building room's face records (outlines, openings, holes, materials) and the caller's absorption lookup decide the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Composite opening absorption cites Sabine (1922) for area-weighted mean absorption and Kuttruff, "Room Acoustics" for octave-band log-frequency interpolation at `src/internal/early-reflections/soundRoomFaces.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/internal/early-reflections/earlyReflections.test.ts:197` calls the public name on one wall outline with three openings. Repair: add rooms of unrelated shapes and axes, a face with holes and an unmeasured face material.

- satisfied: false
