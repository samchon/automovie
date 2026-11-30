# src/motion/IAutoMovieMotionHumanBearing.ts#IAutoMovieMotionHumanBearing.IBear

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its part in one bearing: the body part or held prop's point that bears, the surface it bears on, the act's phases, the instant it starts bearing, the instant it lets go or none to bear past the action, and the supports it takes over once it bears.

## @evidence contracts/development/design.md#principled-representation

One bearing is one effector on one frame target over a window of phase instants, the same goal and window shape every authoring command takes. That lets a seat, a back against a wall, a knee on the floor and a cane's tip share one record, and lets the ledger claim an entity's site through the target alone.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Only what a law must decide is a field. The limb's path, the palm's free turn and the claim's role follow from the effector, and the window's end and the replaced supports default to bearing past the action and releasing nothing, so a plain seat names only its effector, target, phases and opening instant.

# src/motion/IAutoMovieMotionHumanBearing.ts#IAutoMovieMotionHumanBearing.ICompress

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its part in a chest's yield: the act's phases, the performer's own chest site with its outward +Y, the partner's pressing contact read live, the deepest yield in metres, and the window.

## @evidence contracts/development/design.md#principled-representation

The yield is the contact's penetration along the site's inward normal, so the casualty reads the rescuer and no law writes a depth curve. It is the posture's `compression`, not a spine angle, because in CPR only the chest wall moves.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two frame targets, one depth and two instants; the limit is the defaults table's, not a field.

# src/motion/IAutoMovieMotionHumanBearing.ts#IAutoMovieMotionHumanBearing.CoupleRole

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the three roles of a body borne on others: the first bearer, the borne body and a second helper on the other side.

## @evidence contracts/development/design.md#principled-representation

A closed literal union lets every role's law name itself, so each performer's plan of one coupling is told apart without a separate law per role.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The three roles are the casts the solver can balance: one bearer, or two side by side; a third bearer has no solve and no role.

# src/motion/IAutoMovieMotionHumanBearing.ts#IAutoMovieMotionHumanBearing.ICouple

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its role in one coupling: the role performed, the cast, the keys, the extra load, the phases and the four instants that bound the lift, the ride and the set-down, and how the body is set down.

## @evidence contracts/development/design.md#principled-representation

The window is named by phase instants like every other authoring prop, generic over the act's own instants, so both roles of a carry share one clock by stating the same names.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The optional instants and the set-down way default to a bare ride on the feet, so a law adds the lift, the set-down or a lowering only by naming it.

# src/motion/IAutoMovieMotionHumanBearing.ts#IAutoMovieMotionHumanBearing.ICouplePartners

## @evidence contracts/development/common.md#meaningful-documentation

The comment names each role's performer and states that a second helper exists only for a body walked between two.

## @evidence contracts/development/design.md#principled-representation

The cast is keyed by role rather than listed, so every role's law states the same record and the meeting resolves each subject without an order.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Only subject ids are carried; bodies and postures are read from the performance.

# src/motion/IAutoMovieMotionHumanBearing.ts#IAutoMovieMotionHumanBearing.ICoupleKey

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its unit and frame: the resting regions, the turn and tip in degrees, the legs' and arms' joint angles in degrees, the holds and their nearer fallbacks, the clinging wrists, a drag's floor contact and a lift's rise in arm lengths.

## @evidence contracts/development/design.md#principled-representation

The key is a table posture plus the contacts it must keep, so the solve changes only the borne legs and a lone bearer's stance and every carry is data rather than code.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Arms are stated only where a doctrine places them before any hold is fitted, such as the fireman's carry's arm hanging before the bearer's chest; an arm left absent hangs at clinical zero. The resting regions may be left out only by a hand seat, whose body rests on its locked hands and touches neither trunk; a key with neither resting regions nor a locked hand is refused, so every key still names a support.

# src/motion/IAutoMovieMotionHumanBearing.ts#IAutoMovieMotionHumanBearing.ICoupleHold

## @evidence contracts/development/common.md#meaningful-documentation

The comment states what the hand grips, where it waits on the bearer's own body when nothing is borne, and its optional finger direction and shape.

## @evidence contracts/development/design.md#principled-representation

The gripped region and the waiting place are separate fields, so the same hold reads correctly both coupled and alone.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Finger direction and shape are optional and default to the region's own and the hand's own.

# src/motion/IAutoMovieMotionHumanBearing.ts#IAutoMovieMotionHumanBearing.ICouplePlace

## @evidence contracts/development/common.md#meaningful-documentation

The comment names the bearer's own region and the wrist's offset from it.

## @evidence contracts/development/design.md#principled-representation

The offset is measured from a body region, so the place scales with the bearer's build.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It holds one region and one offset.

# src/motion/IAutoMovieMotionHumanBearing.ts#IAutoMovieMotionHumanBearing.ICoupleOffset

## @evidence contracts/development/common.md#meaningful-documentation

Each axis states its direction in the bearer's horizontal frame, in arm lengths.

## @evidence contracts/development/design.md#principled-representation

Arm lengths make one table fit any stature, and the hand's own side keeps the left and right holds mirror images.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Three numbers and no rotation: the hand's attitude comes from the grip, not the offset.

# src/motion/IAutoMovieMotionHumanBearing.ts#IAutoMovieMotionHumanBearing.ICoupleGrip

## @evidence contracts/development/common.md#meaningful-documentation

The comment states the three things a bearer's hand can hold, the borne body, the other bearer or its own other wrist, and quotes the two-hand and four-hand seats of MD0001.

## @evidence contracts/development/design.md#principled-representation

A tagged union keeps a clasp between bearers inside the one coupling that solves all bodies together, so no two plans read each other live.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Each variant carries one region; the bearer variant adds its role, and the two locking variants an optional meeting region.

# src/motion/IAutoMovieMotionHumanBearing.ts#IAutoMovieMotionHumanBearing.IBorneGrip

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the hand holds a region of the borne body.

## @evidence contracts/development/design.md#principled-representation

The tag discriminates the union without inspecting the region.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It holds the tag and one region.

# src/motion/IAutoMovieMotionHumanBearing.ts#IAutoMovieMotionHumanBearing.IBearerGrip

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the hand holds the other bearer's wrist or forearm for as long as the coupling holds, and where a clasp closes: under a named borne region, or at the other bearer's region as it stands.

## @evidence contracts/development/design.md#principled-representation

The other bearer is named by role, never by subject, so the key stays a property of the carry and not of a cast. The meeting region comes from the key, so both bearers' hands meet at one point without either reading the other live.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It holds the tag, the role, one region and an optional meeting region.

# src/motion/IAutoMovieMotionHumanBearing.ts#IAutoMovieMotionHumanBearing.IOwnGrip

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the hand holds the bearer's own other wrist or forearm, as each bearer of a four-hand seat does, and never the hand's own wrist.

## @evidence contracts/development/design.md#principled-representation

A self grip is its own variant, so it opens a window on the bearer's own body and no contact on another performer, and the humanoid region type admits a later seat that grips the forearm.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It holds the tag, one region and an optional meeting region, the same shape as a clasp less the role.

# src/motion/IAutoMovieMotionHumanBearing.ts#IAutoMovieMotionHumanBearing.ICoupleDown

## @evidence contracts/development/common.md#meaningful-documentation

The comment states the two ways a borne body is set down and cites the assisted lowering of a falling person.

## @evidence contracts/development/design.md#principled-representation

A tagged union lets a lying side be stated only on a lying set-down.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Standing carries no field; lying carries only its side.

# src/motion/IAutoMovieMotionHumanBearing.ts#IAutoMovieMotionHumanBearing.IDownStand

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the body is set down on its feet in its own entry posture.

## @evidence contracts/development/design.md#principled-representation

The entry posture is the person's own, so no stance is invented for the set-down.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It holds only the tag.

# src/motion/IAutoMovieMotionHumanBearing.ts#IAutoMovieMotionHumanBearing.IDownLie

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the body is laid on the floor, that the act then ends on a lying base the next action enters from, and names the side, supine when absent.

## @evidence contracts/development/design.md#principled-representation

The side is a closed union of the four lying sides a body can rest on.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It holds the tag and an optional side.
