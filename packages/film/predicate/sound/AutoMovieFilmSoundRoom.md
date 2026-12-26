# src/sound/AutoMovieFilmSoundRoom.ts#AutoMovieFilmSoundRoom.faces

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the building room's face records (outlines, openings, holes, materials) and the caller's absorption lookup decide the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Composite opening absorption cites Sabine (1922) for area-weighted mean absorption and Kuttruff, "Room Acoustics" for octave-band log-frequency interpolation at `src/internal/early-reflections/soundRoomFaces.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/sound/AutoMovieFilmSoundRoom.test.ts` calls `AutoMovieFilmSoundRoom.faces` through the public root over a horizontal floor with a triangular hole and a vertical wall with a multi-material window opening, an open archway and an unmeasured face material (`absorption: null`).

- satisfied: true
