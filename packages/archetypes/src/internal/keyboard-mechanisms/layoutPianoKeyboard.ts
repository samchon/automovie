import { AutoMovieCoreVector3 } from "@automovie/core";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeUprightPiano as Piano } from "../../music/AutoMovieArchetypeUprightPiano";
import type { UprightPianoKeyboardDrawn } from "./UprightPianoKeyboardDrawn";

/** Locate the key tops from the case front, preserving the construction's order of operations. */
export function layoutPianoKeyboard(
  d: Pick<UprightPianoKeyboardDrawn, "depth" | "keyLength" | "keyHeight" | "dip">,
): Piano.IKeyboard & { back: number } {
  const length: number = d.keyLength!;
  const back: number = d.depth! - length;
  return {
    back,
    keybed: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, d.keyHeight!, back + length / 2),
    ),
    dip: d.dip!,
  };
}
