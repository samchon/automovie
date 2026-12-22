import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

/** The row of an action with the whole of its movement, where that goes on beneath the action that cuts it. */
export function uncutRow({ row, carry }: Pick<IHumanAction, "row" | "carry">): Reader.IAction {
  const end: number | undefined = carry?.seconds === null
    ? row.instants.find(({ name }) => name === "end")?.filmSecond : undefined;
  return end === undefined || end <= row.interval.end ? row : { ...row, interval: { ...row.interval, end } };
}
