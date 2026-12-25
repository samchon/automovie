import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

/**
 * Whether something that moves by itself carries a frame, alone or among others.
 *
 * Nothing carries one that is read at another second or where a base has it.
 *
 * @param moves Whether a part moves by itself.
 */
export function movesFrame(
  staging: Pick<IAutoMovieResolvedStaging, "bodies">,
  frame: IAutoMovieResolvedFrame,
  moves: (part: AutoMoviePhysicsLooseSimulation.IPart) => boolean,
): boolean {
  if (frame.type === "loose")
    return moves({ body: frame.body, link: null, loose: staging.bodies[frame.body]!.rig.sites[frame.site]!.loose });
  if (frame.type === "fixed")
    return frame.body !== -1 &&
    moves({ body: frame.body, link: frame.link, loose: null });
  if (
    frame.rule.type === "held" ||
    frame.rule.type === "delayed" ||
    frame.rule.type === "base"
  )
    return false;
  return frame.of.some((one) => movesFrame(staging, one, moves)) ||
    Array.from(frame.bodies).some((
    body,
  ) => moves({ body, link: null, loose: null }));
}
