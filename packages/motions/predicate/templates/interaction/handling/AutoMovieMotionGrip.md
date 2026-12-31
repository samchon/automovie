# src/templates/interaction/handling/AutoMovieMotionGrip.ts#AutoMovieMotionGrip.closes

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`closes` writes no statement. It returns the public input `AutoMovieMotionClosing.IGrasp`, and the caller hands that to `AutoMovieMotionClosing.close`.

The named open shape selects authored bends for the listed digits. For each digit the result has two members, the middle and the last segment, with the joints that may move each of them. Rig names come from the body. Delay, depth and spread are authored and named once.

A stated closed shape replaces the members by its authored bends. How far a digit has to bend until it touches is not known here. The compiler closes each member onto the solid.

In `src/templates/interaction/handling/AutoMovieMotionGrip.test.ts`, "every digit of the %s hand comes to it by the joints between its bones" fails if a segment names a wrong joint. "a selected grip leaves other digits available on the %s hand" fails if a digit that is not listed gets a bend. "presses in, counts as closed and opens as the author states" fails if depth, spread or the opening is changed. "stands closed in the asked shape and looks for no touch, but for the digits that hold something else" fails if a stated shape keeps members that look for a touch.

- satisfied: true
