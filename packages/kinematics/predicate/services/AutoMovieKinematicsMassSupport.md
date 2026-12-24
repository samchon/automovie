# src/services/AutoMovieKinematicsMassSupport.ts#AutoMovieKinematicsMassSupport.measure

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`measureMassSupport` and its helpers read the mass, its centre, acceleration and turning, the outside force and moment, and for each contact its corners, normal, friction, pull and stated limits. Nothing else decides the result. The masses come from the rig, the contacts from the sites and relations of the declaration. No file of the call path names an action, a body part, an animal or a prop, and `prepareSupportRegion` of `physics` reads points, normals and frictions alone.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

By Newton and Euler the contacts give one force along one line and a turn about it. Where all contacts lie on one plane that the force leans on within their friction, the region of the line is the hull of the corners, exact, with stated shares and limits filled from the farthest contact on. Elsewhere it is the region of static equilibrium with round friction cones of `prepareSupportRegion`, which cites Bretl and Lall and the source that it follows. Shares are a strictly convex least-squares program. Where contacts push against each other, planes are laid on the friction cones where an answer passes them, after Kelley (1960).

- `64 * Number.EPSILON` times the greatest length of the request is the rounding of a few products, for every size.
- 32 planes for each cone at the begin, and a side force that may pass its cone by a thousandth of the whole force. Both are pure numbers. The region has decided before with the round cones whether the bodies stand.
- 40 programs end the search for forces. Trials with 150 and 127 random sets of contacts took two at most. The answer is then `undecided`.
- `1e-9` of the whole force counts as no load, the precision of the program.
- `tolerance` of the caller, in metres, bounds how far a curved rim of the region passes a straight side.

Where a contact has a limit and forces of one direction do not decide the region, the farthest place in a direction is a linear program over the forces of all corners. The outline begins with four directions and looks along each side until none is passed by more than `tolerance`, after Bretl and Lall (2008). A share, a force, a limit and a pull are those of the whole contact.

- 16 edges stand for each friction cone there and lie inside it, with at most 1.9 % less friction. So the reserve is told too small and never too large.
- A place farther than 1000 sizes of the contacts counts as open.
- A contact that bears less than `1e-6` of the whole force at a border does not count as binding, the precision of that program.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsMassSupport.test.ts` reads no rig. It compares with statics by hand: a mass over one region, over two regions with stated shares or a limit, between two walls that only friction holds, hanging from a contact that can pull, and leaning by its own acceleration. 120 random sets of one to five sloped contacts with turning, outside force and moment sum the loads again to the force and the moment and test the friction of each contact. Order, size and the number of corners change nothing. `prepareSupportRegion.test.ts` tests the turn about the line of the force by the friction of two points and by the forces at each corner.

A contact above the bodies and a grip of one point with a limited pull are read by levers too.

No contact and an unknown friction are refused because nothing could be said about them.

A limit where one contact pushes aside for the other, a pull of an outline with four corners and a limit beside two grips are read by the lever and the friction.

Open: the tests of contacts with a limit on any planes are written and were not run.

- satisfied: false
