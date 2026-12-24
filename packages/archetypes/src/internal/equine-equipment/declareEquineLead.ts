import type { IAutoMovieModelAnchor } from "@automovie/interface";

import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";

/** A lead rope held beside the head on the equid's left, up to the halter. */
export function declareEquineLead(
  d: IEquineTackProps<"saddle" | "both" | "double" | "trick" | "sidesaddle" | "pack" | "bareback">,
): IEquineTackForm {
  const { diameter, ring, hand } = d.fit.lead;
  const nose = { part: "head", align: { y: "max" }, axes: "model" } as const;
  const halter: IAutoMovieModelAnchor = {
    ...nose,
    offset: {
      x: ring.x * d.withersHeight,
      z: ring.z * d.withersHeight,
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
          offset: hand,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { to: halter } },
        },
        grip: "power",
        aperture: diameter,
        length: d.leadGrip,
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
          overhang: d.leadGrip / 2,
        },
        to: halter,
        radius: diameter / 2,
        color: "#d8d2c4",
        share: 0,
      },
    ],
  };
}
