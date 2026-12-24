# src/models/props/equipment/AutoMovieArchetypeNecktie.ts#AutoMovieArchetypeNecktie.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A tied necktie is a neckband, a knot and two blades, with the knot's drop as a slider that carries both blades. A bow tie is a rigid knot, two wings and a band. A necktie's blades and a bow tie's wings hang limp once the author gives their cloth, and the compiler solves that hanging. The neckband of either is a closed, rigid ring in `src/internal/necktie/createNecktie.ts` and `createBowtie.ts`: the engine has no cloth that runs in a closed loop, opens and slides through a knot yet. A `@todo` marks both, and the page says so.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Every size, the knot's drop and the mass are the author's. The knot's width at the blades, a bow's knot height and the height of its wings at the knot are a stated share of the greater size unless he states them. The two blades lie one cloth behind the other by the stated thickness. The knot is half again as thick as it is at the blades and bevelled by half a cloth, and the wide blade's point is a right angle: fixed proportions. The rows order the lengths and widths along one tie.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The tail lies against the back of the blade, the blade comes down with its loosened knot, and only the two blades, or a bow tie's two wings, yield when a cloth is given. A wide tie and a small bow are measured at sizes of their own. Loosening past the stop, a tail wider than its blade, a knot that widens downward and a knot taller than its bow are refused. The second sizes and the refusals of the knot are written and not run.

- satisfied: false
