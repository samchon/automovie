# src/templates/interaction/handling/AutoMovieMotionExchange.ts#AutoMovieMotionExchange.handOver

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Reach.bring` leads the thing to the partner. `Contact.handOver` passes it where it is taken, and `Contact.hold` keeps it where it is not. `Closing.close` closes the partner's members, `Posture.show` opens the giver's, and `Reach.bring` leads the ends back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Grips, place, seconds, answer and stances are parameters. The author chooses the answer, and nothing here decides it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Three cases play the three answers: the partner holds the thing afterwards, stops short of it, or does nothing. A member of the giver is open before it lets go. Drawn seconds end the offer and the giver's hold at one moment. Closing members and stances are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionExchange.ts#AutoMovieMotionExchange.handshake

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Contact.hold` joins both ends, `Closing.close` closes the members, `Posture.layOver` lays one wave over both ends, and `Reach.bring` offers the end and leads it back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The clasp, the seconds, the wave, the answer and the stances are parameters. The template adds the seconds of the parts one behind the other.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Two arms stay together through the clasp and the shake and move by the amplitude at the turns while it falls to half, and an end that is refused goes back. Members and stances are not tested here. The staging tests of the compiler hold a handshake of two people with digits. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false
