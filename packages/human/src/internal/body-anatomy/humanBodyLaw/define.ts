import type { IAutoMovieHumanBodyLane, IAutoMovieHumanBodyLaw, IAutoMovieHumanBodyPreparation, IAutoMovieHumanHeadLane, IAutoMovieHumanParameters, IAutoMovieHumanSourceRealization } from "@automovie/interface";
import { AutoMovieHumanBodyAnatomy } from "../../../generation/AutoMovieHumanBodyAnatomy";
import { AutoMovieHumanBodyLane } from "../../../generation/AutoMovieHumanBodyLane";
import { AutoMovieHumanBodyPreparation } from "../../../generation/AutoMovieHumanBodyPreparation";
import { AutoMovieHumanHeadLane } from "../../../generation/AutoMovieHumanHeadLane";

import { prepare } from "./prepare";

export function define(
  params: IAutoMovieHumanParameters,
  prepared?: IAutoMovieHumanBodyPreparation.IOutput,
): IAutoMovieHumanBodyLaw.IDefinition {
  const context: IAutoMovieHumanBodyPreparation.IOutput =
    prepared ?? prepare(params);
  const headLane: IAutoMovieHumanHeadLane.IOutput =
    AutoMovieHumanHeadLane.create(
      context.headInputs,
      AutoMovieHumanBodyAnatomy.sexOf(params),
      context.neckSource,
      context.head,
    );
  const body = AutoMovieHumanBodyPreparation.bodyInput(context);
  const trunk = AutoMovieHumanBodyPreparation.trunkSource(context, body);
  const lane: IAutoMovieHumanBodyLane.IDefinition =
    AutoMovieHumanBodyLane.define({
      ...body,
      preparedTrunk: trunk,
      preparedSources: context.rawSources,
      head: headLane,
    });
  const rawSources: Map<string, IAutoMovieHumanSourceRealization> =
    new Map(context.rawSources);
  for (const source of lane.sources)
    if (source.result.loft !== null)
      rawSources.set(source.name, source.result);
  return {
    lane,
    prepared: { ...context, body, trunk, rawSources },
    standing: context.standing,
    head: headLane,
    skeleton: context.anatomy.bones,
    hands: context.anatomy.hands,
    stature: headLane.stature,
    neckRaw: context.neckRaw,
    diagnostics: [
      ...(context.standing.diagnostics ?? []),
      ...lane.diagnostics,
    ],
  };
}
