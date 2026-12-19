import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { HALF } from "../model-laws/HALF";
import { EQUINE_SADDLE_HELD } from "./EQUINE_SADDLE_HELD";
import { EQUINE_SADDLE_LEAD } from "./EQUINE_SADDLE_LEAD";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";

/** A lead rope held beside the head on the equid's left, up to the halter. */
export function declareEquineLead({ d }: IEquineTackProps): IEquineTackForm {
  const nose = { part: "head", align: { y: "max" }, axes: "model" } as const;
  const halter: IAutoMovieModelAnchor = {
    ...nose,
    offset: {
      x: AutoMovieCoreModelCompiler.derive(
        { terms: [{ factor: 0.03, powers: { withersHeight: 1 } }] },
        { withersHeight: d.withersHeight },
      ),
      z: AutoMovieCoreModelCompiler.derive(
        { terms: [{ factor: -0.05, powers: { withersHeight: 1 } }] },
        { withersHeight: d.withersHeight },
      ),
    },
  };
  return {
    sites: [
      {
        id: "lead",
        kind: "rein",
        symmetry: "round",
        at: {
          ...nose,
          offset: { x: 0.25, y: -0.35, z: -0.05 },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { to: halter } },
        },
        grip: "power",
        aperture: EQUINE_SADDLE_LEAD,
        length: EQUINE_SADDLE_HELD.lead,
        // A handler holds it, so it does not turn with the head.
        rides: null,
      },
    ],
    lines: [
      {
        id: "lead",
        from: {
          part: null,
          contact: "lead",
          overhang: AutoMovieCoreModelCompiler.derive(HALF, {
            a: EQUINE_SADDLE_HELD.lead,
          }),
        },
        to: halter,
        radius: AutoMovieCoreModelCompiler.derive(HALF, {
          a: EQUINE_SADDLE_LEAD,
        }),
        color: "#d8d2c4",
        share: 0,
      },
    ],
  };
}
