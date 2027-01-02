# src/templates/focus/AutoMovieEnvironmentFocus.ts#AutoMovieEnvironmentFocus.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls `src/internal/templates/declareFocus.ts`, which uses only public `Room.furnishedRoom`. It declares two pieces, the author's focus and the stations. The stations' relation becomes an `outline` around `focus.id` that faces toward it. Keys, replacements, gap, clearance and spacing stay on the relation as authored.

The template never measures the focus. `environmentFurnishing.ts` in Geometry reads the outline of the placed model and finds the stations on it, so a round, long or resized focus needs no other declaration. It reports stations that do not fit, a gap that is too small and a member that leaves the room at the relation or piece concerned.

Both models pass through `Fixture.piece`, which keeps the caller's use. The focus may be any object, because no branch asks what it is. The ordered keys identify the stations. A replacement by key takes its model from that key, and a missing key or model is reported there while the focus stays placed.

Declaring the relation and leaving its solution to Geometry satisfies the clause.

- satisfied: true

