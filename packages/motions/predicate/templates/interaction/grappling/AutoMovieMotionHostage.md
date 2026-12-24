# src/templates/interaction/grappling/AutoMovieMotionHostage.ts#AutoMovieMotionHostage.disarm

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Contact.hold` keeps each hold on the arm and `Contact.handOver` passes the thing, or `Contact.hold` keeps it with its holder. `Closing.close` closes the members, and `Reach.bring` leads the ends back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The holds and which of them lets go, both grips, the outcome, the seconds and the stances are parameters. The author decides whether the thing is taken.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

One arm lets go of the holder and takes the thing while another one goes on holding, and in a second case the thing stays with its holder. Members and stances are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/grappling/AutoMovieMotionHostage.ts#AutoMovieMotionHostage.hold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Contact.hold` keeps each hold and `Closing.close` its members. `Passage.steps` lets the bodies walk, and `Reach.bring` keeps a held thing at its mark and leads the ends back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The holds, the steps of each body, the mark, the seconds and the stance are parameters. Who leads is stated by each hold.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

A body is held where it stands while a held thing points at its mark, and a walker that is held goes its steps with the hold on it. Members, the stance and steps of both bodies are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false
