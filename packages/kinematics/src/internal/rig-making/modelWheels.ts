import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRollingTreadOperations,
  AutoMovieGeometryVector3,
  type IAutoMovieGeometryPartCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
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

/** Quarter turn about +Z mapping local +X onto local +Y. */
const X_TO_Y: IAutoMovieQuaternion = {
  x: 0,
  y: 0,
  z: Math.SQRT1_2,
  w: Math.SQRT1_2,
};

/** Relative numerical tolerance matching `validatePartBand` coaxial admission (metres). */
const COAXIAL_GAP_TOLERANCE: number = 1e-11;

/** Angular numerical tolerance matching `validatePartBand` coaxial admission (degrees). */
const COAXIAL_ANGLE_TOLERANCE: number = 1e-10;

/**
 * Give each joint that rolls its round tread.
 *
 * Declared part-model rolling bands bind directly to their explicit radius, axial interval,
 * transformed port origin and tread material independently of unrelated solids on the
 * merged link. Legacy affordances with `rollingRadius` delegate cylindrical tread synthesis
 * to `@automovie/geometry`. A standalone turning joint with neither band nor rolling radius
 * turns freely with no rolling contact.
 */
export function modelWheels(
  source: Pick<IModelSource, "affordances" | "bands">,
  tree: IModelTree,
  links: readonly IAutoMovieRigLink[],
  report: IRigFinding[],
): IWheels {
  let joints: Map<string, IAutoMovieRigJoint> | undefined;
  let indexed: Map<string, IAutoMovieRigLink> | undefined;
  const treads: Map<string, IAutoMovieRigSolidCylinder[]> = new Map();
  const sites: IAutoMovieRigSite[] = [];
  const handledJoints: Set<string> = new Set();

  const jointByChild = (child: string): IAutoMovieRigJoint | undefined => {
    if (!joints) {
      joints = new Map();
      for (const one of tree.joints) {
        const { child: name } = one;
        if (!joints.has(name)) joints.set(name, one);
      }
    }
    return joints.get(child);
  };

  const linkById = (id: string): IAutoMovieRigLink | undefined => {
    if (!indexed) {
      indexed = new Map();
      for (const link of links) {
        const { id: name } = link;
        if (!indexed.has(name)) indexed.set(name, link);
      }
    }
    return indexed.get(id);
  };

  const pushTread = (linkId: string, solid: IAutoMovieRigSolidCylinder): void => {
    let list: IAutoMovieRigSolidCylinder[] | undefined = treads.get(linkId);
    if (list === undefined) {
      list = [];
      treads.set(linkId, list);
    }
    list.push(solid);
  };

  if (source.bands !== undefined) {
    const entries: readonly (readonly [string, IAutoMovieGeometryPartCompiled.IBand])[] =
      Object.entries(source.bands);
    const bandCountByLink: Map<string, number> = new Map();
    for (const [, band] of entries)
      bandCountByLink.set(band.link, (bandCountByLink.get(band.link) ?? 0) + 1);
    for (const [bandName, band] of entries) {
      if (band.radius > 0 && band.radius !== Infinity) {
        // Valid positive rolling radius.
      } else {
        report.push(rigFinding({
          kind: "range",
          segments: ["bands", bandName, "radius"],
          value: band.radius,
          expected: "A positive rolling radius in metres",
          reason: `Rolling band "${bandName}" has a nonpositive radius (${band.radius} m).`,
          fix: "Give the rolling band a positive radius in metres.",
        }));
        continue;
      }
      const low: number = band.interval[0];
      const high: number = band.interval[1];
      const width: number = high - low;
      if (width > 0 && width !== Infinity) {
        // Valid positive axial band width.
      } else {
        report.push(rigFinding({
          kind: "range",
          segments: ["bands", bandName, "interval"],
          value: width,
          expected: "An axial interval with upper bound strictly greater than lower bound",
          reason: `Rolling band "${bandName}" has nonpositive width (${width} m) for interval [${low}, ${high}].`,
          fix: "Specify an axial interval [low, high] with high > low in metres.",
        }));
        continue;
      }
      if (
        band.coaxialGap >= 0 &&
        band.coaxialGap !== Infinity &&
        band.measuredGap <= band.coaxialGap + COAXIAL_GAP_TOLERANCE
      ) {
        // Perpendicular axis separation within declared tolerance.
      } else {
        report.push(rigFinding({
          kind: "conflict",
          segments: ["bands", bandName, "coaxialGap"],
          value: band.measuredGap,
          expected: `Coaxial gap at most ${band.coaxialGap} m`,
          reason: `Rolling band "${bandName}" exceeds its coaxial gap tolerance (${band.measuredGap} m > ${band.coaxialGap} m).`,
          fix: "Align the band port axis with the turning joint axis within coaxialGap.",
        }));
        continue;
      }
      if (
        band.coaxialAngle >= 0 &&
        band.coaxialAngle !== Infinity &&
        band.measuredAngle <= band.coaxialAngle + COAXIAL_ANGLE_TOLERANCE
      ) {
        // Directed angular separation within declared tolerance.
      } else {
        report.push(rigFinding({
          kind: "conflict",
          segments: ["bands", bandName, "coaxialAngle"],
          value: band.measuredAngle,
          expected: `Coaxial angle at most ${band.coaxialAngle} deg`,
          reason: `Rolling band "${bandName}" exceeds its coaxial angle tolerance (${band.measuredAngle} deg > ${band.coaxialAngle} deg).`,
          fix: "Align the band port direction with the turning joint axis within coaxialAngle.",
        }));
        continue;
      }
      const joint: IAutoMovieRigJoint | undefined = jointByChild(band.joint) ?? jointByChild(band.link);
      const axis: IAutoMovieRigAxis | undefined = joint?.motion.type === "axes"
        ? joint.motion.axes.at(-1)
        : undefined;
      if (axis?.motion !== "turn") {
        report.push(rigFinding({
          kind: "missing",
          severity: "error",
          segments: ["bands", bandName, "axis"],
          value: band.joint,
          expected: "A turning joint axis carrying the rolling band",
          reason: `Rolling band "${bandName}" references "${band.joint}", which has no turning axis.`,
          fix: "Bind the rolling band to a turning hinge joint.",
        }));
        continue;
      }
      if (linkById(band.link) === undefined) {
        report.push(rigFinding({
          kind: "missing",
          severity: "error",
          segments: ["bands", bandName, "at"],
          value: band.link,
          expected: "An existing link carrying the rolling band",
          reason: `Rolling band "${bandName}" targets missing link "${band.link}".`,
          fix: "Mount the band port on a link present in the compiled rig.",
        }));
        continue;
      }
      const centerOffset: number = (low + high) / 2;
      const centerPosition = AutoMovieGeometryVector3.add(
        band.frame.translation,
        AutoMovieGeometryVector3.scale(band.axisInLink, centerOffset),
      );
      const id: string = (bandCountByLink.get(band.link) ?? 0) === 1
        ? `${band.link}#tread`
        : `${band.link}#${bandName}#tread`;
      const solid: IAutoMovieRigSolidCylinder = {
        kind: "cylinder",
        id,
        material: band.material,
        transform: {
          position: centerPosition,
          rotation: band.frame.rotation,
        },
        radius: band.radius,
        halfLength: width / 2,
      };
      const siteRotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
        band.frame.rotation,
        X_TO_Y,
      );
      pushTread(band.link, solid);
      handledJoints.add(band.link);
      handledJoints.add(band.joint);
      sites.push({
        id,
        on: {
          type: "link",
          id: band.link,
          frame: {
            position: { x: 0, y: 0, z: 0 },
            rotation: siteRotation,
          },
        },
        surface: { type: "solid", solid: id },
        material: band.material,
        rolls: { x: 1, y: 0, z: 0 },
      });
    }
  }

  for (const { id: spin, rollingRadius: radius } of source.affordances) {
    if (radius === undefined || handledJoints.has(spin)) continue;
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
    const joint: IAutoMovieRigJoint | undefined = jointByChild(spin);
    const axis: IAutoMovieRigAxis | undefined = joint?.motion.type === "axes"
      ? joint.motion.axes.at(-1)
      : undefined;
    const solids: readonly IAutoMovieRigSolid[] | undefined = axis?.motion === "turn"
      ? linkById(spin)?.solids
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
    pushTread(spin, synthesized.solid);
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
          const added: readonly IAutoMovieRigSolidCylinder[] | undefined = treads.get(
            link.id,
          );
          return added === undefined
            ? link
            : { ...link, solids: [...link.solids, ...added] };
        }),
    sites,
  };
}

/** What the wheels of a model add to its rig. */
interface IWheels {
  readonly links: readonly IAutoMovieRigLink[];
  readonly sites: readonly IAutoMovieRigSite[];
}
