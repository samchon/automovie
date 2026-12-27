import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeFork } from "../../models/props/household/AutoMovieArchetypeFork";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { tinesForm } from "../device-parts/tinesForm";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";

/** The plate of a fork from its narrow neck to its thinned tines. */
export function detailFork(
  { tines = 4, tineGap = 1 }: Pick<AutoMovieArchetypeFork.IParams, "tines" | "tineGap">,
): AutoMovieArchetypeDetail.ISelection<HandToolDrawDimension>["drawings"] {
  const blade = quantity<HandToolDrawDimension>("blade");
  return [
    {
      part: "tines",
      form: tinesForm<HandToolDrawDimension>({
        teeth: tines,
        gap: tineGap,
        width: quantity("bladeWidth"),
        root: difference(blade, quantity("tineLength")),
        end: blade,
        thickness: quantity("sheet"),
        tip: 0.5,
        neck: 0.3,
        hollow: 1,
      }),
    },
  ];
}
