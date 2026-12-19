import type {
  IAutoMovieAffordance,
  IAutoMovieEnvironmentRelationOn,
  IAutoMovieModel,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareConvexHull2D } from "../../convex-hull/hullQueries/prepareConvexHull2D";
import { ANGULAR } from "../../model-compiler/shapes/ANGULAR";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IFurnishSite } from "./IFurnishSite";

/**
 * The face that a piece lies on.
 *
 * A `stack-top` bears inside the hull of its points, as `propSupportFace` reads
 * it, and a `surface` inside its outline or its width by depth.
 *
 * @param model The model beneath.
 * @param relation What the author states.
 * @param path Where the content states the relation.
 * @param report Takes the finding on a site that cannot bear a piece.
 */
export function readFurnishSite(
  model: IAutoMovieModel,
  relation: IAutoMovieEnvironmentRelationOn,
  path: string,
  report: (finding: IEnvironmentFinding) => void,
): IFurnishSite | null {
  const sites: readonly IAutoMovieAffordance[] = (
    model.affordances ?? []
  ).filter(({ kind }): boolean => kind === "stack-top" || kind === "surface");
  const refuse = (reason: string, fix: string): null => {
    report({
      kind: "affordance",
      axis: `${path}.site`,
      value: relation.site,
      reason,
      fix,
      feasible: {
        kind: "alternatives",
        values: sites.map(({ id }): string => id),
      },
    });
    return null;
  };
  const site: IAutoMovieAffordance | undefined = sites.find(
    ({ id }): boolean => id === relation.site,
  );
  if (site === undefined)
    return refuse(
      `"${relation.piece}" has no stack-top or surface "${relation.site}"`,
      "name one of the listed sites",
    );
  const up: IAutoMovieVector3 = rotateVector(site.frame.rotation, {
    x: 0,
    y: 1,
    z: 0,
  });
  // The sine of the site's tilt from the vertical.
  if (Math.hypot(up.x, up.z) > ANGULAR || up.y < 0)
    return refuse(
      `the site "${relation.site}" of "${relation.piece}" is not level`,
      `name a level site, or state an entry of its own on the anchor "${relation.piece}/${relation.site}"`,
    );
  const { width, depth } = site;
  const ring: readonly Pick<IAutoMovieVector3, "x" | "z">[] | null =
    site.kind === "stack-top"
      ? prepareConvexHull2D()(site.extent ?? [])
      : (site.outline ??
        (width === undefined || depth === undefined
          ? null
          : [
              { x: -width / 2, z: -depth / 2 },
              { x: width / 2, z: -depth / 2 },
              { x: width / 2, z: depth / 2 },
              { x: -width / 2, z: depth / 2 },
            ]));
  if (ring === null || ring.length < 3)
    return refuse(
      `the site "${relation.site}" of "${relation.piece}" states no extent to lie on`,
      "name another, or give the site its width and depth",
    );
  return { frame: site.frame, ring: ring.map(({ x, z }) => ({ x, y: z })) };
}
