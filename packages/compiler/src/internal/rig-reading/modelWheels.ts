import { AutoMovieGeometryRollingTreadOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigLink,
  IAutoMovieRigSite,
  IAutoMovieRigSolidCylinder,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import { rigFinding } from "./rigFinding";

/**
 * Give each joint that rolls its round tread.
 *
 * Delegates cylindrical rolling-tread synthesis and axial span measurement to
 * `@automovie/geometry`. The site `<wheel>#tread` rolls about that axis.
 */
export function modelWheels(
  source: Pick<IModelSource, "affordances">,
  tree: IModelTree,
  links: readonly IAutoMovieRigLink[],
  report: IRigFinding[],
): IWheels {
  const treads: Map<string, IAutoMovieRigSolidCylinder> = new Map();
  const sites: IAutoMovieRigSite[] = [];
  for (const { id: spin, rollingRadius: radius } of source.affordances) {
    if (radius === undefined) continue;
    const joint = tree.joints.find((one) => one.child === spin);
    const axis = joint?.motion.type === "axes"
      ? joint.motion.axes[0]?.direction
      : undefined;
    const own: IAutoMovieRigLink | undefined = links.find(
      (link) => link.id === spin,
    );
    const id: string = `${spin}#tread`;
    const synthesized =
      axis !== undefined && own !== undefined && own.solids.length > 0
        ? AutoMovieGeometryRollingTreadOperations.synthesizeRollingTread({
            id,
            material: own.solids[0]!.material,
            solids: own.solids,
            axis,
            radius,
          })
        : null;
    if (synthesized === null || own === undefined) {
      report.push(
        rigFinding({
          kind: "missing",
          severity: "warning",
          segments: [],
          value: spin,
          expected: "A wheel that turns and has a solid",
          reason: `"${spin}" has ${axis === undefined ? "no axis" : "no solid that gives its width"}, so it has no tread.`,
          fix: "State the solid of the wheel and the joint that it turns on.",
        }),
      );
      continue;
    }
    treads.set(spin, synthesized.solid);
    sites.push({
      id,
      on: {
        type: "link",
        id: spin,
        frame: { position: { x: 0, y: 0, z: 0 }, rotation: synthesized.siteRotation },
      },
      surface: { type: "solid", solid: id },
      material: own.solids[0]!.material,
      rolls: { x: 1, y: 0, z: 0 },
    });
  }
  return {
    links: links.map((link): IAutoMovieRigLink => {
      const tread: IAutoMovieRigSolidCylinder | undefined = treads.get(link.id);
      return tread === undefined
        ? link
        : { ...link, solids: [...link.solids, tread] };
    }),
    sites,
  };
}

/** What the wheels of a model add to its rig. */
interface IWheels {
  readonly links: readonly IAutoMovieRigLink[];
  readonly sites: readonly IAutoMovieRigSite[];
}
