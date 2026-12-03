# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IThread

## @evidence contracts/development/common.md#meaningful-documentation

The limb and the named garment opening share an action clock. A rigid pass may name an entry handle in `held`. An indexed sleeve, trouser leg, glove or sock takes its posed opening in `material` and uses the holder already placed there.

## @evidence contracts/development/design.md#principled-representation

The command checks the clock and admits the requested garment openings. A material sleeve takes a free arm. A material trouser course needs a seated foot, distinct waist and cuff rims, and a clear passage in the supplied cloth. A glove takes a free hand from standing into one closed fabric chamber. It measures the named cuff at the crossing cue and checks the posed palm, digits and forearm at material-step endpoints and midpoints. It bounds the indexed faces over each linear interval. A sock admits the seated foot through its separately held cuff. It checks the toe crossing at `opening` and the whole foot's placement within the chamber from `clear`.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Rigid and indexed passes share cues and the garment identity. An indexed sleeve supplies a rim reader. Trousers, gloves and socks supply the single indexed fabric reader used for their walls and named rims.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IThreadMaterial

## @evidence contracts/development/common.md#meaningful-documentation

`ready` names an action-clock cue. `end` and `read` use the prior film clock. The read gives ordered world-space points in metres.

## @evidence contracts/development/design.md#principled-representation

The prior solve includes its holder. The arm the new action moves does not drive those material observations.

## @evidence contracts/development/design.md#minimal-and-owned-surface

`Performance.softRim` already gives the cycle. The named indexed cloth supplies its step duration.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IThreadTrouserMaterial

## @evidence contracts/development/common.md#meaningful-documentation

The approach and two openings use the same action clock. The end of the prior solve uses film seconds.

## @evidence contracts/development/design.md#principled-representation

The recorded cloth trajectory places the two openings and the wall that joins them. The holder is already present in that solve.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The caller names the cuff course, and preparation uses that course's single cloth reader to obtain both rings and the fabric.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IThreadTrouser

## @evidence contracts/development/common.md#meaningful-documentation

`cuff` names the second opening. `crossing` names its cue on the action clock. `particles` reads the prior film clock in world metres.

## @evidence contracts/development/design.md#principled-representation

The waistband and cuff are read from the same indexed surface. The action checks their order and tests the projected cloth walls before fitting the leg.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The reader comes directly from `Performance.soft`. The main thread input still names the waistband, garment, leg and action clock.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IThreadOpening

## @evidence contracts/development/common.md#meaningful-documentation

The centre and clearance are in world metres. The unit normal follows the material cycle's winding. The clearance is the radius of an inscribed disk about the projected centroid.

## @evidence contracts/development/design.md#principled-representation

`Reach.measureThreadOpening` computes the three fields from the same admitted planar projection. It refuses collapsed, folded and self-crossing cycles and centroids outside the aperture.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The result supplies the passage centre, direction and radial limit. It borrows no vertex array, solver state or body pose.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IThreadGloveMaterial

## @evidence contracts/development/common.md#meaningful-documentation

`ready` is the action cue at which the free hand waits outside the cuff. `end` is the last second of the prior film solve. `glove` supplies that solve's material reader.

## @evidence contracts/development/design.md#principled-representation

The glove, sleeve and trouser input branches each select a separate preparation. Glove preparation admits only a free hand on a floor-supported base, with the cuff borne by another performer in the prior solve and adequate room in the cuff and chamber.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The shared thread input already names the limb, glove, cuff and crossing cues. The glove variant adds the time span and material of the prior cloth solve.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IThreadGlove

## @evidence contracts/development/common.md#meaningful-documentation

`particles` reads the prepared glove in indexed particle order as packed world metres at film seconds. It interpolates linearly between fixed-step film times. `stalls` selects five individual finger passages when the author needs them.

## @evidence contracts/development/design.md#principled-representation

The named cuff lies on the same indexed shell as the palm chamber. Preparation requires one connected shell with one open rim, an independently held cuff point and room for the posed hand. An oriented interior loop selects the patch of a named stall without describing a second mesh.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The published `Performance.soft` reader supplies the cuff, chamber and stalls together. The optional loops identify only the particle indices that separate the chambers. The body supplies its own dimensions and digit solids.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IThreadGloveStalls

## @evidence contracts/development/common.md#meaningful-documentation

Each finger has an entrance loop of particle indices, wound along the enclosed stall's faces. The distal solid is in that stall from the clear cue.

## @evidence contracts/development/design.md#principled-representation

A named record pairs each anatomical digit with exactly one loop for either hand. The loop separates a closed-ended patch of the glove's original cloth rather than specifying new geometry.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The record supplies only the topology needed to associate the fitted body with the existing cloth. Depth, interior and clearance are derived in preparation from the prior material positions.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IThreadSockMaterial

## @evidence contracts/development/common.md#meaningful-documentation

`ready` names the action instant at which the foot lies outside the cuff. `end` gives the last film second of the independent cloth solve, and `sock` supplies its particle reader.

## @evidence contracts/development/design.md#principled-representation

The branch admits stationary seated entry with the other leg planted and checks the prior solve's span before planning. It uses the actual held cuff and its closed chamber to admit the displayed passage.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The shared thread contract already names the garment, cuff, leg and cues. This branch adds the approach cue and prior material reader with its span.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IThreadSock

## @evidence contracts/development/common.md#meaningful-documentation

`particles` returns indexed positions in packed world metres at film seconds from the separate holder's solve.

## @evidence contracts/development/design.md#principled-representation

The single cloth domain contributes its unique cuff, the surfaces of the chamber and the particle pinned to the holder. Preparation rejects bindings and colliders driven by the wearer.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The existing `Performance.soft` reader supplies the cuff and the enclosing surfaces. Reach obtains the fit dimensions from the wearer's physical shapes.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IOpenPalmReturn

## @evidence contracts/development/common.md#meaningful-documentation

The frame is the world target for the selected palm. `time` and `holdEnd` use the action's phases. The movement returns to the entry hand at the action's end.

## @evidence contracts/development/design.md#principled-representation

The frame and hand choose one effector goal. The open-palm preparation fits that goal and sequences the approach, hold and return on the same clock.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The command takes shared phases and a world transform. It derives the pose and return from the existing action context.

# src/motion/IAutoMovieMotionHumanReach.ts#IAutoMovieMotionHumanReach.IKeep

## @evidence contracts/development/common.md#meaningful-documentation

The optional partner names the region the hand touches during the hold. Other subjects name additional obstacles to clear.

## @evidence contracts/development/design.md#principled-representation

The planner keeps the authored point on the hand, reads the partner's posed colliders across the trajectory, and applies the contact allowance to the region during the hold.
