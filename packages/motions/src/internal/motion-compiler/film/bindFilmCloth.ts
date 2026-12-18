import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionMovementClothFollow,
  IAutoMovieResult,
  IAutoMovieSoftAnchor,
} from "@automovie/interface";

import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";

/**
 * Bind cloth that follows its wearer as the prop's soft cloth.
 *
 * The performance solves the cloth once from the wearer's displayed bones, as
 * it solves every soft prop, so the garment's playback, its preview and its
 * export read that one solve. Its attachments are the anchors bound to the
 * wearer's bones; an anchor bound to anything else, a wearer the film does not
 * cast and a prop that already states another soft body are refused.
 *
 * @param prop The staged prop.
 * @param movement The cloth and its wearer.
 * @param cast The subjects the film casts.
 * @param path The movement's address, for the findings.
 * @returns The prop with the cloth as its soft body, or the findings with the
 *   prop as it was.
 */
export function bindFilmCloth(
  prop: IAutoMovieMotionHumanProp,
  movement: IAutoMovieMotionMovementClothFollow,
  cast: readonly string[],
  path: string,
): IAutoMovieResult<IAutoMovieMotionHumanProp, IAutoMovieMotionError> {
  const { cloth, wearer }: IAutoMovieMotionMovementClothFollow = movement;
  const errors: IAutoMovieMotionError[] = [];
  if (!cast.includes(wearer))
    errors.push(
      toHumanMotionError({
        kind: "participant",
        axis: `${path}.wearer`,
        value: wearer,
        feasible: { kind: "alternatives", values: [...cast] },
        reason: "the film casts no performer with this subject to wear the cloth",
        fix: "name a performer the film casts",
      }, 0, prop.frame.position),
    );
  if (prop.soft !== undefined && prop.soft !== cloth)
    errors.push(
      toHumanMotionError({
        kind: "parameter",
        axis: `${path}.cloth`,
        value: prop.subject,
        reason: "the prop already states another soft body",
        fix: "state the cloth once, on the movement",
      }, 0, prop.frame.position),
    );
  let attached: number = 0;
  for (const [i, anchor] of cloth.anchors.entries()) {
    const binding: IAutoMovieSoftAnchor["binding"] = anchor.binding;
    if (binding === undefined) continue;
    if (binding.kind === "actor-bone" && binding.actor === wearer) {
      ++attached;
      continue;
    }
    errors.push(
      toHumanMotionError({
        kind: "parameter",
        axis: `${path}.cloth.anchors[${i}].binding`,
        value: binding,
        reason: `a followed cloth hangs only from ${wearer}'s bones`,
        fix: `bind the anchor to a bone of ${wearer}, or declare the cloth as a soft prop`,
      }, 0, prop.frame.position),
    );
  }
  if (attached === 0)
    errors.push(
      toHumanMotionError({
        kind: "parameter",
        axis: `${path}.cloth.anchors`,
        value: cloth.anchors.length,
        reason: `no anchor attaches the cloth to ${wearer}'s bones`,
        fix: `bind at least one anchor to a bone of ${wearer}`,
      }, 0, prop.frame.position),
    );
  return errors.length === 0
    ? { success: true, value: { ...prop, soft: cloth } }
    : { success: false, value: prop, errors };
}
