import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeUprightPiano as Piano } from "../../music/AutoMovieArchetypeUprightPiano";
import { drawInstrument } from "../instrument-construction/drawInstrument";
import { layoutPianoKeyboard } from "./layoutPianoKeyboard";

/** Resolve the playing surface and travel without emitting the 88 key mechanisms. */
export function readPianoKeyboard(
  params: Piano.IParams = {},
  seed?: number,
): AutoMovieArchetype.IAdmission<Piano.IKeyboard> {
  const admitted: ReturnType<typeof drawInstrument> = drawInstrument(
    "uprightPiano",
    params,
    seed,
  );
  if (!admitted.success) return admitted;
  const { keybed, dip } = layoutPianoKeyboard(admitted.value.dimensions);
  return { success: true, value: { keybed, dip } };
}
