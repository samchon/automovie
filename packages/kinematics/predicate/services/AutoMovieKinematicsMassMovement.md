# src/services/AutoMovieKinematicsMassMovement.ts#AutoMovieKinematicsMassMovement.move

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`moveCommonMasses` and its helpers read masses, contacts with their corners, normals, frictions, shares, forces and limits, the parts pressed by habit, forces, moments and pushes from outside, masses that join, heights, states, wishes with their ranks, a base and a step of repetition. Nothing else decides the result. The masses and the parts pressed by habit come from the rig, the rest from the declaration. No file of the call path names an action, a body part, an animal or a prop, and none counts contacts to choose a law.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

By Newton and Euler a mass over contacts of one plane accelerates away from the place where the whole load presses (Caron and others, 2020, with changing height). That place moves straight inside a convex region between two knots, so its region holds at every second. Place and speed at the end of a piece are sums of the unknowns at its begin: a line with two exponentials after `CenterOfMassDynamicsTools.java` of ihmc-open-robotics-software, circular functions for a mass that hangs, a polynomial in a flight, and steps of fourth order where the height changes. All phases are one convex program with the least integral of the squared acceleration. The height is a program of the same kind before it. A free end over contacts keeps the condition of capture (Koolen and others, 2012). Ranks are taken one after another. A refusal carries the least length by which the contacts would have to reach farther, from one more program. Before a record is given, four vectors whose hull contains its force are shown to lie in the friction cone of each contact.

- Half the time constant of the mass is the longest piece, and two pieces are the fewest of a phase. A third of that length changed a path by 3 mm. It scales with every size.
- 8 pieces of a phase whose height changes. 240 of 240 random jumps and landings kept their loads between the knots.
- 3 time constants of rest behind a free end of the height, after which 5 % of a speed is left.
- An eighth of the caller's `tolerance` for an integration and for a cubic that stands for a formula.
- `1e-9` of a height and `1e-7` of a weight are the precision of the solved numbers. `64 * Number.EPSILON` times a length is the rounding of a few products.
- Below an angle of 0.01 the formula with exponentials loses more digits than the integration.

Refused as `unsupported` are contacts on several levels, contacts that turn, pulls, a fluid that moves along, holds between groups, a centre at the height of its contacts and a force that leaves the friction. The bound for them is not implemented.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsMassMovement.test.ts` reads no rig. It compares with formulas and with statics by hand: a throw from 0.2 to 20,000 kilograms, points that take turns as an inverted pendulum at three sizes, a swing below one point, the greatest push that contacts can take up at three sizes, a rest over one region, a level force at a height, a thing that is gripped on the ground, a leap, a stated share, a base that is kept or corrected. One movement is the same at sizes from 0.02 to 30 and backwards in time. A place outside the contacts, a flight that cannot arrive and a slide on ice are refused with a size.

Open: one test waits for the general form and fails until then, two groups that lean back on one hold. `holds`, contacts on several levels, `pull` and `carried` are refused although the contract allows them. They need the program over the whole force and moment of the contacts.

- satisfied: false
