import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IGaitContact } from "../human-gait/IGaitContact";
import type { IGaitMotion } from "../human-gait/IGaitMotion";
import { prepareStanceReference } from "../human-gait/prepareStanceReference";
import { levelStepLift } from "../human-step-shuffle/levelStepLift";
import { FOOT_BEARING } from "./FOOT_BEARING";
import type { IBearing } from "./IBearing";
import type { IStanceLive } from "./IStanceLive";
import type { IStanceMeasure } from "./IStanceMeasure";
import type { IStancePlaces } from "./IStancePlaces";
import type { ISupportInput } from "./ISupportInput";
import { footPoint } from "./footPoint";
import { stepLift } from "./stepLift";

/**
 * Swing the feet of a supported body from place to place by the swing guide of every gait.
 *
 * @param props.swings Each foot's next bearing by the one it leaves.
 * @param props.guide The root on the film's clock.
 * @returns The ankle of a swinging foot, as the postures tilt it.
 */
export function prepareStanceSwings(props: {
  input: ISupportInput;
  measure: IStanceMeasure;
  places: IStancePlaces;
  bearings: readonly IBearing[];
  swings: ReadonlyMap<IBearing, IBearing>;
  guide: (second: number) => IGaitMotion;
}): IAutoMovieResult<{
  knots: readonly number[];
  read: (side: AutoMovieHumanSide, live: IStanceLive) => IAutoMovieRigidTransform;
}, IAutoMovieCompilerFinding, null> {
  const { input, measure, places: { feet, levels }, bearings, swings, guide } = props;
  const { row: { performer, action, interval: { start } }, end } = input;
  const films: Map<number, number> = new Map([[end - start, end]]);
  function clock(film: number): number {
    films.set(film - start, film);
    return film - start;
  }
  const top: number | undefined = input.crossing &&
    bearings.find(({ part, frame }: IBearing): boolean => part.endsWith("Hand") && frame !== undefined)?.frame?.position.y;
  const contacts: IGaitContact[] = [];
  for (const item of bearings) {
    const place: IAutoMovieRigidTransform | undefined = levels.get(item);
    if (!place) continue;
    const next: IBearing | undefined = swings.get(item);
    let lift: number | undefined = next && (next.lift ?? item.lift);
    if (next && lift === undefined) {
      if (top !== undefined)
        lift = Math.max(0, top - Math.max(place.position.y, levels.get(next)!.position.y)) + FOOT_BEARING;
      else {
        const usual: ReturnType<typeof stepLift> = stepLift(levelStepLift(input.row), input);
        if (!usual.success) return usual;
        lift = usual.value;
      }
    }
    contacts.push({ effector: item.part as "leftFoot" | "rightFoot", start: clock(item.start), end: clock(item.end), place,
      turn: item.pivot ? "free" : "held", flat: true, ...(item.pivot && { about: footPoint(item) === "heel" ? "heel" : "ball" }),
      ...(lift !== undefined && { lift }), ...(next?.apex !== undefined && { apex: clock(next.apex) }) });
  }
  function lead(second: number): IGaitMotion {
    return guide(films.get(second) ?? start + second);
  }
  const opening: IGaitMotion = lead(0), closing: IGaitMotion = lead(end - start);
  const reference: ReturnType<typeof prepareStanceReference> = prepareStanceReference({
    performer, feet: measure.feet, entry: { root: { position: opening.position, heading: opening.heading }, feet: measure.entry.feet },
    plans: [{ start, action, lift: FOOT_BEARING, film: (second: number): number | undefined => films.get(second),
      plan: { seconds: end - start, contacts, guide: lead, end: { position: closing.position, heading: closing.heading }, events: [] } }] });
  return { success: true, value: { knots: reference.keys,
    read: (side: AutoMovieHumanSide, live: IStanceLive): IAutoMovieRigidTransform => {
      const { position, rotation }: IAutoMovieRigidTransform = reference.foot(side, live.second, live.left ? "left" : "right").ankle;
      return feet!.raise(side, { position, rotation }, live);
    } } };
}
