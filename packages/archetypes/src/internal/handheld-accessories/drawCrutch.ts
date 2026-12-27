import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeCrutch } from "../../models/props/equipment/AutoMovieArchetypeCrutch";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/** The flat band of a forearm crutch's cuff. */
export function drawCrutch(): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const wire = quantity<Dimension>("cuffSection");
  const radius = sum<Dimension>(scaled(0.5, quantity("cuffDiameter")), wire);
  const band = (at: number, wide: number) => ({
    at,
    section: {
      type: "ellipse",
      half: [
        [0, scaled(wide, wire)],
        [0, scaled(0.4, wire)],
      ],
      power: 6,
    },
  } as const);
  return [{
    part: "cuff",
    form: {
      type: "finish",
      bodies: [{
        // The square ends of the cuff's last bars, which lean by 22.5 degrees, stand over its middle.
        at: { y: [1, { operator: "*", left: { function: "sin", of: -22.5 }, right: wire }] },
        form: {
          type: "swept",
          spine: { type: "arc", axis: "z", from: 180, to: 360, half: [[0, radius], [0, radius]] },
          stations: [band(0, 1), band(0.06, 1.8), band(0.25, 2.5), band(0.5, 2.7), band(0.75, 2.5), band(0.94, 1.8), band(1, 1)],
        },
      }],
    },
  }];
}

type Dimension = AutoMovieArchetypeCrutch.Dimension;
