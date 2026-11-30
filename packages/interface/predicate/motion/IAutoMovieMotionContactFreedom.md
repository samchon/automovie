# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states what a freedom frees in the author's terms, when to declare one and which variant fits which contact shape, the nearest alternative (the goal's family for discrete choices), the frame and unit of every direction and angle, how every reader reads it (the swing left after the free twist, Dobrowolski 2015), how a bound is held, that it refuses nothing itself, that skill and seed do not change it, and the reading when absent: the goal's rotation is then weighed against the arm's comfort, while any declared freedom holds every turn it does not free exactly.

## @evidence contracts/development/design.md#principled-representation

A tagged union of named variants, one per contact geometry a hand or foot holds (fixed, ball, round bar, hook, flat face, wheel rim, sloped line, moving run), each carrying only the directions and bounds its geometry frees. The literal `type` discriminates them, so a reader switches exhaustively and no variant carries a field another needs.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The type reuses `IAutoMovieVector3` and `IAutoMovieMotionFrameTarget` and adds only the eight variants and their three bound records. Reading belongs to the motions package's one reader (`HumanContactFreedom`); deriving a freedom from an affordance, and resolving a moving run to a bar at each second, belong to the grip owner. The goal holds it as `IAutoMovieHumanLimbGoal.freedom`.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.IFixed

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the whole frame is held exactly, names the contacts that hold so, and when to declare it: where the hand must keep the goal's rotation, which an absent freedom only weighs.

## @evidence contracts/development/design.md#principled-representation

The variant carries only its discriminant: a held frame frees nothing to describe.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It adds no field beyond `type`. It differs from an absent freedom only in making the hold exact, so it is the one way a law asks for a clamped frame.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.IFixed.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the held-frame variant.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ISphere

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the palm's normal is held through the ball's centre, the twist about it is free, and with `round` the contact moves round the ball within the band, the normal following through the centre.

## @evidence contracts/development/design.md#principled-representation

The palm's normal is the one direction a ball constrains; the optional `round` adds the contact's motion round the centre only when a law allows it, so the twist-only case has no unused radius.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It holds one direction and an optional `IRound`; the ball's own geometry stays with the prop.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ISphere.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the ball variant.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ISphere.normal

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the palm's outward normal toward the ball; the type comment fixes its frame and unit length.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ISphere.round

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it names the ball the contact may move round, and that the contact is held at its site when absent.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.IRound

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it bounds how far round a ball a palm's contact moves from its site.

## @evidence contracts/development/design.md#principled-representation

The centre-to-contact distance and the largest turn about the centre fix the contact's sphere and its cap, which is all a reader needs to move the site and clamp the swing.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two numbers; the band's derivation from the palm's breadth belongs to the law that declares it.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.IRound.radius

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit and states that it is the ball's radius plus the palm's stand-off, the distance from the centre to the site's contact.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.IRound.band

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit and states that it is the largest turn of the contact about the centre, the arc the palm's half breadth spans.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ICylinder

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the twist about the bar's axis is free, why (a wrapped round section grips alike at any roll), names examples, and that `slide` adds motion along the bar.

## @evidence contracts/development/design.md#principled-representation

The bar's axis is the one direction a round grip frees; the optional slide holds the bar's usable span only when a law declares it.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One direction and an optional `ISlide`; the bar's geometry stays with the prop and the affordance.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ICylinder.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the round-bar variant.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ICylinder.axis

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it is the bar's axis exactly as the closed grip holds it, not snapped to the socket's forward.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ICylinder.slide

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it bounds the slide along the axis, and that the contact is held at its site when absent.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ISlide

## @evidence contracts/development/common.md#meaningful-documentation

The comment states the unit and that it bounds a contact's slide along a bar from its site.

## @evidence contracts/development/design.md#principled-representation

Separate bounds against and along the axis let a site sit off the bar's middle.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two numbers; their derivation from an affordance's length belongs to the grip entry.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ISlide.back

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit, the direction (against the axis) and the lower bound 0.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ISlide.ahead

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit, the direction (along the axis) and the lower bound 0.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.IHook

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the bar's twist is free as a cylinder's and the bar's diagonal across the flexed fingers is free up to a bound, a turn about the palm's normal.

## @evidence contracts/development/design.md#principled-representation

A hook frees two turns, one unbounded and one bounded; naming both axes and the bound fixes them, and the reader takes the bar's twist first, then the diagonal.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two directions and one angle; the bound's source belongs to the law that declares the hook.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.IHook.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the hook variant.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.IHook.axis

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the bar's axis; the type comment fixes its frame and unit length.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.IHook.across

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the palm's outward normal and states that the diagonal turns about it.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.IHook.diagonal

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit and states that it bounds the diagonal either way from the site's.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ISlab

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the spin about the plane's normal is free within `turn`, names examples, that the contact stays on the site, and the alternative (a sphere) for a curved surface.

## @evidence contracts/development/design.md#principled-representation

The plane's normal is the one direction a flat face frees; an optional bound covers a face that may turn only so far.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One direction and an optional `ITurn`; the face's slide on the plane stays the site's region.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ISlab.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the flat-face variant.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ISlab.normal

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the face's outward normal at the contact; the type comment fixes its frame and unit length.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ISlab.turn

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit, states the bounds are from the site's turn and right-handed about the normal, and that the face turns the whole way round when absent.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ISlab.bias

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit, the range (within `turn`), states that it only orders the fit's search and frees or holds nothing, gives an example (a foot heel down on a pedal), and the default 0.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.IRing

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the hand rolls about the rim and may go round the wheel's centre within `arc`, where the centre lies, examples, and the alternative (a cylinder about the rim's tangent) for a hand that keeps its place.

## @evidence contracts/development/design.md#principled-representation

The wheel's axis, the direction to its centre and the radius fix the circle the contact moves on; the optional arc bounds it only when a law declares one.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two directions, one length and an optional `ITurn`; the wheel's geometry stays with the prop.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.IRing.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the wheel-rim variant.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.IRing.axis

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the wheel's axis of revolution; the type comment fixes its frame and unit length.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.IRing.inward

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it points from the contact to the centre, across the axis.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.IRing.radius

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit, the sign and that it is the rim's radius at the contact.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.IRing.arc

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit, that it is read right-handed about the axis from the site, and that the hand goes the whole way round when absent.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ICone

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the tool's line may slope within the cone and turn about itself, examples, that the contact stays on the site, and the alternative (a cylinder) for a line held exactly.

## @evidence contracts/development/design.md#principled-representation

The site's line and a least and greatest angle from it fix a cone, possibly hollow, that a reader clamps the line into.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One direction and two angles.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ICone.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the sloped-line variant.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ICone.axis

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the site's line as the cone's axis and that the contact lies on it.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ICone.from

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit and the lower bound 0.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ICone.to

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit and the range, from `from` to 180.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.IPath

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the hand rolls about a moving run and slides along it, how the grip resolves it at each second to a cylinder with a slide in closed form so no planner reads it, examples, and the alternative (a cylinder) for a fixed bar.

## @evidence contracts/development/design.md#principled-representation

A frame target read at every second and a usable length fix a run that moves with its owner; the resolved cylinder is derived per second, never stored.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One frame target and one length; reading the frame belongs to the frame owner and the resolution to the grip owner.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.IPath.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of the moving-run variant.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.IPath.along

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the frame is read at every second, its origin is the run's middle and its +X the run's direction, as an affordance's.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.IPath.length

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit, the sign, and that it is centred on the frame's origin, half either way.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ITurn

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that it bounds a free turn about an axis from the site's, in degrees.

## @evidence contracts/development/design.md#principled-representation

A least and a greatest turn bound an interval that need not be symmetric about the site's turn.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two numbers, read by the one reader that clamps the twist.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ITurn.from

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the least turn, its unit and its lower bound -180.

# src/motion/IAutoMovieMotionContactFreedom.ts#IAutoMovieMotionContactFreedom.ITurn.to

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the greatest turn, its unit and that it is at least `from`.
