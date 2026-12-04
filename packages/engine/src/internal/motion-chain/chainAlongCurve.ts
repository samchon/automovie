import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";
import type { IAutoMovieEngineMotionChainAlong } from "../../motion/IAutoMovieEngineMotionChainAlong";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import { prepareChainAlong } from "../chain-wave/prepareChainAlong";
import { refuseKernel } from "../motion-validation/refuseKernel";
import type { IChainLinkOffsets as IPrepareChainAlongChainLinkOffsets } from "../chain-wave/prepare-chain-along/IChainLinkOffsets";

/**
 * Place link frames at fixed arc distances behind the head.
 */
export function chainAlongCurve(
  props: IAutoMovieEngineMotionChainAlong.IProps,
):
  | IAutoMovieMotionPreparationSuccess<IAutoMovieEngineMotionChainAlong.ILaid>
  | IAutoMovieEngineRefusal<IAutoMovieEngineMotionChainAlong.RefusalKind> {
  const { links, path, head, twist } = props;
  if (links.length === 0)
    return refuseKernel("links", "links", 0, "Give at least one link.", {
      minimum: 1,
      unit: "links",
    });
  const offsets: IPrepareChainAlongChainLinkOffsets[] = [];
  let length: number = 0;
  for (const [index, link] of links.entries()) {
    if (!(link.length > 0 && Number.isFinite(link.length)))
      return refuseKernel(
        "length",
        `links[${index}].length`,
        link.length,
        "Give a positive finite arc length in metres.",
      );
    const from: number = length;
    const to: number = from + link.length;
    offsets.push({
      from,
      to,
      sharesPrevious: index > 0 && from === offsets[index - 1]!.to,
    });
    length = to;
    if (index === links.length - 1) break;
    const gap: number = link.gap ?? 0;
    if (!(gap >= 0 && Number.isFinite(gap)))
      return refuseKernel(
        "length",
        `links[${index}].gap`,
        gap,
        "Give a finite nonnegative gap.",
        { minimum: 0, unit: "m" },
      );
    length += gap;
  }
  if (length > path.length)
    return refuseKernel(
      path.closed ? "closed" : "length",
      "path",
      path.length,
      "Lengthen the path or shorten the occupied span.",
      { minimum: length, unit: "m" },
    );
  if (path.closed && links.length === 1 && length === path.length)
    return refuseKernel(
      "closed",
      "links[0].length",
      length,
      "Give the link an arc span shorter than one lap so its endpoints differ.",
    );
  return {
    success: true,
    value: {
      length,
      at: prepareChainAlong(path, head, twist, offsets, length),
    },
  };
}
