# src/geometry/construction/AutoMovieConstructionSplitCompose.ts#AutoMovieConstructionSplitCompose.basis

## @evidence contracts/development/implementation.md#principled-implementation

The stations advance along `v x u` of a section's frame, so the signed product is the direction out of an end.

A degenerate frame returns null; no default axis is substituted.

## @evidence contracts/development/common.md#meaningful-documentation

States the axes and the null case.

## @evidence contracts/development/implementation.md#efficient-algorithms

Constant time.

Three normalizations.

Returns a fresh record.

# src/geometry/construction/AutoMovieConstructionSplitCompose.ts#AutoMovieConstructionSplitCompose.plane

## @evidence contracts/development/common.md#meaningful-documentation

Converts the declared plane's point from metres to kernel millimetres and returns its unit normal in tree coordinates. An absent frame selects tree coordinates directly. A zero normal is refused.

## @evidence contracts/development/implementation.md#principled-implementation

The named basis carries both the point and the direction. Only the point takes metre conversion and origin translation. Normalizing the carried direction preserves the kept half-space.

## @evidence contracts/development/implementation.md#efficient-algorithms

Uses a fixed number of three-dimensional operations and returns a fresh plane. Each split composes its planes before passing them to the cut solver.

# src/geometry/construction/AutoMovieConstructionSplitCompose.ts#AutoMovieConstructionSplitCompose.cut

## @evidence contracts/development/implementation.md#principled-implementation

Each plane is carried from its named frame into kernel coordinates and the rail is the child's skin on their common kept region (`AutoMovieConstructionSkinCut`).

A zero normal and every refusal of the cut are returned with the child's name.

## @evidence contracts/development/common.md#meaningful-documentation

States the inputs and the refusal.

## @evidence contracts/development/implementation.md#efficient-algorithms

The cut's own cost.

Frame, planes, then the cut.

Returns the caller-owned cut.

# src/geometry/construction/AutoMovieConstructionSplitCompose.ts#AutoMovieConstructionSplitCompose.derive

## @evidence contracts/development/implementation.md#principled-implementation

Sections, composition, the ring's crossings with each seam plane by sign change and bisection, then the offset wedge's cut of each child.

Refuses a section not admitted in the plane, every refusal of the composition, a seam plane that does not cross the ring twice, forks that do not nest and every refusal of a rail; no phase is authored or snapped. Two ring crossings between two of the ring's samples are not seen.

## @evidence contracts/development/common.md#meaningful-documentation

States each step and the refusals.

## @evidence contracts/development/implementation.md#efficient-algorithms

Each child has three cuts for its section, composition boundary and rail. Each seam scans the ring at eight samples per band column and bisects the crossing brackets.

Four steps in the order their results are needed.

Each seam plane serves its host forks and both neighbours' rails.

Returns the caller-owned record; the sections are released.
