# src/models/gym/AutoMovieArchetypeBattleRope.ts#AutoMovieArchetypeBattleRope.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

One rope bends round an anchor, and each half ends in a handle. Three hinges in series turn each half about the anchor, and a slider brings its handle nearer or runs it out until the half is taut. The compiler moves the handles, lays the rope again and tells how far it is slack.

The part that is missing: the compiler has no rope that hangs by its weight, lies on the floor and carries a wave. In `src/internal/strength-equipment/createBattleRope.ts` each half is one straight cord. The `@todo` there names the rope that replaces the two. Until then the hands move as they would, and the wave between them and the anchor is not shown.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Length, thickness, weight, the anchor's height and breadth, the handles and how the rope is laid are the author's own. The places of the handles and the way they may go follow from them as declared arithmetic. The faults are an anchor below the floor or below the handles, handles that touch or lie behind the anchor, and a half too short for its handle. The case takes 50 feet, 1.5 inches and 25 pounds from the Rogue battle rope. The handles and the anchor are authored.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Tests lay the rope and read both handles on the floor at the stated slack. They run one handle out until its half is taut and never longer, bring it nearer and lift it while the other stays. They see a half that cannot reach and an anchor in the floor reported. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
