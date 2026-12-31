# src/templates/expression/reaction/AutoMovieMotionReaction.ts#AutoMovieMotionReaction.give

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Hips and trunk give way in one `AutoMovieMotionPassage.course` over feet that stay. Joints and face are one `AutoMovieMotionPosture.play`, and hands that rise are `AutoMovieMotionSign.give`.

A named reaction is a row of authored shares: how far the hips go, how much they sink and how the trunk leans. The strength and the direction are authored factors, and `sum` declares their product with each share for the staging reader. No push is read, and no force becomes a distance.

`given`, `leaves` and `stands` count authored durations, and the hands and the face name these beats. An absent recovery takes the time in the row. Without hands or joints in the row those calls are left out.

In `src/templates/expression/reaction/AutoMovieMotionReaction.test.ts`, "giving way scales the hip shift, sink and signed lean together without scaling the angular allowance" fails if a share misses the strength or the direction. "giving way uses the authored stand and changes each duration independently" fails if a stated duration changes another one. The cases "give keeps recovery on one clock with …" fail if the hands and the hips recover by different moments.

- satisfied: true

# src/templates/expression/reaction/AutoMovieMotionReaction.ts#AutoMovieMotionReaction.stagger

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Losing the balance and catching it with steps is one `AutoMovieMotionPassage.course`. Which foot steps, how far and until which beat it stands are authored for every step.

The loop keeps the last authored distance of each foot. The middle of a swing is then declared as half of that distance plus half of the next one, in leg lengths along the authored way. It reads no earlier landing and picks no foot.

Each support begins at `caught0` and so on and ends at the authored `until`. A foot that leaves in the beat in which it lands gets a place and no contact. The first tip is an authored share of the first step, and `sharedNumber` gives that share one name for both ground axes. The body is balanced only before `still` and after `stands`, so the fall in between is left to the compiler.

In `src/templates/expression/reaction/AutoMovieMotionReaction.test.ts`, "a stagger reads each of %i step sides once even on consecutive hops" fails if a swing takes its middle from anything but the last authored distance of that foot. "the stagger tips from the standing mass by a share of the first catch alone" fails if a later step changes the tip. "a stagger keeps a foot on the ground as long as its release says, even through its own step" fails if a contradicting release is corrected here and the compiler does not report it.

- satisfied: true

# src/templates/expression/reaction/AutoMovieMotionReaction.ts#AutoMovieMotionReaction.fall

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A fall is one `AutoMovieMotionPassage.course`. The authored side selects one of two rows of beats: `seated`, `rolls` and `supine`, or `kneels`, `braced` and `prone`.

`floorWays` names what lies on the ground at each beat, such as the seat, the back, a knee or a palm, by sites of the rig and shares of the leg. A contact lasts from the beat at which the part comes down to one that the row names, or stays open.

Durations are authored, and so are the lean of the roll, the leans, bends and places of kneeling and bracing, and the distance to the seat. The sitting and the lying pose are fixed values of `floorWays`. The compiler decides how the body gets from one beat to the next, and no impact is computed.

In `src/templates/expression/reaction/AutoMovieMotionReaction.test.ts`, "a fall onto the back lays down the seat, the lower back and the upper back in turn" and "a fall onto the front goes over the knees and the palms" read what lies on the ground at each beat. They fail if a part comes down or leaves at another beat. "a back fall keeps the stated seat throughout the roll and changes the intermediate lean alone" and "front fall bends belong to their own beat and the palms spread to opposite sides" fail if an authored value reaches the wrong beat.

- satisfied: true
