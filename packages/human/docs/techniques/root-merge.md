# Root merge

A root merge connects a part to the end it leaves: a finger to its palm, a toe to its forefoot, a thumb to its hand, an arm to its trunk. Both parts are lofts that run past each other, and the engine merges them along the curve where they cross. `AutoMovieHumanRootMerge` is the shared operator. `AutoMovieHumanF1DigitRoots` and `AutoMovieHumanF1ArmRoot` hold f1's numbers.

## Construction

1. The parent closes past the last place its own skin shows. A palm and a forefoot end in a covered tip (`IFamily.tips`). A trunk ends at the shoulder as it would without its arm.
2. The child is carried back along its own bone into the parent by one section and closes there. The section is the child's first section under four reaches, one for each side. A reach under 1 lets that side dive. A side that runs on from the parent's edge keeps its reach within 5 %.
3. The merge blends G2 over a chord that varies round the child. It is wide where the two surfaces run on into each other, as over a knuckle or the deltoid, and narrow where they turn back, as in a web or the axilla.

The dome between two children is their web, so a web has no seam, fork or profile of its own and follows either child as it moves. HM08, the base mesh of MakeHuman and MPFB2, draws the same arrangement as quads: the lines of a digit's back and pulp run on into the limb, and the lines of its sides turn back in the web to its neighbour.

## Conditions

The two surfaces cross all round. Print the gap between the child and the parent by station and phase before tuning a width. A sign that stays near zero over several stations is a tangent contact, and the trace ends there. Raise that side of the child until it stands 0.5 to 3 mm proud, or narrow the parent under it.

Keep the dome's pole inside a child. A relief cannot cross a pole, so end its window before the tip and read its heights again on the closed wall.

Keep each chord under half the gap to the neighbouring child and under the radius of the curve the rail turns on. The diagnostics `rails`, `simple rail` and `unfolded blend` each name the phase whose chord passes it.

A parent fitted as a hull over its children has to be narrowed before they leave it. f1's trunk held the deltoid as a stump, 181 mm wide at the shoulder's top. Its side now stands at 147 to 153 mm, and its chest reliefs were read again on that wall. f1's hand holds the thenar as a stump. The thumb's ray stands 0.3 to 0.6 mm proud of it and covers its corner.

## What f1 needed beside it

- The end of the hand's course belongs to the middle finger's first phalanx. On the hand it stayed flexed by 24 degrees at the neutral and stood out of the straight fingers' palmar side.
- The wrist has no axial turn. Its 19 degrees at the neutral are spread along the forearm, which pronates, and the hand holds one angle (`AutoMovieHumanConicPose.twist`). Spread along the hand, they wrung the palm by 5 mm against the thumb's bone.
- The shoulder's bind is sized at the joint's whole range, as the hip's is. Sized at the bind's own 36.5 degrees it turned the rear axillary fold inside out.

## Persons

A digit that lies along its limb crosses it almost tangentially, so a section stored at f1's size stands proud of one person's limb and under another's. `AutoMovieHumanRootMerge.register` moves the named extremes, and the arc between two of them, until each stands its stated distance outside the limb's own wall. The thumb's ray and the little toe name theirs. Chords scale with the child's size, and a finger's chord also keeps to a share of the tighter radius on either side (`IAutoMovieConstructionCurvatureWidth.caps`).

The table lists hand, foot and arm roots realized on f1's native family with one group of fields changed by 10 %. Every case not listed realized without a diagnostic before and after.

| Case | Split, port and fairing | Root merge |
| --- | --- | --- |
| Arm tissue 0.9 and 1.1 | Refused | Realized |
| Bust 0.9 | Refused | Realized |
| Bust 1.1 | Refused | The arm's trace is lost behind the axilla |
| Hand length 1.1 | The thumb's trace is lost | Realized |
| Phalanges 0.9 | Realized | The thumb's trace is lost |
| Hand tissue 1.1 | Realized | The thumb's rail crosses itself in the first web |
| Foot breadth 0.9, foot tissue 1.1 | Realized | The little toe's trace or rail is lost |

## State

f1's neutral figure realizes with no diagnostics, and no edge of a hand or a foot folds by 60 degrees or more. Read the folds on the bound skin as well as on the built one: the thumb's bind turned the first web inside out on a hand that was built without a fold.

The 30 mm cells of the neutral that hold a fold of 90 degrees or more fall from 26 to 8, all at the ears. The crotch is still a split, the ear's merges still fair the mesh, and the extremity modes of `FamilyConicLimbLaw` still read the split that the digits left.
