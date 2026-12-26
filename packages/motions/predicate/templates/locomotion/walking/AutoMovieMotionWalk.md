# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.walk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the still, every leaving, passing and landing with the passing of the support and the balance before and after.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`internal/locomotion/walkHelpers.ts` states places between the feet, heights, turns and the seconds of each beat as sums of the authored numbers, and the greater one of two heights by `greatest`. Every beat is counted from the one before it, so a step that takes longer moves all later ones. `loads`, `shared`, `lifts`, `on` and `arms` are required inputs. The code only counts steps, compares and chooses.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionWalk.test.ts` reads from the declaration the order and the seconds of the beats, the parts of the soles that bear, `slope`, `waits`, `toes`, `passes`, `bobs`, `leans`, `arms`, `trunk` and `carries`. No test plays the whole action, so the continuity at its joins is unproven.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.onMarks

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares each leaving, passing and landing on a stated mark with the contacts that bear and the balance before and after.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`shared`, `loads` and the `lift` of each mark are required inputs. The seconds of a swing and of the time in which both feet bear, and the weights between two marks, are stated as sums of them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionWalk.test.ts` reads `ground`, `waits`, `lift`, `until`, the contacts and their beats from the declaration, and draws one step of a walker to show that an absent support holds no foot. No test plays the whole action, so the continuity at its joins is unproven.

- satisfied: false
