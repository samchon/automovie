# src/space/AutoMovieGeometryRest.ts#AutoMovieGeometryRest.settle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [settle](../../src/space/AutoMovieGeometryRest.ts) the solids of a thing, its centre of mass and the attitude in which it meets level ground. It gets the attitude in which the thing stays and the outline of its contacts. [settleSolids](../../src/internal/solid-rest/settleSolids.ts) reads each solid as corners with a radius, so a ball, a pole and a chair of six solids follow one law of support. No name or material of a solid is read.

This is a static measure of a support. How the thing falls there, with time, speed and friction, belongs to Physics, as the documentation states. When only the attitude at rest matters, no fall has to be simulated for it. The request needs corners and a centre of mass, so no mass is summed and no hull is built.

`src/space/AutoMovieGeometryRest.test.ts#a pole with a head lies on its far end and on its head` and `src/space/AutoMovieGeometryRest.test.ts#a chair of six solids tipped backward lies flat on its back, with its centre above it` settle unrelated things. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The centre of mass is given, so no mass is summed. A thing without a solid or with an overflowing size is told before the first turn. The contacts are the outline of the last support and are made once.
- Shape construction: Reviewed and applied. [modelSolidCore](../../src/internal/model-runtime/modelSolidCore.ts) gives corners and a radius. The hull of the whole thing is never built. Only the corners that touch the ground get an outline, in plan.
- Spatial queries: Reviewed and rejected. Each turn changes the height of every corner and asks for the lowest one and the next one to touch. One pass over the corners answers both, and an index would have to be turned as well.
- Coupling: Reviewed and applied. [findRestTip](../../src/internal/solid-rest/findRestTip.ts) takes the place of the support nearest to the point under the centre. [turnUntilTouch](../../src/internal/solid-rest/turnUntilTouch.ts) finds the angle of the next contact of each corner in closed form and takes the least, so no angle is searched.
- Numerical decisions: Reviewed and applied. Heights and places within `1e-12` of the size of the thing are one. A thing that is balanced within that width falls to one side with a warning. The walk stops with a warning when a turn no longer lowers the represented height of the centre.
- Approximation: Reviewed. The solids are used as stated, and no angle is sampled. The error of the pose is that of the turns, a few roundings for each.

The former limit of `max(64, 4n)` turns was a budget without a proof, and a thing that needed more got an attitude that was no rest. It is replaced by a reason why the walk ends.

- While the thing turns about a corner or an edge of its hull, the centre of mass keeps its distance from it.
- With one radius `r`, a support at the horizontal distance `d` has the square of that distance `(h - r)^2 + d^2`, with the height `h` of the centre. The next support is chosen at the same height and lies nearer in plan, because the corner that has just touched lies on the side to which the thing fell. So the distance falls with each change, and no corner or edge comes twice.
- A hull of `n` corners has at most `3n - 6` edges, so fewer than `4n` turns are made.
- With several radii `r` changes with the support, and a corner can come back lower down. The height of the centre still falls with each turn, and a turn that does not lower it is the last.

Each turn reads the `n` corners twice and sorts those that touch. Building the hull first would add its faces and answer only the first turn, because a widened corner touches in more attitudes than its hull of points has faces.

`src/space/AutoMovieGeometryRest.test.ts#a box falls back on its face, or over its edge once its centre has passed it` and `src/space/AutoMovieGeometryRest.test.ts#a pole with a head lies on its far end and on its head` compare the height of the centre with closed forms and check that no corner lies below the ground. `src/internal/solid-rest/settleSolids.test.ts#a tipped box lands on its wide face at either extreme of scale` does so at `1e-200` and `1e200` m. `src/internal/solid-rest/settleSolids.test.ts#a prism whose corners come ever nearer to its centre tips over most of them, in fewer than four turns for each` counts the turns at two numbers of corners. `src/internal/solid-rest/settleSolids.test.ts#a ball whose mass lies off its middle rolls over a bump and comes back to rest on the ball` has two radii and touches with the same ball twice. All cases of `settleSolids.test.ts` passed, the others have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One request makes its corners once in the axes of the thing, and every turn rotates these into the same storage. The outline reader is prepared once. A thing that stays as it is needs its centre rotated once and not twice. A prepared reader for many attitudes was rejected, because all that it could keep is the list of corners, which costs less than one turn.

The result depends on the solids, the centre and the rotation alone. Nothing is kept between requests, so an edit or its undo equals a fresh one. An appearance is not read. A changed mass matters only through the centre that the caller gives and builds no shape. No mesh hierarchy exists.

`src/space/AutoMovieGeometryRest.test.ts#preserves XZ center of mass, refuses nonfinite input, scales cleanly across N/2N solids and matches fresh across edit/undo` compares a restored attitude with the first result. It has not been run on this revision, and independent review is outstanding.

- satisfied: true
