import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedLead } from "../../animals/AutoMovieArchetypeQuadrupedLead";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeError } from "@automovie/interface";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import { prepareAnnularFitting } from "../equine-equipment/prepareAnnularFitting";
import { reportArchetypeDrawError } from "../seeded-parameters/reportArchetypeDrawError";
import type { IQuadrupedLeadPlan } from "./IQuadrupedLeadPlan";

/**
 * Admit one neck and retain its independent fixed-size assembly plan.
 */
export function prepareQuadrupedLeadPlan(
  rig: Pick<AutoMovieArchetypeQuadrupedBody.IRig, "neck" | "poll" | "neckRadius">,
  tack: AutoMovieArchetypeQuadrupedLead.IParams,
  archetype: string,
): IQuadrupedLeadPlan;
export function prepareQuadrupedLeadPlan(
  rig: Pick<AutoMovieArchetypeQuadrupedBody.IRig, "neck" | "poll" | "neckRadius">,
  tack: AutoMovieArchetypeQuadrupedLead.IParams,
  archetype: string,
  errors: IAutoMovieArchetypeError[],
): IQuadrupedLeadPlan | undefined;
export function prepareQuadrupedLeadPlan(
  rig: Pick<AutoMovieArchetypeQuadrupedBody.IRig, "neck" | "poll" | "neckRadius">,
  tack: AutoMovieArchetypeQuadrupedLead.IParams,
  archetype: string,
  errors?: IAutoMovieArchetypeError[],
): IQuadrupedLeadPlan | undefined {
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    rig.poll,
    rig.neck,
  );
  const length: number = AutoMovieEngineVector3.length(axis);
  if (length <= 0 || rig.neckRadius <= 0)
    throw new RangeError("A collar plan requires an actual positive neck");
  const initial: number | undefined = errors?.length;
  for (const key of [
    "width",
    "thickness",
    "leadLength",
    "leadRadius",
  ] as const)
    if (tack[key] <= 0 || (key === "width" && tack[key] > length))
      reportArchetypeDrawError(errors, createArchetypeError({
        kind: "parameter",
        archetype,
        axis: `collar.${key}`,
        value: tack[key],
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: key === "width" ? length : null,
          unit: "m",
          open: "minimum",
        },
        reason:
          "authored tack lengths must be positive and the collar must fit the actual neck",
        fix: "supply positive lengths and shorten the collar to fit its neck",
      }));

  // An infinite diameter marks overflow of doubling the radius.
  if (2 * tack.leadRadius === Infinity)
    reportArchetypeDrawError(errors, createArchetypeError({
      kind: "parameter",
      archetype,
      axis: "collar.leadRadius",
      value: tack.leadRadius,
      feasible: null,
      reason: "the lead diameter exceeds the representable grip aperture",
      fix: "reduce the lead radius",
    }));
  if (errors?.length !== initial) return undefined;

  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(rig.neck, rig.poll),
    0.5,
  );
  const half: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    axis,
    tack.width / (2 * length),
  );
  const attached: IAutoMovieVector3 = {
    ...centre,
    x: rig.neckRadius + tack.thickness,
  };
  const end: IAutoMovieVector3 = {
    ...attached,
    x: attached.x + tack.leadLength,
  };
  return {
    from: AutoMovieEngineVector3.subtract(centre, half),
    to: AutoMovieEngineVector3.add(centre, half),
    collar: prepareAnnularFitting(
      rig.neckRadius,
      rig.neckRadius + tack.thickness,
      tack.width,
    ),
    attached,
    end,
    radius: tack.leadRadius,
    length: tack.leadLength,
    aperture: 2 * tack.leadRadius,
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(attached, end),
        0.5,
      ),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
  };
}
