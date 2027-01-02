import type { IAutoMoviePartMount, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeQuadrupedLead } from "../../../templates/animals/AutoMovieArchetypeQuadrupedLead";
import { AutoMovieArchetypeAnimalTack } from "../../../templates/animals/AutoMovieArchetypeAnimalTack";

/** Mount a quadruped collar and lead onto a wearer's neck/poll site with clearance settling. */
export function attachQuadrupedLead(
  wearer: IAutoMoviePartMount["wearer"],
  options: AutoMovieArchetypeQuadrupedLead.IAttachOptions = {},
): IAutoMoviePartUse {
  const { site = "poll", frame, clearParts = ["neck"], toward = [0, 0, -1], gap = 0.002, location, ...part } = options;
  return AutoMovieArchetypePart.use(AutoMovieArchetypeAnimalTack.lead(part), {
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
