import type { IAutoMoviePartMount, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeLoadMount } from "../../../templates/animals/AutoMovieArchetypeLoadMount";
import { AutoMovieArchetypeLoadCarrier } from "../../../templates/animals/AutoMovieArchetypeLoadCarrier";

/** Mount a load mount onto a wearer's back/saddle site with clearance settling off the trunk. */
export function attachLoadMount(
  wearer: IAutoMoviePartMount["wearer"],
  options: AutoMovieArchetypeLoadMount.IAttachOptions,
): IAutoMoviePartUse {
  const { site = "saddle", frame, clearParts = ["trunk"], toward = [0, 1, 0], gap = 0.002, location, ...part } = options;
  return AutoMovieArchetypePart.use(AutoMovieArchetypeLoadCarrier.part(part), {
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
