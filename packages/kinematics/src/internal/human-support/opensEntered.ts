import type { IHumanAction } from "../human-action/IHumanAction";

/** Whether a support begins on what the body bears on entry, because its own bearings start later. */
export function opensEntered(
  { row: { instants, interval } }: IHumanAction, { props: { contacts, stances } }: Extract<IHumanAction.Part, { type: "support" }>,
): boolean {
  function begins(name?: string): boolean {
    return name === undefined || instants.some((instant): boolean => instant.name === name && instant.filmSecond === interval.start);
  }
  return stances ? !begins(stances[0]?.time) : !(contacts ?? []).some(({ start }): boolean => begins(start));
}
