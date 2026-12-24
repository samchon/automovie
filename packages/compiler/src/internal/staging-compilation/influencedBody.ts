import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLink,
} from "@automovie/interface";
import type { AutoMoviePhysicsInfluencePreparing } from "@automovie/physics";

/**
 * Write a body as forces see it.
 *
 * @param moves Movement of each link against the root, in the order of the resolved links.
 */
export function influencedBody(
  body: number,
  { rig, links }: IAutoMovieResolvedRig,
  moves: readonly (AutoMoviePhysicsInfluencePreparing.IMove | null)[],
): AutoMoviePhysicsInfluencePreparing.IBody {
  return {
    body,
    links: links.map((
      { id },
      link,
    ): AutoMoviePhysicsInfluencePreparing.ILink => {
      const { mass, solids, flow }: IAutoMovieRigLink = rig.links.find((one) => one.id === id)!;
      return {
        mass: mass?.mass ?? null,
        centre: mass?.centre ?? { x: 0, y: 0, z: 0 },
        solids,
        flow: flow ?? null,
        moves: moves[link] ?? null,
      };
    }),
  };
}
