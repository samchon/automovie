import type { AutoMovieHumanGrooveFade } from "../../../generation/AutoMovieHumanGrooveFade";

import type { IGroove } from "./IGroove";
import { admit } from "./admit";

type IAnchors = AutoMovieHumanGrooveFade.IAnchors;

export function anchors(groove: IGroove, back: number): IAnchors {
  admit(groove);
  if (back <= groove.depth) throw new Error("groove fade: the groove is deeper than its section's reach");
  return {
    crest: [-back, groove.half],
    inflection: [-back + groove.depth / 2, groove.half / 2],
    heading: -Math.PI / 2 + groove.turn,
    floor: [-back + groove.depth, 0],
  };
}
