import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { aidContact } from "./aidContact";

/** A hand may turn around a cylindrical grip's local +X, the axis of the span. */
export function roundGrip(
  at: IObjectPart.Point,
  lay: keyof typeof BAR_LAYS,
  length: IObjectPart.Measure,
  radius: IObjectPart.Measure,
  more: Pick<IObjectPart.ISite, "matter" | "on">,
): IObjectPart.ISite {
  return aidContact({ ...more, at, turn: BAR_LAYS[lay].site }, { type: "grip", length, radius });
}
