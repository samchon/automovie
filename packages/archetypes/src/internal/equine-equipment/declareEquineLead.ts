import type { IAutoMovieModelAnchor } from "@automovie/interface";

import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackWearer } from "./IEquineTackWearer";
import { declareHeldCord } from "./declareHeldCord";
import { measureEquineTack } from "./measureEquineTack";

/**
 * A lead rope held beside the head on the animal's left, up to the halter.
 *
 * The held run stays where it is, and the rope is drawn taut or in the curve of its
 * `length`. With its author's `cord` it is a limp cord, fast to the halter's ring.
 */
export function declareEquineLead(
  d: IEquineTackWearer,
  { grip, length, cord }: AutoMovieArchetypeEquine.ILead,
): IEquineTackForm {
  const { diameter, ring, hand } = d.fit.lead;
  const color: string = d.colors.lead;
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
  const hanging: Readonly<Record<string, number>> = length === undefined ? {} : { length };
  const measured = measureEquineTack("lead", { grip, ...hanging });
  if (cord) {
    const rope: IEquineTackForm = declareHeldCord({
      id: "lead",
      site: "lead",
      held: fast.id,
      cord,
      hand: held,
      ring: halter,
      out,
      diameter,
      grip,
      color,
    });
    return { ...rope, ...measured, sites: [...(rope.sites ?? []), fast] };
  }
  return {
    ...measured,
    sites: [
      {
        id: "lead",
        symmetry: "round",
        at: held,
        aperture: diameter,
        length: grip,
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
          overhang: grip / 2,
        },
        to: halter,
        ...(length === undefined ? {} : { length }),
        radius: diameter / 2,
        color,
        share: 0,
      },
    ],
  };
}
