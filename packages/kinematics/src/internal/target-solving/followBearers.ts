import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { placeCarried } from "../root-carrying/placeCarried";
import { rootSections } from "../root-carrying/rootSections";

/**
 * Stand each thing that is solved together with its bearers on the one that has borne it until then.
 *
 * Its root is an unknown with a start of its own. The movement may not know yet where this pass has led
 * the bearer. From a start at its former place the thing would pull all of them back there, although
 * nothing asks for that.
 *
 * What a bearer only takes at this second stays where it is, because the bearer comes to it.
 *
 * @param parts What is solved there.
 * @returns The pose as it was where a hold has no known numbers. The solve tells that.
 */
export function followBearers(
  timed: ITimed,
  { parts, ...request }: Omit<Parameters<typeof placeCarried>[0], "carried"> & { readonly parts: readonly IAutoMovieResolvedPart[] },
): IAutoMovieResolvedPose {
  const { pose, second } = request;
  const open: ReadonlySet<number> = new Set(
    parts.flatMap(({ unknowns }) =>
      unknowns.flatMap(({ body, root }) => (root ? [body] : [])),
    ),
  );
  if (open.size === 0) return pose;
  const carried = rootSections(timed, true).flatMap(
    ({ body, by, depth, interval: { start, end } }) =>
      typeof by === "number" && open.has(body) && start < second && second <= end
        ? [{ body, statement: by, depth }]
        : [],
  );
  if (carried.length === 0) return pose;
  // A holder stands before what it holds.
  const placed = placeCarried({
    ...request,
    carried: carried.sort((a, b) => a.depth - b.depth),
  });
  return placed.success ? placed.value : pose;
}
