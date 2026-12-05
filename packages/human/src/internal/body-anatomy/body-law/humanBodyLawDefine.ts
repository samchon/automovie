import type { IAutoMovieHumanBodyLane, IAutoMovieHumanBodyLaw, IAutoMovieHumanBodyPreparation, IAutoMovieHumanHeadLane, IAutoMovieHumanParameters, IAutoMovieHumanSourceRealization } from "@automovie/interface";
import { humanBodyAnatomySexOf } from "../body-anatomy/humanBodyAnatomySexOf";
import { humanBodyLaneDefine } from "../body-lane/humanBodyLaneDefine";
import { humanBodyLawPrepare } from "./humanBodyLawPrepare";
import { humanBodyPreparationBodyInput } from "../body-preparation/humanBodyPreparationBodyInput";
import { humanBodyPreparationTrunkSource } from "../body-preparation/humanBodyPreparationTrunkSource";
import { humanHeadLaneCreate } from "../../head/head-lane/humanHeadLaneCreate";


/**
 * Compose the complete production definition from one canonical preparation.
 * Regional exceptions remain original failures; callers observing only an
 * independent source use prepareSources and its actual original factories
 * instead.
 */
export function humanBodyLawDefine(
  params: IAutoMovieHumanParameters,
  prepared?: IAutoMovieHumanBodyPreparation.IOutput,
): IAutoMovieHumanBodyLaw.IDefinition {
  const context: IAutoMovieHumanBodyPreparation.IOutput =
    prepared ?? humanBodyLawPrepare(params);
  const headLane: IAutoMovieHumanHeadLane.IOutput =
    humanHeadLaneCreate(
      context.headInputs,
      humanBodyAnatomySexOf(params),
      context.neckSource,
      context.head,
    );
  const body = humanBodyPreparationBodyInput(context);
  const trunk = humanBodyPreparationTrunkSource(context, body);
  const lane: IAutoMovieHumanBodyLane.IDefinition =
    humanBodyLaneDefine({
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
