# src/services/AutoMovieKinematicsContactReading.ts#AutoMovieKinematicsContactReading.read

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`readMassContacts` and its helpers read the relations of a phase with their frames, holds, friction and load, the surface, material, limits and habit of both sites, the curves of the bodies and the begin of a body. Nothing else decides the result. The surfaces and materials come from the rig, the rest from the declaration. No file of the call path names an action, a body part, an animal or a prop. Which side bears follows from the bodies that the caller names.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

A side is placed by one product of rigid transforms: the frame that bears, the six numbers that the relation holds, and the site in the frame that meets. The six numbers are a place and a rotation vector, as the contract of a relation states. The area is the part that two convex outlines share, cut edge by edge (Sutherland and Hodgman, 1974). An outline with a hollow is cut into triangles by its ears before. The hull of the shares is taken by the monotone chain (Andrew, 1979), because the whole force of pressures can lie anywhere between two places that press. The friction of a pair is the row that one material states for the other, else the mean of both, as the contract of a material states.

- The staging's own distance tolerance tells which corners of a tilted face lie as low as its lowest one.
- `2 ** -40` of a size moves a border out, so that a point on it is not lost through rounding, and eight times that joins corners which only rounding makes. The same share decides whether a curve changes at all.

Refused as `unsupported` are the surface of a whole solid, two edges, a frame that moves in its link, a changing load and a bearer that turns.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsContactReading.test.ts` reads a machine on two tracks and plates of one link. The corners are compared with those by hand, for faces of 0.01 to 100 metres on a plane that leans, an edge, a point, a tilted face and an outline with a hollow. The order of both sides changes nothing. Friction, limits, load and the part pressed by habit follow the declaration. A bearer that shifts carries the contact by its own curve.

Open: no test has a rig with joints between its root and the link that bears, and none names a frame beside a site. The second one waits for the body of `AutoMovieKinematicsFrameReading.place`, and a direction that rests waits for `AutoMovieKinematicsContactPlacing.place`. A bearer that turns is refused although the contract allows it.

- satisfied: false
