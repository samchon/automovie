import type {
  IAutoMovieMotionHumanVerdicts as Human,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

export function placeFinding(
  reader: Reader,
  subject: string,
  time: number,
  check: string,
  where: string,
  value: number,
  limit: number,
  owner: string = subject,
): Human.IFinding {
  let active: Reader.IAction | undefined;
  for (const action of reader.actions) {
    if (
      action.performer !== owner ||
      action.interval.start > time ||
      action.interval.end < time
    )
      continue;
    if (!active || action.interval.start >= active.interval.start)
      active = action;
  }
  let instance = 0;
  if (active) for (const action of reader.actions) {
    if (action.performer === owner && action.action === active.action)
      instance++;
    if (action === active) break;
  }
  return {
    subject,
    time,
    check,
    where,
    value,
    limit,
    act: active?.action ?? "",
    instance,
  };
}
