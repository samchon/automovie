# src/templates/focus/AutoMovieEnvironmentStations.ts#AutoMovieEnvironmentStations.around

## @evidence .agents/skills/contracts/clauses.md#api-composition

`around` calls `src/internal/templates/declareFocusSpace.ts`, which uses only the public `Focus.compose` and `Space.compose`, adds one entry to the host layout and names one station per key by paths. The host entries remain in place. Through `Focus.compose` and `Room.furnishedRoom`, the focus and its station group each reach `Fixture.piece`. `src/templates/focus/AutoMovieEnvironmentStations.test.ts` covers a supplied host, turns, replacement, repetition and a missing anchor, and `src/internal/test/matrix/modifiers.test.ts` covers carried, changing and turned stations.

In earlier checks the station paths kept their keys after rotation, repetition and replacement. The missing anchor produced a finding.

An omitted host contributes an empty environment with the space id. A supplied host keeps its fields and entry order. The callback maps each key to an anchor tuple containing the furnishing id, station group and key, and to the common focus tuple. It copies approach, use, leave and clearance fields. Geometry expands the seats. `binds stations inside a supplied building` in `src/templates/focus/AutoMovieEnvironmentStations.test.ts` compares the right suite while the left changes. The changed fixture binding and control isolation in both suites have no same-revision public result.

- satisfied: false
