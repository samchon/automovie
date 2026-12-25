import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import type { IRootSection } from "../root-carrying/IRootSection";
import { rootSections } from "../root-carrying/rootSections";
import { holderLink } from "./holderLink";

/**
 * List what a frame is rigid with, body by body: itself, then the link that holds its body whole, then
 * the link that holds that one.
 *
 * Whatever turns one of them turns the frame. A frame that is made of others, or lies on a loose part,
 * has none.
 */
export function framesBelow(
  timed: ITimed,
  frame: IAutoMovieResolvedFrame,
  second: number,
): readonly IAutoMovieResolvedFrameFixed[] {
  const sections: readonly IRootSection[] = rootSections(timed, true);
  const found: IAutoMovieResolvedFrameFixed[] = [];
  let next: IAutoMovieResolvedFrameFixed | null = frame.type === "fixed"
    ? frame
    : null;
  while (
    next !== null &&
    next.body !== -1 &&
    !found.some(({ body }) => body === next!.body)
  ) {
    const own: IAutoMovieResolvedFrameFixed = next;
    found.push(own);
    const by: IRootSection["by"] | undefined = sections.find(
      ({ body, interval: { start, end } }) => body === own.body && start <= second && second <= end,
    )?.by;
    const link: ReturnType<typeof holderLink> = typeof by === "number"
      ? holderLink(timed.staging, own.body, by)
      : null;
    next = link && { ...own, ...link, site: -1 };
  }
  return found;
}
