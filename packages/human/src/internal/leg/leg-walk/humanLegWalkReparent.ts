import type { IAutoMovieHumanLegProximal, IAutoMovieHumanLegWalk, IAutoMovieViewPart } from "@automovie/interface";
import { humanConstructionViewOf } from "../../construction/construction-view/humanConstructionViewOf";
import { humanLegProximalCreate } from "../leg-proximal/humanLegProximalCreate";

/**
 * Author one actual trial from the immutable base preparation. Reusing that
 * base avoids solving the identical five tapes again for every parent trial.
 * A previous trial is not a new base and cannot accumulate shape changes.
 *
 * @evidence contracts/common.md#principled-implementation The original named thigh supplies its station and actual chart; the parent local transfer changes only the unsupported outward prefix and preserves the original ankle station and other complete functions.
 * @evidence contracts/common.md#clear-and-simple-design The same operation serves define(parent) and the coupled parent/leg tape caller.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Rejects an already reparented trial, missing canonical view or failed contact; it neither reuses a different parent as final nor falls back to the old cap.
 * @evidence contracts/common.md#meaningful-documentation Identifies immutable base versus actual trial ownership and the complete source preservation below the thigh.
 * @evidence contracts/performance.md#efficient-algorithms One source contact and O(n log n) emission-station union replace repeated unchanged girth preparation.
 * @evidence contracts/performance.md#reuse-equivalent-work Shares the prepared base axis, unchanged edge/fullness objects and canonical metre declaration across trials.
 * @evidence contracts/performance.md#bound-retention-and-release-resources The caller owns each trial result; this operation retains no old trial or global cache.
 */
export function humanLegWalkReparent(
  base: IAutoMovieHumanLegWalk.IDefinition,
  parent: IAutoMovieHumanLegProximal.IParent,
): IAutoMovieHumanLegWalk.IDefinition {
  if (base.part === null) return base;
  const name: string = base.part.name;
  try {
    if (base.view === null || base.proximal !== undefined)
      throw new Error(
        "Proximal trial needs the unchanged base and its actual canonical view",
      );
    const thigh: IAutoMovieViewPart.IKnot | undefined =
      base.part.front.positive.knots.find(
        (site: IAutoMovieViewPart.IKnot): boolean => site.site === "thigh",
      );
    if (thigh === undefined)
      throw new Error(
        "Actual proximal leg source has no original public thigh station",
      );
    const frame: ReturnType<IAutoMovieViewPart["axis"]["at"]> =
      base.part.axis.at(thigh.station);
    const side: number = Math.sign(frame.origin[2] * frame.v[2]);
    if (side !== 1 && side !== -1)
      throw new Error(
        "Actual proximal leg source has no oriented lateral guide",
      );
    const proximal: IAutoMovieHumanLegProximal.IResult =
      humanLegProximalCreate(
        base.part,
        thigh.station,
        parent,
        side,
      );
    const part: IAutoMovieViewPart = {
      ...base.part,
      side:
        side === 1
          ? { ...base.part.side, positive: proximal.outline }
          : { ...base.part.side, negative: proximal.outline },
      stations: [
        ...new Set([...base.part.stations, proximal.contact.station]),
      ].sort((a: number, b: number): number => a - b),
    };
    return {
      ...base,
      part,
      view: humanConstructionViewOf(part, base.view.axis),
      proximal: proximal.contact,
    };
  } catch (error) {
    return {
      part: null,
      view: null,
      ankleStation: base.ankleStation,
      diagnostics: [
        ...base.diagnostics,
        {
          producer: `walk.${name}.proximal`,
          level: 3,
          contract: "parent contact",
          detail: error instanceof Error ? error.message : String(error),
        },
      ],
    };
  }
}
