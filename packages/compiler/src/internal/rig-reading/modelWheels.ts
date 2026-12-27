import { AutoMovieGeometryRollingTreadOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigAxis,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieRigSite,
  IAutoMovieRigSolid,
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
 * `@automovie/geometry`. The rolling constraint takes the final joint axis
 * as the spin of the link. The site `<wheel>#tread` rolls about that axis.
 */
export function modelWheels(
  source: Pick<IModelSource, "affordances">,
  tree: IModelTree,
  links: readonly IAutoMovieRigLink[],
  report: IRigFinding[],
): IWheels {
  let joints: Map<string, IAutoMovieRigJoint> | undefined;
  let indexed: Map<string, IAutoMovieRigLink> | undefined;
  const treads: Map<string, IAutoMovieRigSolidCylinder> = new Map();
  const sites: IAutoMovieRigSite[] = [];
  for (const { id: spin, rollingRadius: radius } of source.affordances) {
    if (radius === undefined) continue;
    if (radius <= 0) {
      report.push(rigFinding({
        kind: "range",
        segments: [],
        value: radius,
        expected: "A positive rolling radius in metres",
        reason: `"${spin}" has a nonpositive rolling radius, so it has no tread.`,
        fix: "Give the turning joint a positive rolling radius or omit it.",
      }));
      continue;
    }
    if (!joints) {
      joints = new Map();
      for (const one of tree.joints) {
        const { child } = one;
        if (!joints.has(child)) joints.set(child, one);
      }
    }
    const joint = joints.get(spin);
    const axis: IAutoMovieRigAxis | undefined = joint?.motion.type === "axes"
      ? joint.motion.axes.at(-1)
      : undefined;
    if (axis?.motion === "turn" && !indexed) {
      indexed = new Map();
      for (const link of links) {
        const { id } = link;
        if (!indexed.has(id)) indexed.set(id, link);
      }
    }
    const solids: readonly IAutoMovieRigSolid[] | undefined = axis?.motion === "turn"
      ? indexed!.get(spin)?.solids
      : undefined;
    const id: string = `${spin}#tread`;
    const synthesized: AutoMovieGeometryRollingTreadOperations.IRollingTread | null =
      axis !== undefined && solids?.length
        ? AutoMovieGeometryRollingTreadOperations.synthesizeRollingTread({
            id,
            material: solids[0]!.material,
            solids,
            axis: axis.direction,
            radius,
          })
        : null;
    if (synthesized === null) {
      report.push(
        rigFinding({
          kind: "missing",
          severity: "warning",
          segments: [],
          value: spin,
          expected: "A wheel that turns and has a solid",
          reason: `"${spin}" has ${axis?.motion !== "turn" ? "no final turning axis" : "no solid that gives its width"}, so it has no tread.`,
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
        frame: {
          position: { x: 0, y: 0, z: 0 },
          rotation: synthesized.siteRotation,
        },
      },
      surface: { type: "solid", solid: id },
      material: synthesized.solid.material,
      rolls: { x: 1, y: 0, z: 0 },
    });
  }
  return {
    links: !treads.size
      ? links
      : links.map((link): IAutoMovieRigLink => {
          const tread: IAutoMovieRigSolidCylinder | undefined = treads.get(
            link.id,
          );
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
