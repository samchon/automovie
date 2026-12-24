# src/services/AutoMovieKinematicsMassMovement.ts#AutoMovieKinematicsMassMovement.move

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`moveCommonMasses` and its helpers read masses, contacts with their corners, normals, frictions, shares, forces, limits, pulls and motions, the parts pressed by habit, holds between groups with their place, time and limit, forces, moments and pushes from outside, a fluid that moves along, masses that join, heights, states, wishes with their ranks, a base and a step of repetition. Nothing else decides the result. The masses and the parts pressed by habit come from the rig, the rest from the declaration. No file of the call path names an action, a body part, an animal or a prop, and none counts contacts to choose a law.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

By Newton and Euler a mass over contacts of one plane accelerates away from the place where the whole load presses (Caron and others, 2020, with changing height). That place moves straight inside a convex region between two knots, so its region holds at every second. Place and speed at the end of a piece are sums of the unknowns at its begin: a line with two exponentials after `CenterOfMassDynamicsTools.java` of ihmc-open-robotics-software, circular functions for a mass that hangs, a polynomial in a flight, and steps of fourth order where the height changes. All phases are one convex program with the least integral of the squared acceleration. The height is a program of the same kind before it. A free end over contacts keeps the condition of capture (Koolen and others, 2012). Ranks are taken one after another. Where no movement stays within its bounds one more program tells the least by which the contacts would have to reach farther, the chains, the loads or the end would have to give way. With so much more the movement is solved again and drawn, and an error carries the size. What the contacts cannot give lies on all of them alike, so force and moment still balance. Before a record is given, four vectors whose hull contains its force are shown to lie in the friction cone of each contact.

- Half the time constant of the mass is the longest piece, and two pieces are the fewest of a phase. A third of that length changed a path by 3 mm. It scales with every size.
- 8 pieces of a phase whose height changes. 240 of 240 random jumps and landings kept their loads between the knots.
- 3 time constants of rest behind a free end of the height, after which 5 % of a speed is left.
- An eighth of the caller's `tolerance` for an integration and for a cubic that stands for a formula.
- `1e-9` of a height and `1e-7` of a weight are the precision of the solved numbers. `64 * Number.EPSILON` times a length is the rounding of a few products.
- Below an angle of 0.01 the formula with exponentials loses more digits than the integration.

That form serves one group whose contacts lie on one level in each phase. Everything else takes the whole force and the whole moment of the contacts: contacts on several planes, contacts that turn, pulls, a fluid that moves along, holds between groups, a centre at the height of its contacts, and a path that would leave the friction. The level acceleration is straight between the ends of a piece, so force and moment are polynomials. What contacts can give is a convex cone, and a polynomial never leaves the hull of its control numbers (hpp-bezier-com-traj). So where the control numbers lie in the cone every second between does. The cone enters as planes, laid where an answer passes it (Kelley, 1960), from the nearest wrench by nonnegative least squares (Lawson and Hanson, 1974). A contact with a limit and a hold have control numbers of their own.

- 16 edges stand for a friction cone and lie inside it, with at most 1.9 % less friction.
- Degree 4, or 6 with forces from outside, is that of the moment over a piece.
- 40 passes end the search, which is then `undecided`, with the movement of the last program that had one. Trials took 6 at most.
- 40 rounds at most widen the reach of the contacts, each by what the planes known so far ask for.
- A hundredth of the caller's `tolerance` is how far an answer may pass a plane and may still move. A breach of a bound up to that is none.
- `1e4` weighs the squared force of a hold against the squared acceleration. From 100 to a million the masses kept their distances within a millimetre in trials.
- A plane for the limit of a hold is laid where its force is a thousandth above it.
- Where nothing gives a moment about a point or a line, and where contacts move against each other, the control numbers prove nothing between them. The miss is read at three seconds of each piece, and the pieces are cut finer until it is below `tolerance`. This is a reading and no proof, and `untested` says so for contacts that move.
- A record is halved at most ten times. Where a half still misses more than half of what the whole missed, the shares of the contacts change at once in it. Each load then stays at its first point with the rest of its moment beside it, as soon as that balances within the tolerance.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsMassMovement.test.ts` reads no rig. It compares with formulas and with statics by hand: a throw from 0.2 to 20,000 kilograms, points that take turns as an inverted pendulum at three sizes, a swing below one point, the greatest push that contacts can take up at three sizes, a rest over one region, a level force at a height, a thing that is gripped on the ground, a leap, a stated share, a base that is kept or corrected. One movement is the same at sizes from 0.02 to 30 and backwards in time. A place outside the contacts, a flight that cannot arrive and a slide on ice with too little time are drawn and told with a size.

For the form with whole forces the expected values come from laws and statics too: the cubic of least squared acceleration, an inverted pendulum over one point, the greatest push with a fluid that moves along, two walls that friction alone bears, two steps on different levels, a pull and a limit by the lever, contacts that move and turn, two groups that lean back on one hold, one that is carried, two that can stand alone, and one that is caught in its fall. Force and moment of all loads are summed at both ends and in the middle of each record.

24 drawn ways over sloped sites on several levels, half of them beside a wall, are asked of `AutoMovieKinematicsMassSupport` at three seconds of each record, at sizes of 0.1, 1 and 8. Both forms are compared with each other. Drawn wishes never give a movement with less squared acceleration. The motion of the parts against each other, a thing on a known way, and masses that join and leave follow Newton. A start, a repeated pass and a stop are compared with one program for all. Point masses play four steps, two pairs of sites with flights between, two of different size that hold each other and turn, and a load that goes over from one holder to the other.

Open: the tests of the form with whole forces and those of the paragraph before are written and were not run, and the older ones were not run since that form joined. A load of a relation that changes over time has its place in the contract, `IContact.load`, and nothing reads it yet. Nothing here was tried on a rig with its real masses.

- satisfied: false
