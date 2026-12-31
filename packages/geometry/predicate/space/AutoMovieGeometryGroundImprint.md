# src/space/AutoMovieGeometryGroundImprint.ts#AutoMovieGeometryGroundImprint.IContact.surface

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[surface](../../src/space/AutoMovieGeometryGroundImprint.ts) is a function of the caller that gives the triangles of a body at one second. [listImprintEvents](../../src/internal/ground-imprint/listImprintEvents.ts) asks it for the seconds at which the body is pressed. A foot, a wheel and a hand differ only in their triangles.

The motion stays with the caller, and Kinematics compiles it. Nothing here infers a pose. The function is asked because the seconds that matter depend on how the body moves against the spacing of the lattice, which only the preparation knows. A list of poses would hold too many or too few. Any triangles serve, open or closed.

`src/space/AutoMovieGeometryGroundImprint.test.ts#cuts one groove for a wheel that rolls two metres in one contact` and `src/internal/ground-imprint/listImprintEvents.test.ts#presses a body that jumps on both sides of the jump` ask for unrelated motions. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A contact that is left out is never posed, and one that waits is not posed before its start. Only positions and corners of triangles are read.
- Shape construction: Reviewed and applied. The triangles of the caller are used as they are. The pose at the middle of a span serves both halves.
- Spatial queries: Not applicable. Each vertex is compared with itself in another pose, so nothing is searched.
- Coupling: Reviewed. How far a span is halved depends on the motion and the spacing alone and not on the load or the ground.
- Numerical decisions: Reviewed and applied. [movesWithin](../../src/internal/ground-imprint/movesWithin.ts) compares squares in binary64 and goes to integers where rounding could decide. A span without a second between its ends is a jump, and both sides are pressed.
- Approximation: Reviewed. No vertex lies farther than one spacing from its place at the press before. A body that moves and returns between the ends and the middle of a span leaves no print there. No sample of a function can exclude this, so the documentation states it and tells how to state such a move.

A body that is pressed at one second is posed once, and one that stands still is posed three times. A span that is halved adds two poses, where asking for both ends of each half again would add four. A contact holds its next event and the ends of its open halves, instead of every pose of its track.

`src/internal/ground-imprint/listImprintEvents.test.ts#lets no point of a moving body pass more than one spacing between two presses` checks the distances, and `src/internal/ground-imprint/listImprintEvents.test.ts#midpoint motion survives large timestamps and tiny diagonal displacements` covers extreme numbers. `src/internal/ground-imprint/listImprintEvents.test.ts#poses a body only as its events are taken, and each second once` counts the poses after each event. None has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every pose is asked once for each span and is not kept after its press. The prepared ground never asks for one, however many seconds are read. Keeping poses for another preparation would need to know that the function has not changed, which nothing can tell.

A changed motion, spacing or interval needs a new preparation. An appearance is not read. No mesh hierarchy exists.

`src/space/AutoMovieGeometryGroundImprint.test.ts#invokes IContact.surface only during prepare, reuses prepared history with zero replay, and preserves edit/undo parity` counts calls before and after the preparation. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometryGroundImprint.ts#AutoMovieGeometryGroundImprint.IPrepared.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller asks [at](../../src/space/AutoMovieGeometryGroundImprint.ts) for the ground at one second and gets a ground of the same kind as the one it gave. [readImprintedGround](../../src/internal/ground-imprint/readImprintedGround.ts) adds what was pressed to any height function and hands its friction on.

[prepareGroundImprintMesh](../../../render/src/internal/ground-imprint/prepareGroundImprintMesh.ts) in Render reads it for the picture. Drawing stays there. The result is a ground like any other, so whatever asks a ground for heights and normals can take it.

`src/space/AutoMovieGeometryGroundImprint.test.ts#presses a slope from the height it has, and a pose without a load as it stands` reads a slope, and `src/internal/ground-imprint/readImprintedGround.test.ts#reads the last change at or before the second` a level. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A height reads no slope and no normal. Before the first change the ground of the caller itself comes back.
- Shape construction: Not applicable. The change is one number for each column, and no triangle is made.
- Spatial queries: Reviewed and applied. A place needs the four columns round it, found by their numbers. Two missing rows end the query at once.
- Coupling: Reviewed and applied. The same four numbers give the height and both slopes of a sample.
- Numerical decisions: Reviewed. A change counts from its own second on. A place beside no changed column gets the exact height of the ground.
- Approximation: Reviewed. The change lies bilinear between the columns, which is how the ground is defined, as the documentation states a height for each column of a lattice. Nothing is fitted. The normal follows from the slopes of that surface.

With at most `h` changes for a column, a probe takes four lookups and four searches of `log2(h)` steps. Pressing again up to the second asked would read every triangle of every earlier press.

`src/internal/ground-imprint/readImprintedGround.test.ts#lies bilinear between the columns with the normal of that surface` compares with a closed form, and `src/internal/ground-imprint/readImprintedGround.test.ts#skips history lookups when ground normal is absent and shares one interpolation in sample (MX40)` counts lookups. None has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation makes one reader for each changed column, and all seconds and places use it. The ground of one second keeps nothing of its own but that second, so seconds can be read in any order.

A changed contact, material or ground needs a new preparation, because an early print changes each later one. An appearance is not read. No mesh hierarchy exists.

`src/internal/ground-imprint/prepareGroundImprint.test.ts#separated prints retain only local extents and replay without contact callbacks` reads seconds without a further pose. `src/space/AutoMovieGeometryGroundImprint.test.ts#invokes IContact.surface only during prepare, reuses prepared history with zero replay, and preserves edit/undo parity` compares edits and undo. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometryGroundImprint.ts#AutoMovieGeometryGroundImprint.IPrepared.sunk

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller asks [sunk](../../src/space/AutoMovieGeometryGroundImprint.ts) how far the body of a contact stands below its stated pose at a second, so that it can be drawn where the ground carries it. [readImprintSink](../../src/internal/ground-imprint/readImprintSink.ts) reads this from the presses of that contact, whatever its form is.

This is the static answer of the ground to a load, and Geometry keeps support loads. A motion that follows from forces belongs to Physics. The number falls out of the balance that the print needs anyway, so the request adds no work to the preparation but the storage of one number for each press.

`src/space/AutoMovieGeometryGroundImprint.test.ts#sinks a plate by its pressure times the compliance, turned by any angle` and `src/space/AutoMovieGeometryGroundImprint.test.ts#presses a slope from the height it has, and a pose without a load as it stands` read contacts with and without a load. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The number was solved with the print, so a probe solves no load and reads no triangle.
- Shape construction: Not applicable. The answer is one number.
- Spatial queries: Not applicable. The contact is given by its number. An unknown one gives 0.
- Coupling: Reviewed. What slides or is pressed later does not change where the body stood before.
- Numerical decisions: Reviewed. The end of a contact belongs no longer to it, as its leaving is told at that second. A span of time that overflows is divided from halved numbers.
- Approximation: Reviewed. Between two presses the number changes evenly, and no vertex moves farther than one spacing between them. After the last press it holds until the end.

With `p` presses a probe takes one search of `log2(p)` steps, and none for one press. Solving the load again would sort all columns under the body.

`src/internal/ground-imprint/readImprintSink.test.ts#reads the sink of a body between the seconds at which it was pressed` states the numbers between presses. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The preparation makes one reader for each contact and returns that same one for every call. It holds its seconds and numbers and asks neither the body nor the ground.

A changed contact, material or ground needs a new preparation. An appearance is not read. No mesh hierarchy exists.

`src/space/AutoMovieGeometryGroundImprint.test.ts#invokes IContact.surface only during prepare, reuses prepared history with zero replay, and preserves edit/undo parity` reads one contact at five seconds and compares edits and undo. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometryGroundImprint.ts#AutoMovieGeometryGroundImprint.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [prepare](../../src/space/AutoMovieGeometryGroundImprint.ts) a ground, how it yields and the bodies that press it. It gets the ground through the film, the prints and how far each body sinks. [prepareGroundImprint](../../src/internal/ground-imprint/prepareGroundImprint.ts) reads a body only as triangles, so feet, hooves, tyres and hands are one case.

A load is balanced against the depths of its columns, and loose ground lies at its repose. Both are static laws, in which time gives only the order of the presses. No speed, impulse or friction enters, so this is a support load and a shape, which Geometry keeps. The dynamics of a soil and the contact forces of a moving body belong to Physics. [prepareGroundImprintMesh](../../../render/src/internal/ground-imprint/prepareGroundImprintMesh.ts) in Render draws the result.

Snow, sand and mud differ only in the stated compliance, depth, compression and repose. A body without a load presses as deep as its pose states, and no load is solved for it.

`src/space/AutoMovieGeometryGroundImprint.test.ts#sinks a plate by its pressure times the compliance, turned by any angle` and `src/space/AutoMovieGeometryGroundImprint.test.ts#cuts one groove for a wheel that rolls two metres in one contact` press unrelated bodies. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. An impossible material stops before the first pose. A ground that takes up all it loses keeps no list of what is raised, and one that lets every wall stand tracks no slides.
- Shape construction: Reviewed and applied. The ground is one height for each column of a lattice, made when it is first touched. Triangles of a body are read and not cut.
- Spatial queries: Reviewed and applied. [readLowerSide](../../src/internal/ground-imprint/readLowerSide.ts) visits only the lattice points in the span of each triangle along both axes. A slide visits only columns that changed and those beside them.
- Coupling: Reviewed and applied. [liftOfLoad](../../src/internal/ground-imprint/liftOfLoad.ts) sorts the columns by the height at which they are touched and solves the load in the linear span that holds it, so nothing is iterated. The depth to which the ground yields limits it afterwards.
- Numerical decisions: Reviewed and applied. Equal seconds follow the order of the contacts. A body beyond the safe integers of the lattice is an error at its second. A slide whose transfers are lost in rounding stops with a warning.
- Approximation: Reviewed. The lattice misses the outline of a body by at most half a spacing on each side. No edge between free columns stays more than `deviation` above the repose, unless the ground was steeper there before. The caller states both numbers.

A cell between four columns is at most `sqrt(2)` steeper than its edges. The edges therefore get the slope of the repose over `sqrt(2)`, so no place in a cell is steeper than the repose but for the deviation.

[slideImprint](../../src/internal/ground-imprint/slideImprint.ts) proves that its passes end. Each one in which anything slides takes at least `deviation^2 / 8` from the sum of the squared heights, and that sum has a least value for the volume, which is kept. The number of passes grows with the square of the width of a slide. A solver over several scales was rejected. It would move matter across columns on which a body presses, and the slides are as narrow as the walls of a print.

For `E` presses of `C` contacts the order in time takes `E * log2(C + 1)` comparisons, and only contacts that have begun hold a pose. Reading all poses first would hold `E` of them.

`src/space/AutoMovieGeometryGroundImprint.test.ts#raises beside the print what it does not compress and keeps the volume` and `src/internal/ground-imprint/slideImprint.test.ts#lays a pillar down to the stated steepness and keeps its volume` check volume and slope. `src/internal/ground-imprint/liftOfLoad.test.ts#lets a round body touch as many columns as its load needs` checks the balance, and `src/internal/ground-imprint/prepareGroundImprint.test.ts#prepareGroundImprint merges interleaved and coincident contacts in stable order (MX37/MX39)` the order. `src/internal/ground-imprint/readLowerSide.test.ts#restricts narrow oblique triangle scans to surviving z spans while keeping boundary points (MX38)` counts visits. `src/internal/ground-imprint/slideImprint.test.ts#each pass of a wide slide takes its least part from the squared heights, which bounds the passes` counts the passes of a wide slide, and `src/internal/ground-imprint/prepareGroundImprint.test.ts#a surface beyond the safe lattice ends the preparation before a later contact is posed` the poses before a failure. These two passed. The others have not all been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One request reads each pose once, makes each column once and keeps the four columns beside it. The histories that it writes serve all seconds, and no later probe presses again.

Any changed input needs a new preparation, because an early contact changes the ground under each later one. Nothing is kept between requests, so an undo equals a fresh result. An appearance is not read. No mesh hierarchy exists.

`src/internal/ground-imprint/prepareGroundImprint.test.ts#separated prints retain only local extents and replay without contact callbacks` changes and restores the inputs. `src/space/AutoMovieGeometryGroundImprint.test.ts#invokes IContact.surface only during prepare, reuses prepared history with zero replay, and preserves edit/undo parity` compares edits and undo. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true
