import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";
import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import type { ITackForm } from "./ITackForm";
import type { ITackWearer } from "./ITackWearer";
import { declareHeldCord } from "./declareHeldCord";
import { measureTack } from "./measureTack";

/**
 * A lead rope held beside the head on the animal's left, up to the halter.
 *
 * The held run stays where it is, and the rope is drawn taut or in the curve of its
 * `length`. With its author's `cord` it is a limp cord, fast to the halter's ring.
 */
export function declareLead(
  d: ITackWearer,
  { grip, length, cord }: AutoMovieArchetypeEquid.ILead,
): ITackForm {
  const { diameter, ring, hand } = d.fit.lead;
  const color: string = d.colors.lead;
  const nose = { part: "head", align: { y: "max" }, axes: "model" } as const;
  const halter: ITackForm.Bound<IAutoMovieModelAnchor> = {
    ...nose,
    offset: {
      x: MEASURE.times(ring.x, d.withersHeight),
      z: MEASURE.times(ring.z, d.withersHeight),
    },
  };
  const out = { x: 1, y: 0, z: 0 };
  const held: ITackForm.Bound<IAutoMovieModelAnchor> = {
    ...nose,
    offset: hand,
    facing: { out, along: { to: halter } },
  };
  const fast = { id: "leadRing", at: halter } as const;
  const hanging: Readonly<Record<string, number>> = length === undefined
    ? {}
    : { length };
  const measured = measureTack("lead", { grip, ...hanging });
  if (cord) {
    const rope: ITackForm = declareHeldCord({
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
          overhang: MEASURE.times(0.5, grip),
        },
        to: halter,
        ...(length === undefined ? {} : { length }),
        radius: MEASURE.times(0.5, diameter),
        color,
        share: 0,
      },
    ],
  };
}
