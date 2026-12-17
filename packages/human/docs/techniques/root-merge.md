# Root merge

A root merge connects a finger to its palm, a toe to its forefoot, a thumb to its hand or an arm to its trunk. Both lofts run past each other. `AutoMovieHumanRootMerge` merges them along their intersection curve. [HUMAN_F1_DIGIT_ROOTS](../../src/internal/digit/f1-digit-roots/HUMAN_F1_DIGIT_ROOTS.ts) and [HUMAN_F1_ARM_ROOT](../../src/internal/native-body/f1/HUMAN_F1_ARM_ROOT.ts) describe the buried sections. The construction supplies the digit registrations and the [arm blend settings](../../src/internal/native-body/f1/HUMAN_F1_ARM_ROOT_PARAMS.ts).

## Construction

1. The parent closes past the last place its own skin shows. A palm and a forefoot end in a covered tip (`IFamily.tips`). A trunk ends at the shoulder as it would without its arm.
2. The child is carried back along its own bone into the parent by one section and closes there. The section is the child's first section under four reaches, one for each side. A reach under 1 lets that side dive. A side that runs on from the parent's edge keeps its reach within 5 %.
3. The merge blends G2 over a chord that varies round the child. It is wide where the two surfaces run on into each other, as over a knuckle or the deltoid, and narrow where they turn back, as in a web or the axilla.

The dome between two children is their web, so a web has no seam, fork or profile of its own and follows either child as it moves. HM08, the base mesh of MakeHuman and MPFB2, draws the same arrangement as quads: the lines of a digit's back and pulp run on into the limb, and the lines of its sides turn back in the web to its neighbour.

## Conditions

The two surfaces cross all round. Print the gap between the child and the parent by station and phase before tuning a width. A sign that stays near zero over several stations is a tangent contact, and the trace ends there. Raise that side of the child until it stands 0.5 to 3 mm proud, or narrow the parent under it.

Keep the dome's pole inside a child. A relief cannot cross a pole, so end its window before the tip and read its heights again on the closed wall.

A child that lies along its parent crosses it in a curve that turns back in the child's own phase, where no phase has one crossing. Such a root is marched by the curve's arclength, as OpenCascade's walking intersection is (`IntWalk_PWalking`), with its rail leaning along the child's station lines. Where a chord does not fit, the join shrinks both chords about that place by one smooth factor, as a bevel's clamped overlap does (`AutoMovieCoreSolidJoinClamp`). The clamp is for the persons f1's numbers were not set on. On f1 the numbers fit as they stand.

Keep each chord under half the gap to the neighbouring child and under the radius of the curve the rail turns on. The diagnostics `rails`, `simple rail` and `unfolded blend` each name the phase whose chord passes it.

A parent fitted as a hull over its children has to be narrowed before they leave it. f1's trunk held the deltoid as a stump, 181 mm wide at the shoulder's top. Its side now stands at 147 to 153 mm, and its chest reliefs were read again on that wall. f1's hand holds the thenar as a stump. The thumb's ray stands 0.3 to 0.6 mm proud of it and covers its corner.

## What f1 needed beside it

- The end of the hand's path belongs to the middle finger's first phalanx. On the hand it stayed flexed by 24 degrees at the neutral and stood out of the straight fingers' palmar side.
- The wrist has no axial turn. Its 19 degrees at the neutral are spread along the forearm, which pronates, and the hand holds one angle (`AutoMovieHumanConicPose.twist`). Spread along the hand, they wrung the palm by 5 mm against the thumb's bone.
- The shoulder, the hip, the ankle and the thumb are bound by MPFB2's weights. The share keeps its own form, a contest of capsules and a step along the bone, and takes each joint's middles and widths from a least-squares fit to the weights of MPFB2's default rig on HM08 (`AutoMovieHumanF1Bind`). The joints' own widths before that were sized by a stretch bound and creased the inside of the arm.

## Persons

A digit that lies along its limb crosses it almost tangentially, so a section stored at f1's size stands proud of one person's limb and under another's. `AutoMovieHumanRootMerge.register` moves the named extremes, and the arc between two of them, until each stands its stated distance outside the limb's own wall. The thumb's ray and the little toe name theirs. Chords scale with the child's size, and a finger's chord also keeps to a share of the tighter radius on either side (`IAutoMovieConstructionCurvatureWidth.caps`).

A toe's sections are carried by the foot's breadth and length as its first joint is. MakeHuman's foot targets are one scale of the foot with its toes, and a toe left at its own size ran into its neighbour on a foot 10 % narrower.

`test/src/reference-conics/FamilyConicPersons.ts` realizes the hand, foot and arm roots on f1's native family with one group of fields changed by 10 %. All 23 cases of the three roots realize without a diagnostic, and so do six of the ear's port. The split, port and fairing they replaced refused five of them: arm tissue at 0.9 and 1.1, the bust at 0.9 and 1.1 and hand length at 1.1.

## State

f1 realizes with no diagnostics at the neutral and at the reference pose, and no edge of a hand or a foot folds by 60 degrees or more. Read the folds on the bound skin as well as on the built one: the thumb's bind turned the first web inside out on a hand that was built without a fold.

The crotch is a split. HM08 draws the same arrangement: the pubis runs on between the thighs to the gluteal cleft as a strip, and each leg's ring leaves the trunk's lower edge and one side of that strip. The split's seam is the strip's middle line. Its front fork stands on the reference's midline (`trunk.fork`). Fourteen millimetres farther forward, the two bands left it in a pale facet each.
