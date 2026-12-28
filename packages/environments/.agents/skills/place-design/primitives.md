# Write a primitive

Declare one spatial outcome that unlike places share, such as an enclosed room, an opening between two rooms, a stretch of ground, a passage between two supports or a row along a wall. Name no kind of place. Reuse an existing primitive when only its values differ.

- State units, the local frame and the meaning of an omitted input. Give every input an effect that a reader of the result can observe, and exclude combinations without a meaning by type.
- Publish by name each room, support, opening, stop and region that another declaration may use, and nothing else. An inner name must stay free to change.
- Declare an opening by the wall it cuts, its place and its shape. The part that fills it belongs to the caller.
- Declare a route, such as a walkway or a ride track, by its ends, course and clear section. The vehicle or walker belongs to the caller.
- Declare required clear space as a requirement. Never move or drop a piece to obtain it.

## Place the files

In this package, put each public primitive and its parameter types under `src/primitives/`, grouped by outcome and named after its result. In a production, keep primitives in the production's source.

- Write the body in `src/internal/primitives/`, one function for each file. The public function only delegates to it. Put other private helpers and data under `src/internal/`.
- Let the body use `@automovie/interface` and other public primitives. It reaches no template and no body of another function, directly or through a helper, a barrel or another name.
- When a declaration needs more of another body, make the shared part a public primitive first.
