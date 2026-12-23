# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.arm

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Stages of goals, strokes and traces are given for one arm. Shoulder, elbow and wrist are solved for each instant, with the help the author allows.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The stages are handed on whole.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people lay a palm on a place in the world, keep it there and take it back, and a lean must leave the arm its reserve. Two goals at one instant are refused. Traces, a moving partner and a goal out of reach are judged in other suites or not at all.

- satisfied: false

# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.both

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Two arms get their stages in one operation, so that one may lie on the other. They are solved in the order this needs.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It does not choose which arm goes first.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people lay each palm on a place of its own over the same seconds. One hand on the other one is played through `meet`, which declares the same operation. A hand on the other forearm, as in crossed arms, has no case here.

- satisfied: false

# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.face

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A region of the face, a contact and perhaps a prop are named. How the hand comes to this face and turns is solved.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

From the kind of contact follow the surface of the hand and whether it bears. These are the meanings of the words. A wipe is handed to `wipe`.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people cover the forehead with the palm, and the two places are read. The wipe is played with each hand and must keep the palm on the skin and carry it across. A rim or a phone brought to the face by this function is read by no case of its own.

- satisfied: false

# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.wipe

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Two places on the skin and two instants are declared, and the compiler finds the arm. The part that waits is the way between them: `internal/gesture/skinPlace.ts` states both places on the plane that touches the skin, because the engine takes no path stated on a surface. A long wipe over a round head would leave the skin in the middle.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

When no way is given, the hand is drawn over half its own breadth. The rule and its reason stand in the parameter's description, and it holds for every hand.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Both hands of two bodies wipe a forehead: the palm must stay on the skin and go at least 3 centimetres toward its own side. A second case gives the way down a cheek and reads its length and direction. A held cloth has no case.

- satisfied: false

# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.drink

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The rim of the vessel is given a frame at the mouth, upright, tipped and upright again. The arm and the hand that bring it there are solved. The turn about the rim is the part that waits: the compiler carries the wrist between two attitudes, so that the rim leaves the mouth on the way. The tag at the function names a contact that stays while the held thing turns.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The degrees of the tip, the distance ahead of the mouth and every instant are the author's. That the rim faces the drinker is what drinking from it means.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies drink from a held cup. Its rim must stay on the mouth, its body ahead of the lips, and its middle must rise as it is tipped and sink as it comes upright. The rim leaves the mouth while it turns, so the case stays red until the engine keeps the contact.

- satisfied: true

# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.leg

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Stages are given for one leg while the other one stands. The balance over it is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The knee's bend is only passed when it is stated.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people set a sole on a step while the other foot stands. A knee or a shin as the point, an ankle laid on the other thigh and the stated bend are not played here.

- satisfied: false

# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.meet

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Both hands come to one site from their sides, with fingertips, palms or one over the other. The arms are solved to that common place.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

One unit along the site's side axis tells the palms where to face. It is a direction. The hand that lies over the other one is the author's to name.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people bring palms together, then index tips, then one palm on the back of the other hand, once with either hand on top. In each the two surfaces must lie on one another and at the named place from the contact to the parting. A site out of reach is not refused in a case.

- satisfied: false

# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.openPalmReturn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The open palm goes to its target and comes back the way it went. Path and return are one operation of the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The hand, its target and the two instants are the author's, and nothing is worked out from them.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people reach out with the open palm, keep it still through the hold and let the arm hang again. A palm that never left the side or that drifts during the hold fails.

- satisfied: true

# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.overHead

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A shell goes onto a head, or a loop over another's. The path around the head's real size is found by the compiler. Taking a shell off is offered as well and always refused, which the `@todo` at the function names.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

No radius of a head is stated.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people each put a helmet on and lay a medal round a partner's neck. The worn place must be above the crown at the top of the lift and on its seat once the hands are away, so a shell pushed on from the side fails. No case takes one off.

- satisfied: false

# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.point

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The index finger is brought in line with a target that is out of reach. Arm and finger follow the target while it moves.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The line is not computed here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people point at two far targets, one across the body and high, one outward and low. The finger must lie within 5 degrees of the way to the target from the arrival to the relaxing. A target that moves and the left hand are not played.

- satisfied: false

# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.side

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Two forms of an act are given with a rule that picks between them. The rule is answered on the entered body.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Both forms stay in the declaration, so nothing is decided early.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people reach a place beside them, and the hand nearer to it has to arrive. The rule that asks which hand holds a prop, and two operations that share one rule, are not played.

- satisfied: false

# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.strike

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A point of the body, its target and its speed are stated, and the return belongs to it. The weapon form declares the same operation, so one outcome has two names. This one is kept because a production may call it, and that keeps this section open.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The speed is the author's at the contact.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The palm of two unlike people must be at its target at the stated instant and go fastest on the way to it. The speed itself is not measured, and a foot, a knee and a target out of reach are not played here.

- satisfied: false

# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.thread

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A limb goes through a garment's opening between two instants, and nothing here says by which path. The compiler has no proof that a limb passes a rim and refuses the act, so the promise waits at the `@todo`.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

One opening is one declaration, and none is derived from another.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people put both arms into a jacket. Their fingertips must be inside the sleeve's opening at the first instant and the wrist past its exit at the second. The case fails as long as the compiler refuses the act.

- satisfied: false

# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.travel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The way from where an effector is to its goal is named, to time a phase by it.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It is a reference to a distance that nobody has measured yet.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

For two unlike people an aimed phase that is timed by it must last longer to the farther of two targets. Only a hand is measured.

- satisfied: true

# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.wrap

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One arm goes round a partner from behind and lays its palm on the region the author names, keeping clear of the body on the way. The path around that body is solved.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The region, the side and the clearance are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people stand behind a partner and lay the palm on one side of the chest. That the arm keeps clear of the partner on the way, and another region or clearance, is not read.

- satisfied: false
