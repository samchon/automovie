# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.Orientation

## @evidence contracts/development/design.md#principled-representation

A closed union of the two ways a held prop turns while carried: with the hand, or kept level in the world with its yaw free. No other orientation rule exists to state.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The carry, give and move commands read it; the upright case serves a cup or a tray kept level while the arm moves.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.Destination

## @evidence contracts/development/design.md#principled-representation

A tagged union of the three places custody can end at, a rest, a wear and a mount, each with only the fields its kind needs, so no destination mixes a bone with a socket.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The place and demands commands read the same value, so a placement and the look-ahead it asks of the earlier grip cannot disagree.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IRest

## @evidence contracts/development/design.md#principled-representation

A rest is one frame target, read in world metres; the prop's frame is laid on it, so the frame's rotation is the resting attitude.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It reuses `IAutoMovieMotionFrameTarget`, the owner of every frame an action aims at, rather than a separate point and heading.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IWear

## @evidence contracts/development/design.md#principled-representation

A wear names a body region or a bone of a performer, the wearer being the target's entity, and an optional offset in that frame; without the offset the prop stays where the hand lays it, a state the owner resolves at the placement.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The region form serves a law that names where on a partner an item goes; the bone form serves an authored offset on a known bone. Both lower to the plan's existing wear record.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IMount

## @evidence contracts/development/design.md#principled-representation

A mount names the receiving entity and its socket; the prop then rides that socket as the receiver's joints pose it.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It lowers to the plan's existing mount record; the held prop's own socket is the place command's `via`, not part of the destination.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IBond

## @evidence contracts/development/design.md#principled-representation

A bond is a tie's far end and its slack in metres; the owner refuses any far end but a performer's bone, the one the performance keeps.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It serves a restraint or a lanyard on a worn prop and lowers to the wear record's link.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.ICustody

## @evidence contracts/development/design.md#principled-representation

The holder, the hand, the prop's frame in the hand's grip frame and the second the hold began: the whole of a hold as the held-object rule states it.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The held query returns it so a law picks the holding hand from the entry state instead of asking its caller.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IHeld

## @evidence contracts/development/design.md#principled-representation

The prop and the second, in seconds since the action's start, that custody is read at.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It is `held`'s input and carries nothing else.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IMass

## @evidence contracts/development/design.md#principled-representation

The prop and a fallback in kilograms; the prop's model mass wins, then the fallback, then the owner's stated default.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It lets a law scale a load-dependent default, such as the hand-over's shared hold, without reading prop bodies itself.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.ICarry

## @evidence contracts/development/design.md#principled-representation

The phases, the window as two of their instants, the prop, the holding hands and the orientation; the owner refuses a hand that does not hold the prop.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It serves a body that moves while its hands keep a prop; moving the prop itself is `IMove`.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IPlace

## @evidence contracts/development/design.md#principled-representation

The destination, the hand, the instants on the act's phases, the straight setback and retreat in metres along an approach in the destination's frame, the recourse ladder and the placement's freedom; a bond on a destination that is not a wear is refused by the owner.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Each option serves a placement the handling laws make: a socket mount by `via`, a hat round its crown by `freedom`, a set-down's last stretch by `setback`, a low surface by `recourse`.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IGive

## @evidence contracts/development/design.md#principled-representation

The giving hand, the shared meeting both roles read, the outcome as an input and the stages after; the owner refuses a release earlier than the receiver's grip plus the overlap.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It reuses the hand-over's existing outcome vocabulary and the meeting owner's shared record, so giver and receiver cannot disagree on where they meet.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IReceive

## @evidence contracts/development/design.md#principled-representation

The receiving hand, the prop's site it grips, the shared meeting, the outcome and the stages after; a prop handed over needs its site, which the owner refuses when absent.

## @evidence contracts/development/design.md#minimal-and-owned-surface

A missing prop is a mimed pass, the only use without custody; the carrying posture after the take is a stage, not a field.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IKey

## @evidence contracts/development/design.md#principled-representation

One authored pose of the prop in the path's frame at an instant of the act's phases.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It reuses `IAutoMovieRigidTransform` for the pose and the phases' instants for the time.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.ISupport

## @evidence contracts/development/design.md#principled-representation

The supporting hand, the prop's live site it holds, the freedom it keeps there and the instants it joins and leaves; both instants default to the path's first key and past the action.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It serves a long tool's lead hand sliding on the shaft and a hand that joins a mug's other grip and leaves again; the freedom is the author's statement, which an affordance cannot always give.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IMove

## @evidence contracts/development/design.md#principled-representation

The prop's poses as keys in one frame target, the lead hand that holds it rigidly, an optional support and the orientation; an empty path is refused by the owner.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It serves acts whose prop pose is what the author states (a swung tool, an infant laid in a hold), which neither a carry nor a reach expresses.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IRegrip

## @evidence contracts/development/design.md#principled-representation

The prop, the hand, the window as two instants and the move as a tagged union, so each kind carries only what it needs.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It serves in-hand changes without a set-down; a pass to another performer is `IGive`.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.RegripMove

## @evidence contracts/development/design.md#principled-representation

A closed union of the four in-hand moves, tagged by `type`, replacing a string with fields that would apply to only some kinds.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Each variant serves a scene the vocabulary performs: a key turned, a pen regripped, a coin rolled, a fork passed.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IRegripTwist

## @evidence contracts/development/design.md#principled-representation

The prop's axis site and an angle in degrees, right-handed about the site's +X; the owner refuses a turn beyond the forearm's arc.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The axis is a site of the prop, so the turn follows the prop's own geometry rather than a world axis.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IRegripShift

## @evidence contracts/development/design.md#principled-representation

The prop's site the hand ends holding; the owner refuses a site of another entity.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It reuses `IAutoMovieMotionFrameTarget.ISite` for the site.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IRegripRoll

## @evidence contracts/development/design.md#principled-representation

The prop's round site, whose declared radius gives the turn per distance rolled; a site without a radius is refused by the owner.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It reuses the site type and the affordance's own radius rather than a separate radius field.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IRegripPass

## @evidence contracts/development/design.md#principled-representation

The site the other hand grips and an optional turn in degrees about its +X; the owner refuses a site the giving hand holds, an occupied receiving hand and an overlap outlasting the act.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It serves the pass between one performer's hands, which needs no meeting; between two performers the pass is `IGive` and `IReceive`.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.Aim

## @evidence contracts/development/design.md#principled-representation

A closed union of where a launched prop goes, so the aim is always stated and never depends on another field.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Each variant serves a launch the vocabulary makes: a pass led to a runner, a shot by its angle, a stated push, a dribble.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IAimAt

## @evidence contracts/development/design.md#principled-representation

A frame target read at the arrival second, a flight time in seconds more than 0, which the owner refuses otherwise, and a tolerance in metres within which the arrival scatters.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Reading the target at arrival leads a moving receiver without a separate prediction field.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IAimAngle

## @evidence contracts/development/design.md#principled-representation

A frame target read at the release second, a release angle in degrees above the horizontal and a tolerance in metres; the owner refuses an angle at which no speed reaches the target.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It serves a shot given by its release angle, the form coaching sources state.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IAimVelocity

## @evidence contracts/development/design.md#principled-representation

The release velocity in world metres per second, recorded as given.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It serves a law that computes or states the release itself, such as a measured push.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IRebound

## @evidence contracts/development/design.md#principled-representation

The instant the releasing hand takes the prop back, on the act's phases, and the surface it bounces on; the owner refuses a return not after the release and a prop without restitution.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It serves a dribble; the bounce reads the prop's own restitution rather than a separate coefficient.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.ITool

## @evidence contracts/development/design.md#principled-representation

The prop, the holding hand and its working sites: the tip, the line's other end and an edge, each a site the owner checks against the prop.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It lowers to the plan's existing `IAutoMovieMotionWieldedTool` record, which later actions already read.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.ILaunch

## @evidence contracts/development/design.md#principled-representation

The phases, the prop, the releasing hands, the release instant and the aim; the release point and velocity are resolved on the composed posture, not stated.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries no catcher: a catch is the receiving grip's capture of the launch record, so the throw and the catch stay in their own owners.

# src/motion/IAutoMovieMotionHumanCustody.ts#IAutoMovieMotionHumanCustody.IDemands

## @evidence contracts/development/design.md#principled-representation

The prop, the placing hand, the destination and the prop's own socket, the same values the placement reads.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It lets a placing law's `demands` share one destination with its `place`, so the look-ahead and the placement cannot drift.
