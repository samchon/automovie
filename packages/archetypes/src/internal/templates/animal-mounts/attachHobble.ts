import type { IAutoMoviePartMount, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeHobble } from "../../../templates/animals/AutoMovieArchetypeHobble";
import { AutoMovieArchetypeAnimalTack } from "../../../templates/animals/AutoMovieArchetypeAnimalTack";

/** Mount a fore hobble onto a wearer's cannon/hoof site with clearance settling. */
export function attachHobble(
  wearer: IAutoMoviePartMount["wearer"],
  options: AutoMovieArchetypeHobble.IAttachOptions = {},
): IAutoMoviePartUse {
  const { site = "leftForeHoof", frame, clearParts = ["leftForeCannon", "rightForeCannon"], toward = [0, 0, -1], gap = 0.002, location, ...part } = options;
  return AutoMovieArchetypePart.use(AutoMovieArchetypeAnimalTack.hobble(part), {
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
