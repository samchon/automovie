import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IFloorEntryStart } from "./IFloorEntryStart";
import { readFloorEntryPosture } from "./readFloorEntryPosture";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHips } from "./prepareHips";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { prepareStandPosture } from "../../compose/locomotion/prepareStandPosture";

/*
 * How a law that gets the body down onto the floor (a crawl, an inchworm, a lie
 * down) starts from the base it is entered on.
 *
 * Each such law has its own way down from standing. Entered off its feet, on
 * the knees or crouched over the hands (where a crawl ends), the body is
 * already low, so the law's first floor posture is reached by a blend from the
 * posture the entry displays, the hips carried straight between the two,
 * instead of from a standing body put back at the entry's root. A base with no
 * way down planned from it (lying, seated, hanging, leaning) is refused, so a
 * composition never jumps from one base to another.
 */

/*
 * The bases a floor law starts from: standing by its own way down, kneeling
 * and crouched by a blend from the displayed entry.
 */
const BASES: readonly IAutoMovieMotionHumanBase.Kind[] = [
  "standing",
  "kneeling",
  "crouched",
];

/*
 * Where a floor law starts: entered standing, the stance it stands in;
 * entered kneeling or crouched, an upright stance over the entry for its
 * geometry and the displayed entry for its way down.
 * Parameter context: The action's context.
 * Parameter action: The law's name, for the refusal.
 * Parameter over: What the stance off the feet stands over.
 * Parameter stood: The stance a standing entry stands in.
 * Returns: The start.
 * `base` for a base the law has no way down from
 * (`standing`).
 */
export function prepareFloorEntryReference(
  context: Pick<IAutoMovieMotionHumanActionContext, "body" | "entry">,
  action: string,
  over: "hips" | "feet",
  stood: () => IAutoMovieMotionHumanPosture,
): IFloorEntryStart {
  if (isStanding(context, action))
    return { standing: stood(), entered: null };
  const entered: IAutoMovieMotionHumanPosture = readFloorEntryPosture(context);
  return { standing: referenceFrom(context, over, entered), entered };
}

/*
 * Whether a floor law is entered standing, refusing a base it has no way down
 * from.
 * Parameter context: The action's context.
 * Parameter action: The law's name, for the refusal.
 * Returns: `true` standing, `false` kneeling or crouched.
 * `base` on `base` for any other base, naming it and
 * the accepted ones.
 */
function isStanding(
  context: Pick<IAutoMovieMotionHumanActionContext, "entry">,
  action: string,
): boolean {
  const kind: IAutoMovieMotionHumanBase.Kind = context.entry.base.kind;
  if (kind === "standing") return true;
  if (kind === "kneeling" || kind === "crouched") return false;
  throw new AutoMovieMotionHumanRefusal({
    kind: "base",
    axis: "base",
    value: kind,
    feasible: { kind: "alternatives", values: [...BASES] },
    reason: `${action} gets down onto the floor from standing, kneeling or crouched, and the body is ${kind} where it starts`,
    fix: "end the act before it on the feet or on the hands and knees; getting up from lying, sitting or hanging is not in the vocabulary yet",
  });
}

/*
 * An upright stance at the entry, the reference a floor law measures its
 * geometry from when the body is not standing: over the floor under the
 * entry's hips, or under the middle of its ankles, heading the entry's way.
 * It is only the law's measure and is never shown, since the law blends from
 * the displayed entry (`stand.posture` at a floor point read off it).
 */
function referenceFrom(
  context: Pick<IAutoMovieMotionHumanActionContext, "body" | "entry">,
  over: "hips" | "feet",
  entered: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
  const at: IAutoMovieVector3 =
    over === "hips"
      ? prepareHips(context.body)(entered)
      : AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(
            context.entry.feet.left.ankle,
            context.entry.feet.right.ankle,
          ),
          0.5,
        );
  return prepareStandPosture(context.body)(
    { x: at.x, y: 0, z: at.z },
    context.entry.posture.yaw,
  );
}
