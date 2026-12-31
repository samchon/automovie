import type { IAutoMovieModelYieldSheet } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";

/** Sew the four corners of each upright panel to its tray, leaving the floor rigid. */
export function sewnWalls(
  pieces: Record<string, IObjectPart.IPiece>,
  sheet: Pick<IAutoMovieModelYieldSheet, "fabric" | "source"> | undefined,
  tray?: "back" | "lid",
): Record<string, IObjectPart.IPiece> {
  if (sheet === undefined) return pieces;
  const across: string[] = tray === undefined ? ["front", "back"] : [`${tray}Panel`];
  const ends: string[] = tray === undefined ? ["left", "right"] : [`${tray}Left`, `${tray}Right`];
  for (const name of [...across, ...ends]) {
    const piece: IObjectPart.IPiece = pieces[name]!;
    const { shape, at } = piece;
    if (shape.type !== "box" || at === undefined) continue;
    const corner = (side: 1 | -1, up: 1 | -1) => {
      const own: IObjectPart.Point = [
        across.includes(name) ? scaled<string>(scaled<never>(side, 0.5), shape.width) : 0,
        scaled<string>(scaled<never>(up, 0.5), shape.height),
        ends.includes(name) ? scaled<string>(scaled<never>(side, 0.5), shape.depth) : 0,
      ];
      return {
        own,
        at: [sum<string>(at[0], own[0]), sum<string>(at[1], own[1]), sum<string>(at[2], own[2])] as const,
      };
    };
    const base = corner(-1, -1);
    pieces[name] = {
      ...piece,
      yields: { type: "sheet", along: "y", fabric: sheet.fabric, source: sheet.source },
      mount: base.own,
      at: base.at,
      pins: { bottom: corner(1, -1), upper: corner(-1, 1), opposite: corner(1, 1) },
    };
  }
  return pieces;
}
