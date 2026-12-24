# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.bankSlide

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Sitting on the hind hooves while the fores steer is stated for a window. The slide down the bank is solved on the ground's shape. The trunk's pitch is not lowered until the hooves reach, so the engine refuses a pitch that carries the shoulders beyond the forelegs. The `@todo` stands at `bankSlide`.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `slide` with the two hind hooves, which this figure is about.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On level ground the trunk has to sit back by 20 degrees, both hind hooves stay on the ground and the fores step higher than in the plain walk. A bank of a real slope is not in the test. On both horses it is red until the engine lowers the pitched trunk.

- satisfied: false

# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.breathe

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Breath at rest and at each effort is given, and the canter and gallop tie it to the left fore. The instants come from the footfalls. The compiler spreads a tied breath over sixty strides; the `@todo` at `breathe` waits for one that fills and empties once a stride.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The names of ribcage and nostrils are the rig's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

At the walk the breath has to reach the skin and stay within its stated millimetres, while a horse without it has none. At the canter of two horses the chest has to be filled by the whole of two depths whenever the left fore lands and empty between two landings, and a negative depth is refused. This case is red until a tied breath takes one stride.

- satisfied: false

# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.cut

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The horse stays beside a cow with a delay and turns on its haunches; the path is found from the cow's own. It watches a target with neck and head, and what the head's range cannot take of that aim is lost in the engine. A cow that turns is refused, and the `reversal` stated here is read by nothing. The `@todo` at `cut` names both.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The offset is not adapted to the cow's speed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

At three seconds the horse has to be at its offset from where the cow was 0.2 s before, and its face has to point at the target; the aim fails until the engine shares it. As the cow turns back, the horse has to face the other way with each hind hoof going less than half the way of a fore. This case is red until the engine takes a leader that turns.

- satisfied: false

# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.draw

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The pull and the parts that lean into it are named. How much the legs slope is worked out from the load.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It adds the neck and the head as the links.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Against a horse that draws nothing, the trunk leans forward and the head goes down over the same footfalls at three seconds.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.follow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A foal keeps a place at the mare's flank in its own gait. Its path is derived from hers.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The side gives the sign of the offset, and behind is negative.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On either side and at two distances the foal has to be at its place beside and behind the mare within the contact limit at two seconds, and to step at its own, quicker cadence.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.jump

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Takeoff, height and landing are stated for a leap out of the canter, and the flight is ballistic. The fold of the forelegs is one carpal angle of a cited study and not the consequence of the obstacle: `IJumpForm.carpus` carries the `@todo` for a clearance of the hooves in the leap.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The author has to find the angle at which the hooves clear the rail. This is a calculation the engine owes, at the same place.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On two horses at a canter every one of the four hooves has to be above the obstacle's 0.8 m over its whole metre at 961 instants, both fore hooves are folded back at the height of the flight, and the horse lands and goes on.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.lame

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The spared limb and the excursions of head and pelvis are given. How the gait bends to them is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

For a hind limb the excursion belongs to the pelvis, for a fore limb to the head. This is what the terms mean.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The head stands 12 mm higher than a sound horse's at the middle of the lame foreleg's stance and 12 mm lower at the sound one's, 24 mm in all as authored. For a hind limb of either side of two horses the croup does the same by its own excursion, the withers against it by their share, and the head by its nod or not at all. A negative excursion is refused.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.pirouette

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The inside hind hoof is the pivot of a turn on the gait. The figure plays on a straight course only, where the hoof keeps its place under the body and not on the ground. The `@todo` at `pirouette` waits for a stride figure on a turning course.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The hoof's name follows from the side.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On a straight course and on two horses the body turns to either side about the hoof, whose way from the trunk stands square to the course. The turn on its narrow leg, with the hoof in its place and the outside fore more than a metre round it, is red until the engine plays the figure there.

- satisfied: false

# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.plough

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Furrows are listed as work of a drawn plough, with what it rests on in between. The depth over each furrow's length is evaluated later.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Share and handle are names, and the entry's length is the author's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The share is at half depth at half of its entry, at 0.15 m through the furrow, and rides on the ground with the handle outside it; the chain to the horse stays 2 m long.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.scramble

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Bounds up a bank are stated by their length and lift. Where the feet land is found on the bank.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The author's `bound` is called a length in the operation.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Fores and hinds have to move as pairs, one pair bearing at every time, and both leave the ground. The length of a bound is not compared, nor is a bank under it. On both horses it is red: The engine finds no height of the trunk that lets the fore hooves reach. Whether the joints' ranges admit the bound is not established.

- satisfied: false

# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.shoulderIn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One hind hoof is to step in the track of the opposite fore. The angle of the body that makes this true is solved.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The angle is not given, since it is the result.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The inside hind and the outside fore have to be on one track, with the forehand turned in, on either side.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.slide

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The hooves that slide are named for a window. Where they lie under the body and how the others step around them is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It says of the figure what it is and fills in nothing.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On two horses a hind and a fore slide alone, on the ground and at one place under the body, and the three others step as in the plain walk.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.slideStop

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The hind hooves slide to a halt over a window. Speed and friction decide the rest.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `slide` with the two hind hooves.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Both hind hooves stay on the ground side by side under the body, and an advance of 0.4 m puts them 0.2 m further than one of 0.2 m.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.spanishWalk

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Both forelegs swing straight by a stated turn within the walk. The footfalls stay those of the gait. The swing turns each link about one axis of the world, so the elbow closes with it. The `@todo` at `spanishWalk` waits for a swing about each joint's own bending axis.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The turn is one number for both legs.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Both fore hooves rise at least 0.3 m higher than in the plain walk with the limb straight at the top, while the hinds step as before. That the elbow opens with the swing is a case that is red until then.

- satisfied: false

# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.swim

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Four legs stroke with the author's phases and the neck raised. A stroke is four joint cycles of one skeleton and not the way of a hoof; the `@todo` at `swim` waits for a path in the trunk's frame that repeats with a phase. The angles behind the carpus and the fetlocks go on as slopes, which is exact because the bone above stands straight down in every horse.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The phases are the author's, and the raised neck is a negative pitch.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The back has to lie at the authored depth under the surface and the neck to be raised by 20 degrees. The two forelegs do the same half a cycle apart and differ at one time.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.team

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Each horse has a place at the pole, by spacings and ranks. Its path is derived from the pole's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each horse names its place, and the usual hitches are published as places beside the function.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Four horses have to stand at their spacings and ranks to a tolerance and walk on by more than half of what the lead's speed gives.

- satisfied: true

# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.twoTrack

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The body is held at an angle to its way. The crossing of the legs follows in the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The side turns the angle's sign.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On two horses the heading has to be 15 and 30 degrees off the way, to either side, within its window only and on the unchanged path. The far foreleg crosses under the body by its stride times the sine of the angle, furthest when it is furthest ahead.

- satisfied: true
