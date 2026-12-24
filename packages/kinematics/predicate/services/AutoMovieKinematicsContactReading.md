# src/services/AutoMovieKinematicsContactReading.ts#AutoMovieKinematicsContactReading.read

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`readMassContacts` and its helpers read the relations of a phase with their frames, holds, friction and load, the surface, material, limits and habit of both sites, the curves of the bodies and the begin of a body. Nothing else decides the result. The surfaces and materials come from the rig, the rest from the declaration. No file of the call path names an action, a body part, an animal or a prop. Which side bears follows from the bodies that the caller names.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

A side is placed by one product of rigid transforms: the frame that bears, the six numbers that the relation holds, and the site in the frame that meets. The six numbers are a place and a rotation vector, as the contract of a relation states. A frame that is not rigid in one link is placed by `AutoMovieKinematicsFrameReading.place`. The area is the part that two convex outlines share, cut edge by edge (Sutherland and Hodgman, 1974). Where no side is flat, the plane is square to the shortest way between both: by the nearest places of two lines, or by `AutoMoviePhysicsClearanceReading.read` for solids. An outline with a hollow is cut into triangles by its ears before. The hull of the shares is taken by the monotone chain (Andrew, 1979), because the whole force of pressures can lie anywhere between two places that press. The friction of a pair is the row that one material states for the other, else the mean of both, as the contract of a material states.

- The staging's own distance tolerance tells which corners of a tilted face lie as low as its lowest one.
- `2 ** -40` of a size moves a border out, so that a point on it is not lost through rounding, and eight times that joins corners which only rounding makes. The same share decides whether a curve changes at all.

- A bearer that turns or moves by joints is followed by cubics through its places and velocities. Their error is `h^4 / 384` times the fourth rate that `AutoMovieKinematicsFrameVariation.bound` gives, so the number of pieces follows from the staging's tolerances.
- 8 corners are the fewest of a round rim. More follow from the staging's distance tolerance.

Refused as `unsupported` are a changing load, for which the contract has no place, and two sides that do not lie on each other. A frame that bodies of both sides place is a `conflict`.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsContactReading.test.ts` reads a machine on two tracks and plates of one link. The corners are compared with those by hand, for faces of 0.01 to 100 metres on a plane that leans, an edge, a point, a tilted face and an outline with a hollow. The order of both sides changes nothing. Friction, limits, load and the part pressed by habit follow the declaration. A bearer that shifts carries the contact by its own curve. One that turns, and one that moves by a joint, are compared with the turned corners at seconds between. A ball, a drum, a wheel, boxes, a ground by a height rule, crossing and parallel edges and a frame between two others have their places by hand.

Open: the tests of turning bearers, solids, edges, the ground and the frame between others are written and were not run. A load that changes over time is refused although an author may state one.

- satisfied: false
