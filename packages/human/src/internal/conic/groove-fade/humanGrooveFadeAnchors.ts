import type { AutoMovieHumanGrooveFade } from "../../../generation/AutoMovieHumanGrooveFade";
import { humanGrooveFadeAdmit } from "./humanGrooveFadeAdmit";


type IAnchors = AutoMovieHumanGrooveFade.IAnchors;

/**
 * A back median groove's anchors on the `+v` side of a section whose crests reach `back` mm behind the path.
 *
 * @param groove The groove.
 * @param back The crests' reach along `-u`, mm.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The crest stands at the hull's reach, the floor `depth` inside it on the median line, the inflection halfway between them both ways; travelling the section counter-clockwise the outline runs along `-v` at the back, so the inflection heads `turn` inward of `-pi / 2`.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure Three points and one angle.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A groove deeper than its section's reach is refused.
 * @evidence contracts/development/common.md#meaningful-documentation States the chart, the side and the direction of travel.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure map coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one record.
 */
export function humanGrooveFadeAnchors(groove: AutoMovieHumanGrooveFade.IGroove, back: number): IAnchors {
  humanGrooveFadeAdmit(groove);
  if (back <= groove.depth) throw new Error("groove fade: the groove is deeper than its section's reach");
  return {
    crest: [-back, groove.half],
    inflection: [-back + groove.depth / 2, groove.half / 2],
    heading: -Math.PI / 2 + groove.turn,
    floor: [-back + groove.depth, 0],
  };
}
