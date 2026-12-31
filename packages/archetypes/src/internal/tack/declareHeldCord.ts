import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";
import type { AutoMovieArchetypeQuadrupedLead } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedLead";
import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { weighedCordOf } from "../yielding-parts/weighedCordOf";
import type { ITackForm } from "./ITackForm";

/**
 * A limp cord from a ring on the head to a hand, and the run that the hand takes.
 *
 * The cord lies straight at rest and runs on behind the hand by half of the held run.
 * Only its ring is fast, so its other end falls until a hand takes the site on it.
 */
export function declareHeldCord(props: {
  /** Id of the part. */
  id: string;
  /** Id of the site that a hand takes. */
  site: AutoMovieArchetypeEquid.TackAffordance;
  /** Id of the site at the ring. */
  held: AutoMovieArchetypeEquid.TackAffordance;
  cord: AutoMovieArchetypeQuadrupedLead.ICord;
  /** Middle of the held run at rest. */
  hand: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string>;
  ring: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string>;
  /** Where the held run faces, in the model's axes. */
  out: IAutoMovieVector3;
  diameter: number;
  /** Length of the held run, metres. */
  grip: number;
  color: string;
}): ITackForm {
  const { id, site, held, cord, hand, ring, out, diameter, grip, color } = props;
  const run: string = `${id}-run`;
  const radius = MEASURE.times(0.5, diameter);
  return {
    parts: [
      {
        // The line from the hand to the ring, along which the cord goes on.
        id: run,
        envelope: true,
        shape: { type: "strut", radius, from: hand, to: ring },
      },
      {
        id,
        color,
        ...weighedCordOf(cord, [held]),
        shape: {
          type: "strut",
          radius,
          from: { part: run, align: { y: "min" }, offset: { y: MEASURE.times(-0.5, grip) } },
          to: ring,
        },
      },
    ],
    sites: [
      {
        id: site,
        symmetry: "round",
        at: {
          part: id,
          align: { y: "min" },
          axes: "model",
          facing: { out, along: "y" },
          reach: { x: MEASURE.times(0.5, grip) },
        },
        aperture: diameter,
        length: grip,
      },
    ],
    carried: { head: [id] },
  };
}
