# motion-everyday performance notes, round 1

Owner: `motion-everyday`. Updated 2026-12-10 00:31.

## Measurements

Wall times of single plan preparations, read from the local Vitest run of 2026-12-09 (one worker, `--no-file-parallelism`, a loaded machine, so read them as orders of magnitude):

| Plan | Cost | What dominates |
| --- | --- | --- |
| `Mat.pushUp` variants, 4 sets of one or two repetitions | 13.5 s together, about 3.4 s a set | `Terrain.support`'s stance fits, one per stance (palms, plank, each repetition's bottom and top, the rise) |
| `Mat.sidePlank`, both sides, hold 2 s | 16.4 s together, about 8 s a side | the turned stances `sided` and `held` |
| `Mat.pushUp` stay, one repetition | 5.5 s | as above |
| `Mat.mountainClimber`, one repetition | 6.7 s | as above |
| `Workout.exercise` squat, three repetitions | 0.3 to 1.1 s | `Base.support`'s key fits |
| `Mat.pushUp` variants after b1e417c0d2 (both feet set down in the plank; the decline adds `floorPlank` and `footUp`) | 16.2 s together, against 13.5 s before | two more stance fits in the decline; the plank's two-foot step fits once |
| `Mat.test.ts`, 11 cases run, 2026-12-10 00:15 | 82 s, 63 % in the tests | the stance planner, as above |

## Staging

- Exercise rows compute their footprints, keys and support windows once per occurrence, before `Base.support`. Nothing is recomputed per sample.
- The empty-support filter reads two phase instants per contact, once.
- Touch variation draws three quantities once per occurrence.

## Open

- The Mat's cost is the stance planner's, one fit per stance. A floor set of N repetitions fits 2N + 4 stances, a decline set 2N + 6. Profile before changing anything there: the planner is motion-core's, and the per-stance cost has not been measured in isolation.
- No CI benchmark covers these templates. Request one only once a regression is suspected.
