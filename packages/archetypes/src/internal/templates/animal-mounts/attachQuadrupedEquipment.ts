import type { IAutoMoviePartMount, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../../templates/animals/AutoMovieArchetypeQuadrupedEquipment";
import { AutoMovieArchetypeAnimalTack } from "../../../templates/animals/AutoMovieArchetypeAnimalTack";

/** Mount quadruped yoke/pack equipment onto a wearer's site with clearance settling off the trunk. */
export function attachQuadrupedEquipment(
  wearer: IAutoMoviePartMount["wearer"],
  options: AutoMovieArchetypeQuadrupedEquipment.IAttachOptions = {},
): IAutoMoviePartUse {
  const { site = "saddle", frame, clearParts = ["trunk"], toward = [0, 1, 0], gap = 0.002, location, ...part } = options;
  return AutoMovieArchetypePart.use(AutoMovieArchetypeAnimalTack.equipment(part), {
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
