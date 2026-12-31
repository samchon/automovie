# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.hold

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares that frame `b` meets frame `a` and stays with it. The author gives both frames, the arrival, the stay, the held directions, the load and the stance of the body. One public relation `holds` runs from `contact` to `end`. The compiler resolves which side gives way and which joints move.

`meets` names `contact` after `begin`, or at it when no arrival is stated, and `end` after `contact` for a finite stay. `joined` copies every field of the join. `approached` adds `from: begin` and a transition of zero seconds before the author's own edge, so both apply only where the edge states nothing. `leading` gives the bases of the stance their interval by reference to the same instants.

The bearings of the stance come from `borne`. An end that stands `on` something becomes a relation, and one that `stays` is kept at its own place at `begin` by reference. The kinds for an end that is lifted or stated elsewhere declare nothing here, because their types say exactly that.

`rest` and the templates for workouts, carrying and handling call this function. `AutoMovieMotionContact.test.ts` reads every relation field, a frame beyond reach and a stance with a shifted reference at an absent, a literal and a derived arrival of zero. It has not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.rest

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares two sites that touch face to face, such as a palm on a table. It passes its input to `hold` with one change: `b` is wrapped by `facing`. That is a public `offset` frame with a fixed half turn about the upright, and it states that the normals of the two sites oppose each other.

The half turn follows from the meaning of a site and depends on no body, distance or pose. The original frame stays inside the offset by reference, so a moving site is still followed by the compiler. Clocks, relation, stance and bearings are those of `hold`, which this file answers above. Nothing is read, compared or dropped on the way.

`Juggling`, `Sign`, `Collaboration`, `Social` and `Touch` rest parts on each other with it. The facing sites, the stance, and a shifted stance that leaves the two sites where they are and is told as missed are cases in `AutoMovieMotionContact.test.ts`. They have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.bear

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares the ends on which a body stands, sits or hangs, together with the bodies kept in balance and the pose. Every end is one relation from `contact` to `end`, in the order of the author. How the load divides among them is the compiler's to solve.

The parts come from `supported`, shared with `Passage.ride` and called here without a carrier. It faces each second site, copies the join and adds an approach from `begin` only when `arrives` is stated. `balancing` declares the public `support` measure with a least margin of zero for the named bodies, and declares nothing for an empty list. The pose passes through `stood` as bases and wishes with the author's numbers.

No end is added, sorted or taken away, and no centre of mass or force is read. `Carrying`, `Handling`, `Seat`, `Stance.still` and `Dance` state their standing contacts with it. The two declaration sizes, the moving deck and a shifted root over feet that stay are cases in `AutoMovieMotionContact.test.ts`. They have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.handOver

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a thing that passes from one hold to another. The author gives both joins, the arrival of the receiver, the time for which both hold, the later stay, an optional place of the thing and the stance. The relation `given` lasts from `begin` to `parts`, and `taken` from `contact` to `end`.

`contact` counts from `begin` and `parts` from `contact` through `follows`, so the overlap is a stated time between two named events. With an overlap of zero both edges name the same moment. The handover then rests on that shared instant, and no helper checks for a gap. A null giver leaves out the first relation, as its type allows for a thing that lies somewhere.

`place` becomes one frame goal at `contact` with the authored target, hold and tolerance. The stance uses the helpers of `hold`. `Exchange`, `Handling` and `FingerActs` compose it. The receiver out of reach, the two changes of support and the transfer at a literal and at a derived overlap of zero are cases in `AutoMovieMotionContact.test.ts`. They have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.slide

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a frame that moves over a surface while it touches. The author states the held directions, the points of the way in the axes of the surface, the pace, the arrival and the duration. The result is the relation `touches` and a public `path` between the same two frames over the same interval.

`led` copies points, attitude, rounding and pace into the path without reading them. The two frames are named by `sharedFrame`, so a surface that is shifted by a draw has the same place in the relation and in the path. `contact` and `end` come from `meets`, and the approach from `begin` stands before the author's own edge. The relation, the moments and the stance are those of the local `wandering`, shared with `trace`.

A way that leaves the surface, or that a hold forbids, still reaches the compiler as two statements that disagree. `Carrying`, `FingerActs`, `HeldTool`, `Face` and `Touch` use it for strokes and wipes. The two Contact suites cover the ordinary, rounded and missed ways, and a displaced stance that gives way to the slide. They have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.trace

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a frame that goes over the surface of a site while it touches that site. The author states the site, the places on its surface, the attitude, the pace, the held directions, the arrival and the duration. The result is the relation `touches` and one public `path` with a `surface` course over the same interval.

The places pass into the course unread, with their `unit`, so a place in shares and a place in metres mean what `IAutoMovieSurfacePlace` says, and the compiler turns shares into metres for the surface that is there. No size of a body enters the builder. A missing site, a share in a direction without an end and a place outside the surface reach the compiler as declared. The moments, the relation and the stance come from the local `wandering`, shared with `slide`. `AutoMovieMotionContact.test.ts` traces tops of two widths by the same shares, the shares in reverse and a way in metres. That case has not run, and nothing here has been type-checked.

- satisfied: true

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.roll

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a surface that rolls on another without slipping. It is one public relation with `meet: "surfaces"` from `begin` to `end`, and a path of the rolling frame when the author gives one. The angle for a distance is not stated anywhere. The compiler derives it from the shape of the tread.

The directions of the author replace `OPEN_TURNS`, so a turn that is left out is open. This default is part of the outcome, because a held turn would stop the rolling. Without a way both frames pass through as given. With one, `sharedFrame` names them for the relation and the path. `lasts: null` leaves the interval open.

`Travel.go`, `Travel.follow` and `Travel.tow` declare one roll for each tread through this function. A recorded miss of 10.707 mm in the rolling follower concerns how Kinematics steps the relation, and it stays open there. The cut of a rolling way in `AutoMovieMotionContact.test.ts` has not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.press

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares one end that touches several sites in the order given, such as a finger on keys. The author states the time to each site, the time on it, the force, the held directions and the distance at which the end stands off before and after a touch. Each site has a relation from `contact` to `leave`, numbered by its index.

Each arrival counts from the release before it, or from `begin` for the first site. `end` is at the last release. The index only spells names. No site is searched for, and a site that lies too far away stays declared at its stated time.

One end, one hold, one force and one clearance serve all sites. `sharedFrame`, `sharedDirections`, `sharedScalar` and `sharedNumber` name their deferred parts so that all touches read the same draw. The inner `Map` of `sharedDirections` recognizes one instant object used on several axes and compares no value. With a single site the end, hold and force stay as given.

`Handling`, `Face` and the staged office and cannon cases call it. `AutoMovieMotionContact.test.ts` reads one drawn clearance and one drawn force at every site. That suite, `AutoMovieMotionContact.arms.test.ts` and `AutoMovieMotionContact.wires.test.ts` have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.drive

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a held control and the values through which its joint goes, such as a lever or a drawer. The relation `holds` keeps the hand on it. A public `keys` statement gives the coordinate each authored value at an instant that counts from the one before. How the hand travels with the control follows from the relation.

The control waits until the hand has arrived. For a literal arrival a `lock` runs from `begin` to `contact`. For a deferred one the lock carries the public condition `not after contact`, so the compiler still accepts an arrival that resolves to zero. A stated zero and an absent arrival need no wait and declare no lock.

`pace` and every value pass through unchanged, including a value beyond the range of the joint, which the compiler reports. The number of values only names the last instant from which `lasts` counts. `Shooting`, `Face`, `FingerActs` and `HeldTool` drive their controls with it. The hinge, the slider and a door whose handle is reached at a literal and at a derived arrival of zero are cases in `AutoMovieMotionContact.test.ts`. They have not run on this revision, and independent review is outstanding.

- satisfied: true
