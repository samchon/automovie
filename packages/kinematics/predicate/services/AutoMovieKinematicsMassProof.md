# src/services/AutoMovieKinematicsMassProof.ts#AutoMovieKinematicsMassProof.prove

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`proveMassSupport` and its helpers read the masses, centres and inertias of all links, the curves of the bodies and of what holds them, the contacts that the relations of the phase give, the weight and what is applied. Nothing else decides the reserve. The masses come from the rig, the rest from the declaration. No file of the call path names an action, a body part, an animal or a prop.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

By Newton and Euler contacts have to give the sum of `m (c'' - g)` and, about a fixed place, the sums of `m c x (c'' - g)` and of `s a x a''` over the principal axes of each link, less what is applied. Centres and axes are taken as the cubics through their places and rates at both ends of a stretch, so the load is a polynomial and lies in the hull of its control loads. The rates of `AutoMovieKinematicsFrameVariation` bound what the cubics leave out. The cone of what contacts can give is convex (Caron and others, 2015), so a reserve that holds at the control loads with their errors holds at every second. A stretch that is not settled is halved. With a border a stretch whose ends lie on both sides of it is halved too, and one below it ends when an end and all that the load can change from there stay below. Contacts that share one way without a turn are taken at rest, with the moment told about a place that goes with them.

Contacts that turn or part from each other have no such proof. They are read at both ends of stretches in which the load leaves the straight line between its ends by less than `tolerance`, and the answer says `samples`.

- `h^4 / 384` and `h^2 / 12` are the errors of a cubic through value and slope at both ends and of its second rate.
- `2 sqrt(3)` puts a pair out of two balls into the hull of twelve points.
- `1 / 8` to `1 / 256` of the weight is the size of the loads around the resting weight that the contacts of a phase are asked for once. A load near them is a middle of one of these and another load, so one question replaces twelve where its answer is enough.
- One over the root of 3 is Jung's ratio (1901) between the width of a set and the circle around it. It bounds the turn that friction can hold.
- `2 ** -12` of the phase is the shortest stretch, also where `within` asks for a part of the phase alone. One that is still open there, or passes the border there, is answered as `samples`.
- `64 * Number.EPSILON` times a length is the rounding of a few products, and `2 ** -48` of a second joins two knots.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsMassProof.test.ts` keeps a machine at rest on two tracks, and turns its house with a full bucket. 40 drawn chains of 1 to 5 joints that turn and slide, at sizes of 0.1 to 10, some with a root that moves and a body that they hold, are compared with Newton and Euler from places alone at seconds of every part. A mass on a circle follows its law at sizes from 0.01 to 100. A push from outside, a wheel that friction holds, two planes that lean, a bearer that shifts, one that turns and an unknown mass or friction have their expected answers. A mass that is pushed over the edge of what bears it is cut at the second of the closed form, also when only a part of the phase around it is asked.

Open: contacts that turn or part from each other are read at seconds, although the contract leaves room for a proof. That needs the load in the axes of what bears. Where friction holds a turn about the upright, the reserve is told smaller than `tolerance` allows. The last change of the bound outside the outline, contacts that move, the machine that turns, a part that is asked alone and the bounds out of one walk have not been run.

- satisfied: false
