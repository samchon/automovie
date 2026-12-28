import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLink,
  IAutoMovieRigMass,
} from "@automovie/interface";
import type { AutoMoviePhysicsInfluencePreparing } from "@automovie/physics";

/**
 * Write a body as forces see it.
 *
 * It keeps one weight over the time that is asked, also while something runs into it. A link that
 * states no mass and holds nothing is handed over without one, so that physics tells what it assumes.
 *
 * @param masses The mass of each link, as full as it is where that time begins.
 * @param moves Movement of each link against the root, in the order of the resolved links.
 */
export function influencedBody(
  body: number,
  { rig, links }: IAutoMovieResolvedRig,
  masses: readonly IAutoMovieRigMass[],
  moves: readonly (AutoMoviePhysicsInfluencePreparing.IMove | null)[],
): AutoMoviePhysicsInfluencePreparing.IBody {
  const byId: Map<string, IAutoMovieRigLink> = new Map();
  for (const one of rig.links) byId.set(one.id, one);
  return {
    body,
    links: links.map((
      { id },
      link,
    ): AutoMoviePhysicsInfluencePreparing.ILink => {
      const { mass, contents, solids, flow }: IAutoMovieRigLink = byId.get(id)!;
      const own: IAutoMovieRigMass | null = mass === null && !contents?.length
        ? null
        : masses[link]!;
      return {
        mass: own?.mass ?? null,
        centre: own?.centre ?? { x: 0, y: 0, z: 0 },
        solids,
        flow: flow ?? null,
        moves: moves[link] ?? null,
      };
    }),
  };
}
