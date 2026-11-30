# src/motion/IAutoMovieMotionHumanTrace.ts#IAutoMovieMotionHumanTrace.Path

## @evidence contracts/development/design.md#principled-representation

A closed union of the two path shapes the tracing tasks need, tagged by `type`: points visited in order cover writing, wiping and sawing, and a circle covers stirring, a circle that a list of points could only approximate.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two variants; another path shape is an additive variant.

# src/motion/IAutoMovieMotionHumanTrace.ts#IAutoMovieMotionHumanTrace.IPolyline

## @evidence contracts/development/design.md#principled-representation

A path through via points is fixed by the points in visiting order, in metres in the path's frame, so the same path follows a moving frame. A pen-up segment is points off the surface, with no separate flag.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag and the points.

# src/motion/IAutoMovieMotionHumanTrace.ts#IAutoMovieMotionHumanTrace.ICircle

## @evidence contracts/development/design.md#principled-representation

A circle in the frame's XZ plane about its origin is fixed by its radius and where it starts. The radius may be read from a site's aperture (a pot's rim), and the start defaults to the rim point nearest the performer, where a stir begins.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag, the radius and an optional start.

# src/motion/IAutoMovieMotionHumanTrace.ts#IAutoMovieMotionHumanTrace.IRadius

## @evidence contracts/development/design.md#principled-representation

A radius read from the prop names the site whose affordance aperture it halves, so a stir follows the pot it is authored on rather than a copied number.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The site and the single measure read from it.

# src/motion/IAutoMovieMotionHumanTrace.ts#IAutoMovieMotionHumanTrace.IAlong

## @evidence contracts/development/design.md#principled-representation

A traced stroke is the effector, the path, the frame it is read in at every second, the optional contact it holds, and the two phase instants that bound it. The timing comes from the phases, so the stroke fills its window and composes with the act's other parts.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases, the effector, the path, the frame, an optional contact and two instants.

# src/motion/IAutoMovieMotionHumanTrace.ts#IAutoMovieMotionHumanTrace.IStart

## @evidence contracts/development/design.md#principled-representation

Where a path starts is the path and its frame, the inputs that fix the first point an approach goal must reach before a trace stage.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The path and its frame.

# src/motion/IAutoMovieMotionHumanTrace.ts#IAutoMovieMotionHumanTrace.ILength

## @evidence contracts/development/design.md#principled-representation

How long a path takes is the path, its frame and the pace. The pace is required, because a pen writing and a cloth wiping trace at speeds an order of magnitude apart, so each law states its own cited pace.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The path, its frame and one pace in metres per second.
