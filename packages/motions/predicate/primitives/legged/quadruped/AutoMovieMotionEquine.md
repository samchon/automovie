# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.air

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A rear at the author's pitch with both fore hooves folded under the trunk, as displacements from their places. The body over the haunches is solved.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Pitch and tuck are the author's. The cited angles of pesade and levade are published as ranges beside the function and are not applied by it.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The played trunk has to hold 45 and 35 degrees, each fore hoof its authored tuck, and the hind hooves their places. On the smaller horse the pesade is refused with 6 mm left. The engine refuses it on a horse although a pose within the joints' ranges reaches the place; the case is red until the engine finds such a pose.

- satisfied: false

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.baulk

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The horse sinks over its haunches with the forelegs propped, hooves in place. The legs are solved.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Slope, drop and way back are three inputs of the author, passed as one key.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On two horses of unlike proportions the slope of 8 degrees, the way back of the shoulders, the straight line of it and four standing hooves are read from the played hold.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.bow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One foreleg reaches ahead and the other kneels for as long as the hold lasts. Trunk and hind legs follow.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The stretch is a distance from the resting hoof.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The stretched hoof has to be 0.3 m ahead, the other carpus near the ground, the trunk lowered and the hinds in place. The right side is the same rule with the other name and is not played.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.buck

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The body gathers and then bucks and stands by turns over the fore hooves.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Forehand down is a negative pitch, and the count is the author's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

At both bucks the trunk is 12 degrees down in front, between them it is level, the fore hooves stay and the hind hooves are off the ground.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.campOut

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Both hind hooves stand behind their place and the tail is up.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The same offset is given to both.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Each hind hoof has to stand 0.2 m behind its place, the fores in theirs, and the tail 40 degrees up.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.capriole

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Gathering, a flight with folded fores and kicking hinds, and a landing are three keys. The flight is stated by its time, not by its apex. The limbs in the air are stated by how far each joint closes, with the signs of a horse's straight forearm and cannons (`turnEquineLimb`). Both wait for the engine: a leap by its apex, and a hoof goal without a planted foot.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The flight's key lies at the middle of the hold. The author has to find the seconds of a leap from its height, a calculation the engine owes; the place carries the `@todo`.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On two horses all four hooves are off the ground at the middle, the trunk rises by the height that a flight of the hold's length has, the fore hooves fold back under the forearms, the hinds go back and the horse lands on its places.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.carry

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Neck and head are held at two angles.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Both are turns about the side axis as authored.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Neck and head are read at the hold and have to be turned by the authored 25 and 10 degrees back.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.courbette

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Leaps from the author's pitch are repeated, each going on by a length. The folded hinds in the air are stated by how far each joint closes (`turnEquineLimb`), because a hoof goal is refused while no foot is planted. Waits for the engine.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Pitch, length, count and fold are inputs. Nothing is derived from them here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The pitch in the air and on the ground, two flights with every hoof up, a landing 0.35 m on, fores that stay up between, and an end 0.7 m on are read.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.cowKick

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One hind hoof passes through a goal of the author, a place or a site, while three legs carry the horse. The limb is solved.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The goal is handed on, with no weight on that hoof.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The hoof has to be at its goal at the middle of the hold and be on its way back at the end of it, with the other three in place.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.fall

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The horse drops to a side, slides to the end of its trajectory, lies still and rises. When the slide ends is read from the trajectory. The trunk does not rest on the ground: one joint of each leg folds, and the animal rests on its carpi and hocks. The `@todo` at `lie` waits for a rest of the trunk over limbs folded at every joint.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Three spans name their lengths by the author's seconds or by the trajectory's end. The share of the rise at which the horse lies on its chest is the author's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The horse lies on its left side from the end of the drop, slides 5.5 m on the 1 m/s route, lies still for its half second, passes the chest at the authored share and stands at its height at the end. The trunk's height over the ground on the chest is a case that is red until the engine lays it down.

- satisfied: false

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.hop

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Forelegs together and then each hind leg go forward by a stride, a number of times.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Forelegs first defines the hop. Whether the hinds go together, or which goes first, is the author's choice.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two hops with the left hind first and one with both hinds are played. The order of the raised hooves, the pitch in the fores' transfer and the way of all four are read.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.idle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Habits with their frequencies are scheduled while the horse stands. The instants are drawn from the seed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

No instant is chosen here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

With thirty rests a minute over four seconds, the played horse both rests a hind leg and stands square between.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.kick

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Both hind feet go to points of the world from a buck. The legs are solved to those points.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The points are the author's for either side.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Both hind hooves have to meet their two points while the fores stay in place.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.kneel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The horse stays on both carpi through the hold.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Two equal keys hold a posture.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Both carpi are near the ground at the hold, the hind hooves in their places and the trunk lowered in front.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.lie

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The horse lies down and may roll to a side in between. The trunk does not rest on the ground: one joint of each leg folds, and the animal rests on its carpi and hocks. The `@todo` at `lie` waits for a rest of the trunk over limbs folded at every joint.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The shares of the hold at which it reaches and leaves the side are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

With a roll the horse is on its chest at both ends of the hold and on its left side between the authored shares; without one it stays on the chest. It ends standing on its four places. The case that the chest bears is red until the engine lays it down.

- satisfied: false

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.lift

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One hoof is held at a goal, a place or a site in a hand, while three legs bear. How the sole is turned is not stated, since a goal of a hoof has no orientation; the joints' ranges decide it. The `@todo` stands at `lift` and waits for the engine.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The goal is handed on, with no weight on that hoof.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A fore hoof keeps its displacement through the hold, a hind hoof meets a place of the world and a hoof meets the site of another entity. The turn of the sole cannot be asserted before the engine takes it. On the smaller horse the displacement is refused with 53 mm left. The engine refuses it on a horse although a pose within the joints' ranges reaches the place; the case is red until the engine finds such a pose.

- satisfied: false

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.paw

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One fore hoof goes ahead and back over the ground as often as asked, without weight.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Behind is a negative distance.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The hoof has to be 0.12 m ahead twice and 0.08 m behind twice, at the thirds of the hold.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rear

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The horse gathers and raises its forehand to a pitch, which it holds. Balance over the hocks is solved.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Gathering is a shift downwards.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The trunk is held at 30 degrees with the hinds in place and both fore hooves off the ground.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rest

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One hind foot is set forward and carries nothing.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Zero is the share of weight of a resting foot.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The resting hoof has to be 0.05 m ahead of its place with the other three standing. The weight on it is no output of the clip and is not read.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rise

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Getting up from the side goes over the chest, and from the chest it goes straight. The legs are found on the way. The trunk does not rest on the ground: one joint of each leg folds, and the animal rests on its carpi and hocks. The `@todo` at `lie` waits for a rest of the trunk over limbs folded at every joint.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The share of the rise at which it lies on the chest is the author's and is asked for only when it begins on a side.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

From the left side it passes the chest at the authored share and ends up on four hooves; from the chest it stays upright all the way. It starts from the carpi and hocks and not from the chest, which the case of `lie` shows.

- satisfied: false

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.setBack

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The horse leans back on a rope with four planted hooves.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The pitch is the author's, with its sign.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The trunk slopes by the authored 20 degrees over four hooves that stay in place. The rope is another entity's and not part of this function.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.shake

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Neck and trunk oscillate over the whole act.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

One rate serves two amplitudes.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Between two opposite peaks at 3 Hz the neck turns by twice its 25 degrees and the trunk by twice its 6, less what the ease takes, over standing hooves.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.shift

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The body moves over standing hooves and comes back. The legs are solved.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The shift is a vector of the author.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The trunk's displacement has to equal the vector while the four hooves stay.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.spin

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The horse turns about its haunches or its middle in rounds of steps. Where each hoof lands is planned.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The sequence of hooves is the author's. Turning about the haunches or the middle names two or four hooves as the centre.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Headings of 30 and −15 degrees and the order of the hooves are read on two horses. About the haunches these keep their place; about the middle the four hooves turn round one point and the haunches swing out.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.stamp

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A hoof is raised to a height and struck down on its place.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Up is the only axis used.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The hoof has to be 0.12 m up at the hold and all four back on their places at the end.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.startle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The body drops and draws back in fright, hooves in place.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Two distances become one shift with their signs.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The trunk is 0.05 m down and 0.06 m back at the hold, level, over four standing hooves.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.stepAside

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Four hooves step sideways one after the other. The body follows them.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The order of the hooves is the author's, and the width gets its side's sign.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The hoof in the air at each quarter, its height of 0.08 m and the way of all four are read, to the left and to the right.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.strike

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One foreleg goes to a point while the horse rears.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Pitch and point are both stated.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The hoof has to meet its point while the trunk holds the authored pitch.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.tail

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The tail is raised, clamped or swished.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Clamped is the negative of raised, and a swish is an oscillation of the author's size and rate.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Raised and clamped are read as plus and minus 30 degrees. The swish has to reach both sides within its excursion and turn once in a second.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.tie

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A knot is a list of crossings of the rope with a time per pass. The rope's shape is laid by the compiler. It knows the crossings of the halter hitch and refuses every other list, as the `@todo` at `tie` says.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The crossings are the knot itself, as the cited books draw it.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Both hitches are played on two ropes and rings: the lead runs through the ring once tied, keeps its four metres at every second, hangs less free when locked, and is as before when it is let go. A span longer than the lead is refused. A half hitch by its own crossings is red until the engine lays any list.

- satisfied: false

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.twitch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A patch of skin jumps for a moment on a standing horse. The skin's displacement is evaluated by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Every length of time and the size of the slide are the author's. Only the direction of the slide has a published pair of offsets.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The slide of the skin peaks at the authored 0.01 m at the end of its rise, points down, is gone at its end, and the horse stands.

- satisfied: true
