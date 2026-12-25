# src/sound/AutoMovieFilmSoundRoom.ts#AutoMovieFilmSoundRoom.faces

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the building room's face records (outlines, openings, holes, materials) and the caller's absorption lookup decide the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Openings take the area-weighted mean of their parts' absorption, interpolated over log frequency (`src/internal/early-reflections/soundRoomFaces.ts`), with no method or work named. Repair: add `@reference` to the area-weighted mean absorption of room acoustics (Sabine) there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/internal/early-reflections/earlyReflections.test.ts:197` calls the public name on one wall outline with three openings. Repair: add rooms of unrelated shapes and axes, a face with holes and an unmeasured face material.

- satisfied: false
