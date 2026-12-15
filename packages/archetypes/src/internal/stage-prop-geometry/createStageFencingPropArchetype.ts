import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeStageFencingProp } from "../../props/equipment/AutoMovieArchetypeStageFencingProp";
import { refuseArchetypeVariant } from "../seeded-parameters/refuseArchetypeVariant";
import type { IStageBladeConstructionProfile } from "./IStageBladeConstructionProfile";
import { STAGE_FENCING_PROP_KINDS } from "./STAGE_FENCING_PROP_KINDS";
import { STAGE_FENCING_PROP_SABRE_EDGE } from "./STAGE_FENCING_PROP_SABRE_EDGE";
import { buildStageBladeConstruction } from "./buildStageBladeConstruction";
import { roundGuardStageBladeConstruction } from "./roundGuardStageBladeConstruction";

/** Padded fencing stage prop. */
export function createStageFencingPropArchetype(
  params: AutoMovieArchetypeStageFencingProp.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageFencingProp.Affordance,
  AutoMovieArchetypeStageFencingProp.Dimension
> {
  const kind: AutoMovieArchetypeStageFencingProp.Kind = params.kind;
  if (!STAGE_FENCING_PROP_KINDS.includes(kind))
    return refuseArchetypeVariant("stageFencingProp", "kind", kind, STAGE_FENCING_PROP_KINDS);
  return buildStageBladeConstruction(
    kind,
    params,
    seed,
    false,
    (builder, profile) => {
      roundGuardStageBladeConstruction(builder, profile);
      if (kind === "sabre") {
        const {
          gripLength,
          guardRadius,
          guardDepth,
        }: IStageBladeConstructionProfile = profile;
        builder.rod(
          "guardBow",
          guardDepth,
          AutoMovieCoreVector3.create(guardRadius * 0.82, gripLength, 0),
          AutoMovieCoreVector3.create(guardRadius * 0.45, guardDepth, 0),
          { color: "#6f6687", round: true },
        );
      }
    },
    kind === "sabre" ? STAGE_FENCING_PROP_SABRE_EDGE : undefined,
  );
}
