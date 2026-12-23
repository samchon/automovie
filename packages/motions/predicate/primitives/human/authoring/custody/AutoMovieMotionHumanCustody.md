# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.holdsProp

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Two operations and a question come back: whether this hand holds that prop when the action is entered. The compiler reads the entry and keeps one of the two. The function never sees who holds what.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Its body adds a type name to the author's object. Both operations are the author's own.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people hold a ball in the right hand. Asked about that hand, the left palm has to come to one place, and asked about the left hand, to another. A second test has the choice admitted without its second operation. A prop that is not on the stage is not refused in a case.

- satisfied: false

# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.freeHand

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The result ties an operation to an empty hand. Reading the hand at the entry, and leaving the operation out when it is full, is work of the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

A side and an operation go in and stand unchanged in the result.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

With a ball in the right hand of two unlike people the same reach is tied once to the empty hand and once to the full one. It must bring the palm to its place in the first case and move nothing in the second, and the ball stays held in both.

- satisfied: true

# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.moveHeld

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

What the author asks for is a path of the prop. The hand that leads is left open, and the compiler takes it from the hold it finds at the entry.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The two arguments, the hold that is required and the path, are passed on as they are. No pose is made or moved.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people raise a box by the stated height and slide it over a table without leaving the top, with both hands on it. A ball that nobody holds is refused as a missing reference of the custody. That the left hand leads when it alone holds the prop is not read.

- satisfied: false

# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.withdraw

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

It names a prop, the carrier with its slide and opening, a hand and two instants. The operation is made for sheaths and quivers alone, although it is a held prop on a line that another prop gives. Its type carries the `@todo` for the general form.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

There is no distance and no direction in it: the length of the draw follows from the sites which the carrier declares.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people draw a knife out of a standing sheath. Its point has to rise by the length of the blade and three centimetres more, on the line of the opening, and the hand may not lose it. The compiler solves no draw today, which the function's `@todo` states, so the case stays red. A worn sheath and the pull of the other hand are not played.

- satisfied: false

# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.bend

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The planted tip and the top hand are named. How far each hinge of the pole bends between them is solved each second. The operation knows one object, a pole with hinges, where a flexible part under load would be meant. Its type carries the `@todo`.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

No arc of the pole is drawn here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people bend one pole between its plant and the right hand. The tip has to stay on the plant and the grip in the hand throughout. A plant farther than the pole is long is refused at that input. The left hand on top is not played.

- satisfied: false

# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.cradle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An arm and the body that lies in its crook are stated. The operation is made for one hold of one kind of load, where contacts of a forearm, an upper arm and a palm would say it. Its type carries the `@todo`.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The sway is optional and is given in the author's figures.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people hold an infant in the left crook, and the case asks for the order of its instants and for the bounds every film keeps. Where the infant lies on the arm and how far it sways is not read, and the right crook is not played.

- satisfied: false

# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.give

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The giver names the prop, the hand and the common meeting. When the fingers may open depends on the receiver's grip and is settled by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Nothing about the partner's reach is guessed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike givers hand a bottle over while they bow, and keep it when the taker withdraws or declines. The bottle has to change hands in the first case and stay with the giver in the others. The left hand, a pass without a prop and a meeting out of reach are not played.

- satisfied: false

# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.juggle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A siteswap pattern, a height and a dwell time are the whole input. The operation is made for juggling alone, where launches and catches on a repeated clock would say the same. Its type carries the `@todo`.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Not even the number of balls is derived here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people throw two balls in the pattern `31`. The first throw has to come when both balls are held and the act has to last as long as was asked. Another pattern, a stated drop and a pattern that does not fit the number of props are not played.

- satisfied: false

# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.loose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The prop leaves along its own line at a stated speed. The flight afterwards is ballistic and calculated later.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Speed and line are the author's, with no conversion from a bow's or a gun's data.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike archers loose an arrow after a full draw, in this order. The speed and the line of the flight are not measured on them, and a bullet from a muzzle is played by the template cases on one body only.

- satisfied: false

# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.move

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Poses of a held prop are listed in a frame, with the lead hand and perhaps a second one. The arms that make this possible are solved.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The list of poses is passed on without interpolation.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people knock a folder on a desk twice: it has to go down to the top and up again by at least 2.5 centimetres each time, with both hands on it. The turn of the prop at a key, a prop that rests against a surface and a pose out of reach are not read.

- satisfied: false

# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.place

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Prop, destination and approach are stated, and the prop belongs to the destination from the release on. The hand's way there is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The free directions that the author leaves open are not filled in.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people set a carton on its mark with either hand, and once turned by thirty degrees. It must be held until it is placed, stay on the mark afterwards and be out of the hand at the end. Something worn or mounted by this function, and a mark out of reach, have no case here.

- satisfied: false

# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.prepareCarry

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Which hands hold the prop, and whether it stays upright, is stated over an interval. The pose of the prop at each second follows from the hands.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The hold is only named. No grip offset is measured.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people walk to a mark with a box in both hands, and in two more tests a ball has to stay in the right hand from the first to the last second. An upright carry is only admitted, so nothing sees the prop stay upright while the hand turns.

- satisfied: false

# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.prepareLaunch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A release and its aim are given as a target, a velocity, a rebound or the hand's own motion. The launch speed that reaches a target is solved.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The four kinds of aim stay as they are; none is turned into another.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people open the hand on a ball, which has to fall, and throw one from a stated place at a stated angle. A rebound and a stated velocity are played by the court cases on one body, and an aim that no throw reaches is not refused in a case.

- satisfied: false

# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.push

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Handles, resistance and path of a carrier are stated. The lean into the load and the steps behind it are the compiler's answer.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The resistance is handed over as a figure and is not turned into a lean.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people push a sled, pull it and bear on one that stays. The load has to go as far as the body, both hands stay on its posts and the trunk has to stand against the resistance. A heavier load is not compared with a lighter one, and a load that no body can move is not refused in a case.

- satisfied: false

# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.receive

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

This is the taker's half of a hand-over, naming the free site and the common meeting. The instant of the take is resolved with the giver.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It repeats nothing of the giver's half.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The same three cases as for `give` play it. The taker holds the bottle after a transfer, stops short of it in a withdrawal and does not move when the pass is declined. The giver changes and the taker is one average body, so its proportions are not varied.

- satisfied: false

# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.regrip

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A turn, a shift, a roll or a change of hands is named for a held prop. How the digits manage it is laid out by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The change is one of the author's choices, not a sum of old and new grip.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people turn a pen by a quarter, and the hand may not lose it. That the pen has turned is not read. A shift, a roll, a stow and a pass to the other hand are refused by the compiler today, as the function's `@todo` says, and have no case.

- satisfied: false

# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.share

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Several hands and one path of the prop are declared by every holder alike. Each body then solves its own arms for that path.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The holders are listed in full, so no hand is inferred from another.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike leaders and an average follower carry a table through a doorway. Four hands have to be on it from the lift to the set-down, and the table has to be at its height, tilted between the jambs and on its mark in turn. Holders that disagree about the path are not refused in a case.

- satisfied: false

# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.strike

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The striking surface, the instant of impact and the outcome of the struck prop are given. The flight after the impact is computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

A deflection stays a deflection, without an impulse being worked out from it.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A football is headed and kicked by two unlike people. It has to lie still until the brow or the instep touches it and then go straight ahead at the stated speed. A held tool, a deflection and a target as the aim are not played on them, and a ball that the body does not reach is not refused in a case.

- satisfied: false

# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.tool

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The working point and the sites for line and edge turn a held prop into a tool. Operations that aim it look these up when they are solved.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Site names are all it holds.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

In the suite of the tool primitives a hammer and an axe are wielded by it, and their faces have to land on the work of two unlike people. A blade with an edge and a site that the prop lacks have no case.

- satisfied: false

# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.transfer

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

At one instant the prop changes its holder, and no body moves for it. The compiler keeps the prop where it is and binds it to the new holder.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

No pose is given or invented for the change.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike archers lay an arrow on the string, and its nock has to be on the string's nock when the hand lets go. A transfer to the other hand or to a partner's hand is only admitted, and a jump of the prop at the instant is not looked for.

- satisfied: false
