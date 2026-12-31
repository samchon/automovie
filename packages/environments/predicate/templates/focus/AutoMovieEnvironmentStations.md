# src/templates/focus/AutoMovieEnvironmentStations.ts#AutoMovieEnvironmentStations.around

## @evidence .agents/skills/contracts/clauses.md#api-composition

`around` calls `src/internal/templates/declareFocusSpace.ts`, which uses public `Focus.compose` and `Space.compose`. The furnishing becomes one entry under the space's id after the host's own entries. Without a host the layout holds only that entry.

Each key of the stations becomes one station of the space. Its anchor is the tuple of furnishing id, group and key, and its focus the tuple of furnishing id and focus id. The author states the approach, use, leave and clear area once in the station's local frame. The template copies them and computes no frame, direction or overlap.

Geometry's `resolveSpaceStations.ts` looks up both anchors, turns the station toward the focus and composes its three sites. It measures the clear area against the solids and reports the overlapping solid and depth without moving either. A missing anchor omits that station with one finding, and the other stations are published. A missing focus is reported while the station keeps the frame of its anchor.

The keys are the only identity, so adding, removing or reordering them changes exactly the stations asked for. In a repeated space the child's name and key precede them, which separates two suites with the same station names.

`src/templates/focus/AutoMovieEnvironmentStations.test.ts` covers a supplied host, turns, replacement, repetition and a missing anchor, and `binds stations inside a supplied building` compares one suite while the other changes. `src/internal/test/matrix/modifiers.test.ts` covers carried and turned stations.

The declaration consists of named references, and the resolver above supplies the rest. The cases have not run against the present fixture binding, and independent review and CI are outstanding.

- satisfied: true
