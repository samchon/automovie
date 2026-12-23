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

Limited contacts on several planes, and a limited pull of a contact with several corners, are refused as `unsupported`.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsMassSupport.test.ts` reads no rig. It compares with statics by hand: a mass over one region, over two regions with stated shares or a limit, between two walls that only friction holds, hanging from a contact that can pull, and leaning by its own acceleration. 120 random sets of one to five sloped contacts with turning, outside force and moment sum the loads again to the force and the moment and test the friction of each contact. Order, size and the number of corners change nothing. `prepareSupportRegion.test.ts` tests the turn about the line of the force by the friction of two points and by the forces at each corner.

A contact above the bodies and a grip of one point with a limited pull are read by levers too.

No contact and an unknown friction are refused because nothing could be said about them.

Open: a limit on contacts that parallel forces do not bear is refused though the request is possible. The region needs a row for the bounded sum of the corners of a contact.

- satisfied: false
