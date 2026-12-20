import type {
  IAutoMovieEntity,
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPlacedEntity } from "./IPlacedEntity";
import type { IPlacedFrames } from "./IPlacedFrames";
import { preparePlacedEntity } from "./preparePlacedEntity";

export function prepareEntity<Link extends string, Site extends string>(
  entity: IAutoMovieEntity<Link, Site>,
): IAutoMovieEntity.IPrepared<Link, Site> {
  const placed: IPlacedEntity<Link, Site> = preparePlacedEntity(entity);
  const frames: IPlacedFrames<Link> = placed.demand();
  function recorded(
    world: readonly (IAutoMovieRigidTransform | undefined)[],
  ): Record<Link, IAutoMovieRigidTransform> {
    const record: Record<Link, IAutoMovieRigidTransform> = {} as Record<
      Link,
      IAutoMovieRigidTransform
    >;
    placed.links.forEach((link: Link, at: number): void => {
      const frame: IAutoMovieRigidTransform | undefined = world[at];
      if (frame !== undefined) record[link] = frame;
    });
    return record;
  }
  return {
    entity,
    prepareSphericalPath: placed.prepareSphericalPath,
    links: (
      only: readonly Link[],
    ): ((
      pose: IAutoMovieMotionPose<Link>,
    ) => Readonly<Partial<Record<Link, IAutoMovieRigidTransform>>>) => {
      const read: IPlacedFrames<Link> = placed.demand(only);
      return (
        pose: IAutoMovieMotionPose<Link>,
      ): Readonly<Partial<Record<Link, IAutoMovieRigidTransform>>> =>
        recorded(read(pose));
    },
    pose: (
      pose: IAutoMovieMotionPose<Link>,
    ): IAutoMovieEntity.IPosed<Link, Site> => {
      const world: readonly (IAutoMovieRigidTransform | undefined)[] =
        frames(pose);
      const sites: Record<Site, IAutoMovieRigidTransform> = {} as Record<
        Site,
        IAutoMovieRigidTransform
      >;
      for (const site of placed.sites)
        sites[site.id] = site.compose(world[site.at]!);
      const contacts: Record<string, IAutoMovieRigidTransform> = {};
      for (const effector of placed.effectors)
        contacts[effector.id] = effector.compose(world[effector.at]!);
      return { links: recorded(world), sites, effectors: contacts };
    },
  };
}
