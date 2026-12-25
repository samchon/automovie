import type { IAutoMovieDirections } from "@automovie/interface";

import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import { bounded } from "../../../internal/statement/bounded";
import type { fingerBends } from "./fingerBends";
import type { handAt } from "./handAt";
import type { handCase } from "./handCase";

/** The left palm at a place and the right one flat on it, finger along finger. */
export function joinedPalms(fingers: fingerBends.IFingers, place: handAt.IPlace): Pick<handCase.IStroke, "hands" | "meets"> {
  return { hands: { left: { fingers, at: place }, right: { fingers } }, meets: [["rightPalm", facing(onPart("a", "leftPalm")), FLAT]] };
}

/** Palms lie on each other within ten degrees. */
const TEN = bounded(10);
const FLAT: IAutoMovieDirections = { turnX: TEN, turnY: TEN, turnZ: TEN };
