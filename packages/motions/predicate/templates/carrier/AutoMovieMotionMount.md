# src/templates/carrier/AutoMovieMotionMount.ts#AutoMovieMotionMount.mount

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Getting on is one `AutoMovieMotionPassage.course` over the beats `holds`, `steps`, `rises`, `behind`, `over`, `planted` and `seated`, and one `AutoMovieMotionReach.apart` that keeps the swinging leg clear of the mount.

The standing foot, the stirrup, the hands and the seat are contacts of the course from one named beat to another. Without a stirrup the beats `steps` and `rises` and their contact are left out, and the standing foot bears throughout.

The places that the free foot passes are authored shares of the leg in the frame of the seat, turned over for the other side by a declared factor. `raisedOf` states the hips over the stirrup and a straight knee. The clearance is a declared margin, so no path over the back is searched.

In `src/templates/carrier/AutoMovieMotionMount.test.ts`, "from the %s side the %s sole has its places behind and over the seat, in the frame of the mount" fails if a share is changed or not turned over. "keeps the free leg clear of the mount by the stated margin and respects remapped parts" fails if the margin or a link of the leg is replaced. "without a step its beats are left out, and the foot of that side stands from the begin on" fails if an absent stirrup leaves a beat behind or if the support ends.

- satisfied: true

# src/templates/carrier/AutoMovieMotionMount.ts#AutoMovieMotionMount.dismount

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Getting off uses the same two primitives: `AutoMovieMotionPassage.course` over `rises`, `over`, `behind`, `down`, `lands` and `stands`, and `AutoMovieMotionReach.apart` from `rises` to `down`.

Where a foot lands is a public `projected` frame: a place beside the seat, stated in leg lengths, dropped onto the authored ground. The function does not read the height of the ground. Both feet name one distance `out`.

With a stirrup the second foot leaves it at `down` and lands at `lands`. Without one that foot stands from the begin on, and the beat is left out. Every support ends at a beat that the source names.

In `src/templates/carrier/AutoMovieMotionMount.test.ts`, "rises over a step with open height and a straight standing knee" fails if the template states a height of its own. "scales seated and landing foot bounds by leg length" fails if a landing is not a projected place or loses its authored hold. "without a step its beats are left out, and the foot of that side stands from the begin on" checks the branch from the ground. `src/templates/carrier/AutoMovieMotionMount.manner.test.ts#a rider steps up, sits on both rests and steps down to the ground` fails if a foot misses the ground.

- satisfied: true
