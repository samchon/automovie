import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { ICustodyAction } from "./ICustodyAction";
import type { IFrameKey } from "./IFrameKey";
import type { IHold } from "./IHold";
import { selectGrip } from "./selectGrip";

/**
 * Select how a hand holds a prop that it had from the start, at the first place
 * that it is to take the prop to.
 *
 * Until then nothing says how the prop stands in the world, so only that place
 * tells one way of holding it from another.
 *
 * @param keys The world frames that the prop is to take.
 * @returns Whether the hold has changed.
 */
export function regripEntered(
  context: Pick<ICustodyAction, "props" | "rigs" | "base">,
  hold: IHold,
  owner: Reader.ISubject,
  keys: readonly IFrameKey[],
): IAutoMovieResult<boolean, IAutoMovieCompilerFinding, null> {
  const [grip] = hold.grips;
  const rig = context.rigs.get(hold.performer);
  const site = context.props.participants?.get(hold.prop)?.affordances?.find(({ id }) => id === grip!.site);
  if (!grip?.entered || grip.free || hold.grips.length > 1 || hold.paths.length || !rig || !keys.length ||
      site?.kind !== "handle") return { success: true, value: false };
  const choice = selectGrip({ context, rig, owner, side: grip.side, prop: hold.prop, site: grip.site,
    handle: grip.local, keys, middle: false });
  if (!choice.success) return choice;
  hold.grips[0] = { ...grip, ...choice.value };
  return { success: true, value: true };
}
