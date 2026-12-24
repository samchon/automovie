import { AutoMovieGeometryPhysics, AutoMovieGeometryRotationOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigCoupling,
  IAutoMovieRigLink,
  IAutoMovieRigSite,
  IAutoMovieRigSolidCylinder,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieVehicle,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import { rigFinding } from "./rigFinding";

/** A joint that rolls. */
interface IRolling {
  /** Id of the joint. */
  readonly spin: string;

  /** Rolling radius, metres. */
  readonly radius: number;

  /** Where the declaration states it. Empty for a contact, which is named by its id. */
  readonly segments: readonly (string | number)[];
}

/** What the wheels of a model add to its rig. */
interface IWheels {
  readonly links: readonly IAutoMovieRigLink[];
  readonly sites: readonly IAutoMovieRigSite[];
  readonly couplings: readonly IAutoMovieRigCoupling[];
}

/**
 * Give each joint that rolls its round tread and couple the wheels that one belt turns.
 *
 * The tread is a cylinder about the axis of the joint with the rolling radius that its
 * contact states, or else the running gear. The solids that the joint carries give its
 * width. The site `<wheel>#tread` rolls about that axis.
 *
 * All wheels in one belt pass equal lengths, so `r₁ · turn₁ − rₙ · turnₙ = 0`. A wheel
 * belongs to the belt whose plane lies nearest to it. Where one of the wheels of a belt
 * states what it follows, the model couples them itself and nothing is added.
 */
export function modelWheels(
  source: Pick<IModelSource, "affordances" | "gear">,
  tree: IModelTree,
  links: readonly IAutoMovieRigLink[],
  report: IRigFinding[],
): IWheels {
  const { gear } = source;
  const wheels: readonly IAutoMovieVehicle.IWheel[] = gear === null || gear.type === "hull"
    ? []
    : gear.type === "towed" ? [...gear.wheels, ...(gear.front?.wheels ?? [])] : gear.wheels;
  const rolling: readonly IRolling[] = source.affordances.flatMap(({ id, rollingRadius }): readonly IRolling[] =>
    rollingRadius === undefined ? [] : [{ spin: id, radius: rollingRadius, segments: [] }]);
  const known: ReadonlySet<string> = new Set(rolling.map((one) => one.spin));
  const following: ReadonlySet<string> = new Set(
    source.affordances.filter((contact) => contact.follows !== undefined).map((contact) => contact.id),
  );
  const treads: Map<string, IAutoMovieRigSolidCylinder> = new Map();
  const sites: IAutoMovieRigSite[] = [];
  for (const { spin, radius, segments } of [
    ...rolling,
    ...wheels.map(({ spin, radius }, index): IRolling => ({ spin, radius, segments: ["runningGear", "wheels", index] }))
      .filter((one) => !known.has(one.spin)),
  ]) {
    const joint = tree.joints.find((one) => one.child === spin);
    const axis = joint?.motion.type === "axes" ? joint.motion.axes[0]?.direction : undefined;
    const own: IAutoMovieRigLink | undefined = links.find((link) => link.id === spin);
    if (axis === undefined || own === undefined || own.solids.length === 0) {
      report.push(rigFinding({
        kind: "missing",
        severity: "warning",
        segments,
        value: spin,
        expected: "A wheel that turns and has a solid",
        reason: `"${spin}" has ${axis === undefined ? "no axis" : "no solid that gives its width"}, so it has no tread.`,
        fix: "State the solid of the wheel and the joint that it turns on.",
      }));
      continue;
    }
    const [low, high] = widthOf(own, axis);
    const id: string = `${spin}#tread`;
    treads.set(spin, {
      kind: "cylinder",
      id,
      material: own.solids[0]!.material,
      transform: {
        position: AutoMovieGeometryVector3.scale(axis, (low + high) / 2),
        rotation: AutoMovieGeometryRotationOperations.shortestArcBetween({ x: 0, y: 1, z: 0 }, axis),
      },
      radius,
      halfLength: (high - low) / 2,
    });
    const turned: IAutoMovieQuaternion = AutoMovieGeometryRotationOperations.shortestArcBetween({ x: 1, y: 0, z: 0 }, axis);
    sites.push({
      id,
      on: { type: "link", id: spin, frame: { position: { x: 0, y: 0, z: 0 }, rotation: turned } },
      surface: { type: "solid", solid: id },
      material: own.solids[0]!.material,
      rolls: { x: 1, y: 0, z: 0 },
    });
  }
  return {
    links: links.map((link): IAutoMovieRigLink => {
      const tread: IAutoMovieRigSolidCylinder | undefined = treads.get(link.id);
      return tread === undefined ? link : { ...link, solids: [...link.solids, tread] };
    }),
    sites,
    couplings: gear?.type === "tracked" ? beltsOf(gear.belts.map((belt) => belt.path[0]!)) : [],
  };

  function beltsOf(paths: readonly IAutoMovieVector3[]): readonly IAutoMovieRigCoupling[] {
    const sides: IAutoMovieVehicle.IWheel[][] = paths.map(() => []);
    for (const wheel of wheels) {
      const place: IAutoMovieVector3 | undefined = tree.frames.get(wheel.spin)?.position;
      if (place === undefined) continue;
      const far: readonly number[] = paths.map((path) => Math.abs(path.x - place.x));
      sides[far.indexOf(Math.min(...far))]!.push(wheel);
    }
    const open: readonly IAutoMovieVehicle.IWheel[][] = sides.filter((side) => side.every((wheel) => !following.has(wheel.spin)));
    return open.flatMap(([first, ...others]): readonly IAutoMovieRigCoupling[] => others.map((wheel) => ({
      type: "sum",
      id: `${wheel.spin}#belt`,
      terms: [
        { coordinate: { of: wheel.spin }, factor: wheel.radius },
        { coordinate: { of: first!.spin }, factor: 0 - first!.radius },
      ],
      range: { least: 0, most: 0 },
    })));
  }
}

/** Least and greatest place of the solids of a link along an axis through its origin. */
function widthOf(link: IAutoMovieRigLink, axis: IAutoMovieVector3): readonly [number, number] {
  const still: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  let low: number = Infinity;
  let high: number = -Infinity;
  for (const solid of link.solids) {
    if (solid.kind === "cylinder" || solid.kind === "mesh" || solid.kind === "terrain") continue;
    const span: readonly [number, number] = AutoMovieGeometryPhysics.preparePhysicalShapeSpan(solid)(still, axis);
    low = Math.min(low, span[0]);
    high = Math.max(high, span[1]);
  }
  return [low, high];
}
