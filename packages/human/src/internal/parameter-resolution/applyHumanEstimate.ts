import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanError,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import type { IAutoMovieHumanPartFactories } from "../../model";
import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { estimateHumanHeadProfile } from "../head/head-anatomy/estimateHumanHeadProfile";
import { completeHumanMeasures } from "../model/completeHumanMeasures";
import { admitHumanParameters } from "./admitHumanParameters";
import { humanMeasuredLimbs } from "./humanMeasuredLimbs";
import { resolveHumanDesign } from "./resolveHumanDesign";

/** Apply a matching survey result while retaining the original author document. */
export function applyHumanEstimate(
  author: AutoMovieHumanParameters.IAdmission,
  estimate: AutoMovieHumanParameters.IBodyEstimate,
  findings: IAutoMovieHumanError[],
  observations: IAutoMovieHumanError[],
  factories?: IAutoMovieHumanPartFactories,
): AutoMovieHumanParameters.IResolution {
  const anatomy: IAutoMovieHumanBodyAnatomy = { ...estimate.observed };
  for (const item of estimate.inferred) anatomy[item.key] = item.value;
  const parameters: IAutoMovieHumanParameters = Object.freeze({
    ...author.parameters,
    body: Object.freeze({
      ...author.parameters.body,
      anatomy: Object.freeze(anatomy),
    }),
  });
  let result: ReturnType<typeof resolveHumanDesign> = { parameters };
  if (parameters.design) {
    // The survey already admitted the appearance with the selected factories.
    // Only dimensions go through completion and projection a second time.
    const { appearance, ...shape } = parameters;
    result =
      resolveHumanDesign(complete(shape, estimate.observed, observations), findings, false, factories);
    const effective: IAutoMovieHumanParameters = drawingParameters(
      result.parameters,
    );
    result = {
      ...result,
      parameters: appearance ? Object.freeze({ ...effective, appearance }) : effective,
    };
  }
  const measures = Object.freeze(humanBodyAnatomyResolve(result.parameters));
  // Completion already read these observations when the design needs a
  // base or targets. Otherwise only the author's measurements are known.
  if (!parameters.design?.base?.length && !parameters.design?.targets?.length)
    estimateHumanHeadProfile(parameters.head ?? {}, parameters.body.ageYears, measures.sex === "female" ? 0 : 1, observations);
  const source = (value: number | undefined): "estimated" | "observed" =>
    value === undefined ? "estimated" : "observed";
  const head = author.parameters.head;
  return Object.freeze({
    author,
    headProfile: Object.freeze({
      cheekHeight: source(head?.cheekHeight),
      cheekProminence: source(head?.cheekProminence),
      chinWidth: source(head?.chinWidth),
      browProjection: source(head?.browProjection),
      bridgeBreadth: source(head?.bridgeBreadth),
      cheekFullness: source(head?.cheekFullness),
    }),
    ...result,
    estimate,
    measures,
  });
}

/**
 * A public projection can be submitted as fresh input. Only profiles still to
 * draw belong there. The author record and a preparation made from that record
 * retain the complete selection, including the revisions of measured profiles.
 */
function drawingParameters(
  source: IAutoMovieHumanParameters,
): IAutoMovieHumanParameters {
  const { design, ...measurements } = source;
  if (!design?.parts?.features) return source;
  const { features, ...other } = design.parts;
  const drawing: typeof features = features.filter(
    ({ region }: typeof features[number]): boolean => region !== "jaw" && region !== "teeth" && region !== "globe",
  );
  if (drawing.length === features.length) return source;
  if (!drawing.length && !Object.keys(other).length)
    return Object.freeze(measurements);
  const parts: typeof design.parts = Object.freeze(
    drawing.length ? { ...other, features: Object.freeze(drawing) } : other,
  );
  return Object.freeze({ ...measurements, design: Object.freeze({ parts }) });
}

/** Use the same neutral limb and landmark completion as registered construction. */
function complete(
  source: IAutoMovieHumanParameters,
  observed: IAutoMovieHumanBodyAnatomy,
  observations: IAutoMovieHumanError[],
): IAutoMovieHumanParameters {
  if (!source.design?.base?.length && !source.design?.targets?.length)
    return source;
  const anatomy = { ...source.body.anatomy };
  const sides = humanMeasuredLimbs(source.extremities);
  for (const name of Object.keys(sides) as (keyof typeof sides)[])
    if (observed[name] === undefined && sides[name] !== undefined)
      delete anatomy[name];
  // The selected builders were checked at admission. Only newly inferred
  // dimensions need reading again.
  const { design, ...neutral } = source;
  const input = { ...neutral, body: { ...source.body, anatomy } };
  const complete = admitHumanParameters({
    ...input,
    ...completeHumanMeasures(input, observations),
  });
  return complete.value
    ? Object.freeze({ ...complete.value.parameters, design })
    : source;
}
