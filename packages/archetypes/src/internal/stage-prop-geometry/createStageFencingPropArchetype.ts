import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { STAGE_FENCING_PROP_SABRE_EDGE } from "./STAGE_FENCING_PROP_SABRE_EDGE";
import { buildStageBladeConstruction } from "./buildStageBladeConstruction";
import { roundGuardStageBladeConstruction } from "./roundGuardStageBladeConstruction";
import type { IStageBladeConstructionProfile } from "./IStageBladeConstructionProfile";


import { AutoMovieArchetypeStageFencingProp } from "../../props/AutoMovieArchetypeStageFencingProp";

/** Padded fencing stage prop. */
export function createStageFencingPropArchetype(
  params: AutoMovieArchetypeStageFencingProp.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStageFencingProp.Affordance,
  AutoMovieArchetypeStageFencingProp.Dimension
> {
  const kind: AutoMovieArchetypeStageFencingProp.Kind = params.kind;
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
          AutoMovieEngineVector3.create(guardRadius * 0.82, gripLength, 0),
          AutoMovieEngineVector3.create(guardRadius * 0.45, guardDepth, 0),
          { color: "#6f6687", round: true },
        );
      }
    },
    kind === "sabre" ? STAGE_FENCING_PROP_SABRE_EDGE : undefined,
  );
}
