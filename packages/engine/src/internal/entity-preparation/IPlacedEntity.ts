import type { IAutoMovieEntity } from "@automovie/interface";

import type { IPlacedPart } from "../entity-reader/IPlacedPart";
import type { IPlacedFrames } from "./IPlacedFrames";

/* An entity admitted by places: its frames by link, its sites and effectors. */
export interface IPlacedEntity<Link extends string, Site extends string> {
  /* Its links, parents first; a place is an index of this list. */
  links: readonly Link[];

  /* Each link's place, from the rig's one name index. */
  places: ReadonlyMap<Link, number>;

  /* Each place's child places, in sheet order. */
  children: readonly (readonly number[])[];
  sites: readonly IPlacedPart<Site>[];
  effectors: readonly IPlacedPart<string>[];

  /* The frames of every link or, with `only`, of those links and their ancestors. */
  demand(only?: readonly Link[]): IPlacedFrames<Link>;
  prepareSphericalPath: NonNullable<IAutoMovieEntity.IPrepared<Link, Site>["prepareSphericalPath"]>;
}
