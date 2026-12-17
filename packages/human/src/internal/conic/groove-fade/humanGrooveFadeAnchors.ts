import type { AutoMovieHumanGrooveFade } from "../../../generation/body/surface/AutoMovieHumanGrooveFade";
import { humanGrooveFadeAdmit } from "./humanGrooveFadeAdmit";

/**
 * A back median groove's anchors on the `+v` side of a section whose crests reach `back` mm behind the path.
 *
 * @param groove The groove.
 * @param back The crests' reach along `-u`, mm.
 */
export function humanGrooveFadeAnchors(
  groove: AutoMovieHumanGrooveFade.IGroove,
  back: number,
): IAnchors {
  humanGrooveFadeAdmit(groove);
  if (back <= groove.depth)
    throw new Error("groove fade: the groove is deeper than its section's reach");
  return {
    crest: [-back, groove.half],
    inflection: [-back + groove.depth / 2, groove.half / 2],
    heading: -Math.PI / 2 + groove.turn,
    floor: [-back + groove.depth, 0],
  };
}

type IAnchors = AutoMovieHumanGrooveFade.IAnchors;
