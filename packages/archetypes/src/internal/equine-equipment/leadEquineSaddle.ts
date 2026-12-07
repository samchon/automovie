import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { type AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { EQUINE_SADDLE_HELD } from "./EQUINE_SADDLE_HELD";
import { EQUINE_SADDLE_LEAD } from "./EQUINE_SADDLE_LEAD";

/**
 * Lay the lead rope's held run beside the head on the equid's left, up to the
 * halter, with its `lead` contact.
 *
 * @param builder The equid under construction.
 * @param nose The rig's nose.
 * @param h The height at the withers, metres.
 */
export function leadEquineSaddle(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  nose: IAutoMovieVector3,
  h: number,
): void {
  const held: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0.25,
    nose.y - 0.35,
    nose.z - 0.05,
  );
  const halter: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0.03 * h,
    nose.y,
    nose.z - 0.05 * h,
  );
  builder.affordance({
    id: "lead",
    kind: "rein",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      held,
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.subtract(halter, held),
    ),
    extent: null,
    grip: "power",
    aperture: EQUINE_SADDLE_LEAD,
    length: EQUINE_SADDLE_HELD.lead,
  });
  builder.span(
    "lead",
    {
      type: "affordance",
      affordance: "lead",
      overhang: EQUINE_SADDLE_HELD.lead / 2,
    },
    builder.anchor("head", halter),
    EQUINE_SADDLE_LEAD / 2,
    { color: "#d8d2c4", share: 0 },
  );
}
