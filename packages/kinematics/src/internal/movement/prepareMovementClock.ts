import type { IEntityClock } from "./IEntityClock";
import type { IStrideClock } from "./IStrideClock";
import { prepareEntityClock } from "./prepareEntityClock";
import { prepareStrideClock } from "./prepareStrideClock";

export function prepareMovementClock(
  source: IEntityClock["source"], withers?: number, timing?: IStrideClock,
): IEntityClock | null {
  if (source.type === "entity") return prepareEntityClock(source);
  if (source.type === "vehicle") {
    const { guide } = source;
    if (guide.type !== "trajectory" || guide.coasts?.length || guide.slips?.length ||
        guide.cadence !== undefined || guide.rowing || (guide.surface && guide.surface.type !== "plane")) return null;
    const clock = prepareEntityClock({ type: "entity", model: source.model, travels: source.travels,
      course: { type: "trajectory", trajectory: guide.trajectory } });
    return clock && { ...clock, source };
  }
  if ("type" in source.trajectory || source.lameness || source.figures?.length || source.breath ||
      source.footing || source.pull || source.attention?.length || source.twitches?.length ||
      source.tail || source.lean || source.ground?.type === "layer") return null;
  const measured = source.type === "footfalls" ? source.body : undefined;
  if (measured && (!(measured.hip > 0 && measured.withers > 0) || source.ground || source.neck ||
    !Number.isFinite(measured.hip) || !Number.isFinite(measured.withers))) return null;
  const stride = timing ?? prepareStrideClock({ ...source, trajectory: source.trajectory },
    measured?.tempo ?? source.tempo, measured?.withers ?? withers);
  if (!stride) return null;
  return { start: stride.start, end: stride.end, instants: stride.instants, source,
    channels: [], route: stride.route, stride };
}
