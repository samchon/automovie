import type {
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { IHumanSupportWindow as IWindow } from "./IHumanSupportWindow";

/**
 * The contacts an action declares open at a film second, grips and strikes
 * aside; both feet on the ground before any action.
 */
export function prepareReadHumanSupports(
  segment:
    | Pick<IAutoMovieMotionHumanSegment, "offset" | "motion">
    | undefined,
  height: number = 0,
): (t: number) => IAutoMovieMotionHumanEntryState.ISupport[] {
  if (segment === undefined)
    return (): IAutoMovieMotionHumanEntryState.ISupport[] => [
      { part: "leftFoot", kind: "plant", support: { kind: "ground", ...(height === 0 ? {} : { height }) } },
      { part: "rightFoot", kind: "plant", support: { kind: "ground", ...(height === 0 ? {} : { height }) } },
    ];
  const { offset }: Pick<IAutoMovieMotionHumanSegment, "offset"> = segment;
  const { end: total, events }: IAutoMovieMotionHumanSegment["motion"] =
    segment.motion;
  const takeoff: number | undefined =
    segment.motion.ends?.kind === "airborne" ? offset + total : undefined;
  const clock: Map<number, number> = new Map();
  for (const { time } of events) clock.set(time / total, offset + time);
  // A named cut and the contact at its event share the same film second,
  // even when converting that contact's share back to seconds rounds away
  // from the event. Unnamed boundaries keep their authored shares.
  function at(share: number): number {
    return clock.get(share) ?? offset + share * total;
  }
  // A pure hang (no non-grip terminal support such as ladder rung foot plants)
  // is borne solely by its prop grips, so retain them as entered supports.
  const hanging: boolean =
    segment.motion.ends?.kind === "hanging" &&
    !segment.motion.contacts.some(
      ({ kind, end }: IAutoMovieMotionHumanPreparedContact): boolean =>
        kind !== "strike" && kind !== "grip" && end >= 1,
    );
  const windows: readonly IWindow[] = segment.motion.contacts
    .filter(
      ({ kind, support }: IAutoMovieMotionHumanPreparedContact): boolean =>
        kind !== "strike" &&
        (kind !== "grip" || (hanging && support.kind === "prop")),
    )
    .map(
      ({
        start,
        end,
        ...contact
      }: IAutoMovieMotionHumanPreparedContact): IWindow => ({
        start: at(start),
        // A terminal support stays open unless the action ends airborne.
        end: end >= 1 ? Infinity : at(end),
        contact,
      }),
    );
  return (t: number): IAutoMovieMotionHumanEntryState.ISupport[] => {
    if (takeoff !== undefined && t >= takeoff) return [];
    const time: number = Math.max(offset, t);
    return windows
      .filter(
        (window: IWindow): boolean =>
          window.start <= time && time < window.end,
      )
      .map(
        ({
          contact,
        }: IWindow): IAutoMovieMotionHumanEntryState.ISupport => contact,
      );
  };
}
