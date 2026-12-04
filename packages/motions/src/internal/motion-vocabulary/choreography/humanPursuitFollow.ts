import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { HUMAN_GAIT_FOLLOW } from "../../../compose/locomotion/HUMAN_GAIT_FOLLOW";
import { approach } from "../../../everyday/internal/approach";
import { AutoMovieMotionHumanActionRow } from "../../../law/AutoMovieMotionHumanActionRow";

/*
 * Travel relative to another person, each a row of `approach`: the composition
 * gives the person as the target. Register the ones a film uses.
 *
 * `follow` and `escort` go where the person goes: the stop is taken where the
 * person comes to rest, read from their placed actions, and the pursuer sets
 * off late enough to arrive just after them. So the person pursued is composed
 * before the pursuer (`leader.with(follower)`), and a pursuit composed the
 * other way round is refused, saying so. First pass: the pursuer does not match
 * the person's speed on the way or keep a gap through their turns. `confront`
 * steps up to a person where they stand.
 *
 * `intercept` heads a moving person off, running to where they will be, and
 * `chase` is a row of it: a chase runs. `flee` is the opposite travel: a run
 * straight away from a person, read where they are when it begins. It is a law
 * of its own over the run, since its destination comes from the person and not
 * from the scene.
 */
/*
 * Come up behind a person at the social distance, as a follower closes the
 * gap.
 */
export const humanPursuitFollow: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["pursuit"]["follow"]
> = AutoMovieMotionHumanActionRow.of("follow", approach, HUMAN_GAIT_FOLLOW);
