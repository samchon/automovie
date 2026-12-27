import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieModelPlace,
  IAutoMovieResolvedRig,
  IAutoMovieRigSite,
} from "@automovie/interface";

import type { IStagedScene } from "./IStagedScene";

/**
 * Which link of a body carries an affordance of the model that it shows, and where
 * the affordance's frame lies in that link.
 *
 * The rig read from a model has a site for each affordance, called `<id>#contact`
 * where a link has the id already. The site lies on the affordance's surface, which
 * may be off its frame. A joint without a site is the link of its own id.
 *
 * @param body Number of the body.
 * @returns Null when the rig of the body does not know the affordance.
 */
export function carrySite(
  { motion, names }: Pick<IStagedScene, "motion" | "names">,
  body: number,
  { id, surface }: Pick<IAutoMovieModelPlace, "id" | "surface">,
): IAutoMovieResolvedRig.IFixed | null {
  const numbers: ReadonlyMap<string, number> = names.sites[body]!;
  const number: number | undefined =
    numbers.get(`${id}#contact`) ?? numbers.get(id);
  const { rig, sites } = motion.bodies[body]!.rig;
  const site: IAutoMovieRigSite | undefined =
    number === undefined
      ? undefined
      : rig.sites?.find(
          (declared): boolean => declared.id === sites[number]!.id,
        );
  if (site?.on.type === "link")
    return {
      link: sites[number!]!.link,
      transform:
        surface?.frame === undefined
          ? site.on.frame
          : AutoMovieGeometryRigidTransform.prepareCompose(site.on.frame)(
              AutoMovieGeometryRigidTransform.inverse(surface.frame),
            ),
    };
  const link: number | undefined = names.links[body]!.get(id);
  return link === undefined
    ? null
    : {
        link,
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      };
}
