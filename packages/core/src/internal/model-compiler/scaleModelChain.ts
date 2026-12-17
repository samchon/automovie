import type { IAutoMovieModelAnchor } from "@automovie/interface";

import type { IModelContext } from "./IModelContext";
import type { IModelMember } from "./IModelMember";
import { lowestModelPoint } from "./lowestModelPoint";
import { placeModelAnchor } from "./placeModelAnchor";

/**
 * Compute the factor of a chain's lengths that puts its lowest point on the
 * floor.
 *
 * The factor is the wanted distance over the model's, as
 * `ModelScaler::computeMeasurementScaleFactor` of OpenSim `7e60ab5`
 * (`OpenSim/Tools/ModelScaler.cpp`) takes it. The distance runs down from the
 * first bar's start to the last bar's end. What reaches lower than that end is
 * the bar's thickness, which keeps its size.
 *
 * @param from Where the first bar starts.
 * @param bars The bars from the first to the last, by id.
 * @param hanging What is laid to reach the last one, in laying order.
 * @param lay Builds and places one part; false when it cannot.
 * @returns Whether every part could be laid.
 * @throws {Error} If the chain does not lead down.
 */
export function scaleModelChain(
  context: IModelContext,
  from: IAutoMovieModelAnchor,
  bars: readonly string[],
  hanging: readonly IModelMember[],
  lay: (member: IModelMember) => boolean,
): boolean {
  for (const bar of bars) context.scales.set(bar, 1);
  const laid: boolean = hanging.every(lay);
  if (laid) {
    const last: string = bars.at(-1)!;
    const top: number = placeModelAnchor(context, from).position.y;
    const end: number = placeModelAnchor(context, {
      part: last,
      align: { y: "max" },
    }).position.y;
    const wanted: number = top - (end - lowestModelPoint(context, last));
    if (!(top > end && wanted > 0))
      throw new Error("the chain it scales does not lead down to the floor");
    for (const bar of bars) context.scales.set(bar, wanted / (top - end));
  }
  for (const member of hanging) member.frame = null;
  return laid;
}
