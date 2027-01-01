import type { IAutoMoviePartMount, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeHalter } from "../../../templates/animals/AutoMovieArchetypeHalter";
import { AutoMovieArchetypeAnimalTack } from "../../../templates/animals/AutoMovieArchetypeAnimalTack";

/** Mount a halter onto a wearer's head site with clearance settling off the head solid. */
export function attachHalter(
  wearer: IAutoMoviePartMount["wearer"],
  options: AutoMovieArchetypeHalter.IAttachOptions = {},
): IAutoMoviePartUse {
  const { site = "headgear", frame, clearParts = ["head"], toward = [0, 0, -1], gap = 0.002, location, ...part } = options;
  return AutoMovieArchetypePart.use(AutoMovieArchetypeAnimalTack.halter(part), {
    attach: AutoMovieArchetypePart.attach({
      wearer,
      target: "site",
      id: site,
      frame: frame ?? AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []),
      clear: { parts: clearParts, toward, gap },
      ...(location !== undefined ? { location } : {}),
    }),
  });
}
