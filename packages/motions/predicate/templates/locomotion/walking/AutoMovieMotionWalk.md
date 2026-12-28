# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.walk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the still, every leaving, passing and landing with the passing of the support and the balance before and after.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`internal/locomotion/walkHelpers.ts` states places between the feet, heights, turns and the seconds of each beat as sums of the authored numbers, and the greater one of two heights by `greatest`. Every beat is counted from the one before it, so a step that takes longer moves all later ones. `loads`, `shared`, `lifts`, `on` and `arms` are required inputs. Broken: `footfallsOf` carries where each foot stands from step to step and concludes with which step it leaves (`src/internal/locomotion/footfallsOf.ts:17-23`), and the helpers look through all steps for one that turns the chest (`walkHelpers.ts:77-79`). Repair: a general relation that holds a foot until it leaves again.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionWalk.test.ts` reads from the declaration the order and the seconds of the beats, the parts of the soles that bear, `slope`, `waits`, `toes`, `passes`, `bobs`, `leans`, `arms`, `trunk` and `carries`. The same file also plays `walk`. Broken: in CI job 161700063547 on `b21a7ccde6f` cases of that file failed and the case of a walker that climbs a slope with a bag did not finish, and no passing run of them on a later revision is established.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.evenly

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One call of `AutoMovieMotionPassage.steps` states the stand and the swing of each foot once, how often they come again and how far each pass lies ahead.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`evenSteps` gives the shares of a pass, the places and the seconds as sums of the authored step, seconds and passes, which the compiler reads. `lowers`, `shared`, `loads`, `lifts`, `on` and `first` are required inputs of `IEven`, and no step is read from another one (`src/internal/locomotion/walkHelpers.ts:369-490`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionWalk.test.ts` reads from the declaration that ten passes state no more than one and when they end. The cases that play a walker take the same steps by `evenSteps`. In CI job 161700063547 on `b21a7ccde6f` the case with four steps passed, two cases with six passed only in the replay of their file after its first attempt did not finish, the one with twelve failed, and the manner case of `evenly` in `AutoMovieMotionWalk.manner.test.ts` failed. A third case with six was added after that run, and no passing run of it or of the failed cases is established.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.evenSteps

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns the arguments of `AutoMovieMotionPassage.steps`, for an act that takes the steps beside what the hands do.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`internal/locomotion/walkHelpers.ts` states each share, place and second as a sum of the authored numbers, which the compiler reads.

`lowers`, `shared`, `loads`, `lifts`, `on` and `first` are required inputs of `IEven`, so the builder supplies none of them (`src/internal/locomotion/walkHelpers.ts:369-490`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionWalk.test.ts` reads the parts of the soles, the shares, `limb`, the way back and the rest of the hips from the declaration, and plays a walker of two legs with `on` and `hold`. In CI job 161700063547 on `b21a7ccde6f` its case with four even steps passed, two cases with six passed only in the replay of their file after its first attempt did not finish, the one with twelve failed, and the manner case of `evenSteps` in `AutoMovieMotionWalk.manner.test.ts` failed. A third case with six was added after that run, and no passing run of it or of the failed cases is established.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.onMarks

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares each leaving, passing and landing on a stated mark with the contacts that bear and the balance before and after.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`shared`, `loads` and the `lift` of each mark are required inputs. The seconds of a swing and of the time in which both feet bear, and the weights between two marks, are stated as sums of them. Broken: `footfallsOf` carries where each foot stands from mark to mark and concludes with which one it leaves (`src/internal/locomotion/footfallsOf.ts:17-23`). Repair: a general relation that holds a foot until it leaves again.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionWalk.test.ts` reads `ground`, `waits`, `lift`, `until`, the contacts and their beats from the declaration, and draws one step of a walker to show that an absent support holds no foot. The same file also plays `onMarks`. Broken: cases of that file failed in CI job 161700063547 on `b21a7ccde6f`, and no passing run on the current revision is established.

- satisfied: false
