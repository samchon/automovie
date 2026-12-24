import type { IAutoMovieModelAnchor } from "@automovie/interface";

import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";
import { declareHeldCord } from "./declareHeldCord";

/**
 * A lead rope held beside the head on the equid's left, up to the halter.
 *
 * With its author's `leadCord` it is a limp cord, fast to the halter's ring.
 * Without it, the held run stays where it is and the rope is drawn taut.
 */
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
  const out = { x: 1, y: 0, z: 0 };
  const held: IAutoMovieModelAnchor = {
    ...nose,
    offset: hand,
    facing: { out, along: { to: halter } },
  };
  const fast = { id: "leadRing", at: halter } as const;
  if (d.leadCord) {
    const rope: IEquineTackForm = declareHeldCord({
      id: "lead",
      site: "lead",
      held: fast.id,
      cord: d.leadCord,
      hand: held,
      ring: halter,
      out,
      diameter,
      grip: d.leadGrip,
      color: ROPE,
    });
    return { ...rope, sites: [...(rope.sites ?? []), fast] };
  }
  return {
    sites: [
      {
        id: "lead",
        symmetry: "round",
        at: held,
        aperture: diameter,
        length: d.leadGrip,
        // A handler holds it, so it does not turn with the head.
        rides: null,
      },
      fast,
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
        color: ROPE,
        share: 0,
      },
    ],
  };
}

/** The lead's cotton. */
const ROPE: string = "#d8d2c4";
