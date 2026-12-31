import type { AutoMovieBodySide, IAutoMovieStagingStatement } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AutoMovieMotionExercise } from "../../../templates/activity/exercise/AutoMovieMotionExercise";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { graspOf } from "./graspOf";

/**
 * The person `a` does one exercise of `AutoMovieMotionExercise` on the ground of the scene: the act
 * `set`, whose moments are the names of the positions.
 *
 * @param exercise The exercise. The case repeats it two or three times, unless it is held.
 */
export function exerciseCase(name: string, { side = "right", loads, ...exercise }: exerciseCase.IExercise, { beside, also = [] }: exerciseCase.IMore = {}): IStagedCase {
  return companyCase(name, {
    persons: [{ id: "a", moves: true }], ...(beside === undefined ? {} : { things: beside }),
    does: () => [AutoMovieMotionExercise.exercise({
      kind: exercise.kind, on: exercise.on, side, still: 0.3, ...repeatsOf(exercise.kind, side, exercise.alternates),
      ...(loads === undefined ? {} : { loads: { hands: loads, arrives: 0.1, closes: 0.2, ...graspOf.TOUCH } }),
      ...(exercise.seconds === undefined ? {} : { seconds: exercise.seconds }),
      id: "set", location: here(), from: STAGE_START, body: "a", ground: GROUND_TOP,
    } as AutoMovieMotionExercise.IOnGround | AutoMovieMotionExercise.IOnThing), ...also],
  });
}
export namespace exerciseCase {
  /** An exercise without who does it, where, when and how often. */
  export type IExercise = IStated<AutoMovieMotionExercise.IOnGround> | IStated<AutoMovieMotionExercise.IOnThing>;

  /** What a case adds. */
  export interface IMore {
    /** Further bodies. */
    readonly beside?: () => readonly IPlacedModel[];

    /** Further acts and promises. */
    readonly also?: readonly IAutoMovieStagingStatement[];
  }

  type IStated<Props> = Props extends { readonly kind: string }
    ? Pick<Props, Extract<keyof Props, "kind" | "on" | "alternates" | "seconds">> & {
        readonly side?: AutoMovieBodySide;
        readonly loads?: Readonly<Partial<Record<AutoMovieBodySide, string>>>;
      }
    : never;
}

type IKind = exerciseCase.IExercise["kind"];

/** How often the cases repeat an exercise. Each repetition sets out for a later position a fifth of the way early. */
function repeatsOf(kind: IKind, side: AutoMovieBodySide, alternates: boolean = false): object {
  if (HELD.includes(kind)) return {};
  if (WALKING.includes(kind)) return { count: 2 };
  if (MARCHING.includes(kind) || (alternates && THRICE.includes(kind))) return { order: [side, otherOf(side), side], overlap: 0.2 };
  if (alternates) return { count: 1, alternates, overlap: 0.2 };
  return { count: PAIRED.includes(kind) ? 1 : THRICE.includes(kind) ? 3 : 2, overlap: 0.2 };
}

const HELD: readonly IKind[] = ["plank", "sidePlank", "forearmPlank", "hollowHold", "mountainPose", "quietStand", "sunSalutation", "wallSit"];
const WALKING: readonly IKind[] = ["walkingLunge", "unbrokenWalkingLunge"];
const MARCHING: readonly IKind[] = ["highKnees", "buttKicks"];

/** One pass has a repetition of each side. */
const PAIRED: readonly IKind[] = ["skip", "deadBug"];
const THRICE: readonly IKind[] = ["quarterSquat", "halfSquat", "squat", "lunge", "twistedLunge", "splitSquat", "jumpingJack"];
