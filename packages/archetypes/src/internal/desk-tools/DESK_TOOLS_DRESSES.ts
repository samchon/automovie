import type { AutoMovieArchetypeDeskTools } from "../../models/props/household/AutoMovieArchetypeDeskTools";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { edgedForm } from "../detail-forms/edgedForm";
import { roundedBox } from "../detail-forms/roundedBox";
import { slabForm } from "../detail-forms/slabForm";

/** A sheet of card whose two fore corners are round, by the shares of both sides that the round takes. */
const card = (along: number, across: number): IDetailForm.Dress => slabForm(
  "y",
  [
    [-1, -1],
    [1, -1],
    [1, 1 - across],
    [1 - 0.3 * along, 1 - 0.3 * across],
    [1 - along, 1],
    [along - 1, 1],
    [0.3 * along - 1, 1 - 0.3 * across],
    [-1, 1 - across],
  ],
  [
    [0, 1],
    [1, 1],
  ],
);

/** The visible forms of each kind's straight parts. */
export const DESK_TOOLS_DRESSES: Readonly<
  Record<AutoMovieArchetypeDeskTools.Kind, readonly IDetailForm.Row[]>
> = {
  stapler: [
    [/^pedestal$/, roundedBox(0.2)],
    [/^anvil$/, roundedBox(0.3)],
    [/^staples$/, roundedBox(0.12)],
  ],
  rubberStamp: [
    // A mount with a routed upper edge.
    [/^mount$/, edgedForm("y", "y", 0.12, [[0, 0.03], [0.05, 0], [0.68, 0], [0.7, 0.06], [0.84, 0.09], [0.95, 0.16], [1, 0.24]])],
  ],
  inkPad: [
    [/^trayFloor$/, edgedForm("y", "y", 0.4, [[0, 0.5], [0.15, 0.2], [0.5, 0], [1, 0]])],
    [/^lidTop$/, edgedForm("y", "y", 0.4, [[0, 0], [0.4, 0], [0.75, 0.15], [0.93, 0.4], [1, 0.7]])],
    [/^pad$/, roundedBox(0.15)],
  ],
  fileFolder: [
    [/Cover$/, card(0.065, 0.087)],
    [/^tab$/, card(0.15, 0.8)],
  ],
};
