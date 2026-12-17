import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanSourceRealization,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanHeadLaneCreate } from "../../head/head-lane/humanHeadLaneCreate";
import { humanBodyAnatomySexOf } from "../body-anatomy/humanBodyAnatomySexOf";
import { humanBodyLaneDefine } from "../body-lane/humanBodyLaneDefine";
import { humanBodyPreparationBodyInput } from "../body-preparation/humanBodyPreparationBodyInput";
import { humanBodyPreparationTrunkSource } from "../body-preparation/humanBodyPreparationTrunkSource";
import type { IHumanBodyGeneration } from "./IHumanBodyGeneration";
import type { IHumanPreparedBody } from "./IHumanPreparedBody";
import { humanBodyLawPrepare } from "./humanBodyLawPrepare";

/**
 * Compose the complete production definition from one canonical preparation.
 * Preserve source findings while composing only the requested full body.
 */
export function humanBodyLawCompose(
  request: IHumanBodyGeneration | IHumanPreparedBody,
): IAutoMovieResult<IAutoMovieHumanBodyLaw.IDefinition, IAutoMovieGeometryError, null> {
  const admission: ReturnType<typeof humanBodyLawPrepare> = request.type === "generated"
    ? humanBodyLawPrepare(request.definition.params, request.sources)
    : { success: true, value: request.prepared };
  if (!admission.success) return admission;
  const context = admission.value;
  const head = humanHeadLaneCreate(
    context.headInputs,
    request.type === "generated"
      ? request.definition.measures.sex
      : humanBodyAnatomySexOf(request.params),
    context.neckSource,
    context.head,
  );
  if (!head.success) return head;
  const headLane = head.value;
  const body = humanBodyPreparationBodyInput(
    context,
    request.type === "generated" ? request.definition : undefined,
  );
  if (!body.success) return body;
  const trunk = humanBodyPreparationTrunkSource(context, body.value);
  if (!trunk.success) return trunk;
  const assembled = humanBodyLaneDefine({
    ...body.value,
    preparedTrunk: trunk.value,
    preparedSources: context.rawSources,
    head: headLane,
  });
  if (!assembled.success) return assembled;
  const lane = assembled.value;
  const rawSources: Map<string, IAutoMovieHumanSourceRealization> =
    new Map(context.rawSources);
  for (const source of lane.sources)
    if (source.result.loft !== null) rawSources.set(source.name, source.result);
  return {
    success: true,
    value: {
      lane,
      prepared: { ...context, body: body.value, trunk: trunk.value, rawSources },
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
    },
  };
}
