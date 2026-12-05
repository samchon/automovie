import {
  AutoMovieEngineMotionConveyor,
  AutoMovieEngineMotionCycle,
  AutoMovieEngineMotionVehicle,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieJoint,
  IAutoMovieMotionConveyor,
  IAutoMovieMotionCycle,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieMotionVehicleDriveFailure,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieVehicle,
  IAutoMovieVehicleTracked,
} from "@automovie/interface";
import { admitVehicleRadius } from "./vehicleAdmission";
import { type IVehicleRide, VEHICLE_FORWARD } from "./vehicleRide";
import {
  type IVehicleRollGridInput,
  type IVehicleRollSample,
  type IPreparedVehicleRollGrid,
  type IPreparedVehicleRollDistance,
  type IPreparedVehicleBeltRolls,
  prepareVehicleRollGrid,
  prepareVehicleBeltRolls,
} from "./vehicleRoll";
import { readVehicleWheelRestFrames, prepareVehicleWheelTravel } from "./vehicleWheels";

/** Two independently driven bands in the chassis's rest frame. */
export function driveTracked<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.IProps<Link>,
  vehicle: IAutoMovieVehicleTracked<Link>,
): IVehicleRide<Link> | IAutoMovieMotionVehicleDriveFailure {
  const { entity, trajectory }: IAutoMovieMotionVehicleDrive.IProps<Link> = props;
  const { belts, rear, track, wheels }: IAutoMovieVehicleTracked<Link> = vehicle;
  if (rear < 0)
    return refuse("vehicle.rear", rear, "give a nonnegative rear offset");
  if (!(track > 0))
    return refuse("vehicle.track", track, "give positive belt spacing");
  const radius: IAutoMovieMotionVehicleDriveFailure | null =
    admitVehicleRadius(rear, trajectory);
  if (radius !== null) return radius;

  const left: number = belts[0].path[0]?.x ?? 0;
  const right: number = belts[1].path[0]?.x ?? 0;
  const middle: number = (left + right) / 2;
  const centreRate: (curvature: number) => number =
    AutoMovieEngineMotionVehicle.prepareRate({
      rear,
      position: { x: 0, y: 0, z: -rear },
    });
  const differential: ReturnType<typeof AutoMovieEngineMotionVehicle.prepareTracked> =
    AutoMovieEngineMotionVehicle.prepareTracked({ track });
  const grid: IPreparedVehicleRollGrid = prepareVehicleRollGrid(trajectory);
  const rest: readonly IAutoMovieTransform[] = readVehicleWheelRestFrames(entity);
  const links: ReadonlyMap<Link, ILink<Link>> = new Map(
    entity.rig.bones.map(
      (
        bone: IAutoMovieArticulatedRig.IBone<Link>,
        index: number,
      ): [Link, ILink<Link>] => [bone.bone, { bone, rest: rest[index]! }],
    ),
  );
  const driven: Set<Link> = new Set(
    wheels.map((wheel: IAutoMovieVehicle.IWheel<Link>): Link => wheel.spin),
  );
  const bands: IBand<Link>[] = [];
  for (const [index, belt] of belts.entries()) {
    const side: keyof AutoMovieEngineMotionVehicle.IBelts =
      index === 0 ? "left" : "right";
    const field: string = "vehicle.belts[" + index + "]";
    const plane: number = side === "left" ? left : right;
    if (!beltPath(belt.path, plane))
      return refuse(
        field + ".path",
        belt.path.length,
        "give a nondegenerate closed path in the belt plane running forward on top",
      );
    const conveyor: IAutoMovieMotionConveyor.ISuccess | IAutoMovieMotionConveyor.IFailure =
      AutoMovieEngineMotionConveyor.prepare({
        path: belt.path,
        orientation: { type: "tangent", axis: AXIS },
        // Read the displacement once for all the shoes on a belt.
        travel: (displacement: number): number => displacement,
      });
    if (!conveyor.success)
      return refuse(field + ".path", belt.path.length, conveyor.reason);
    const band: IAutoMovieMotionConveyor.IPrepared = conveyor.value;
    // The shoes sit evenly from the first vertex, so their stations ascend:
    // one travel read and one search place them all.
    const frames: (displacement: number) => readonly IAutoMovieTransform[] =
      band.prepareStations(
        belt.shoes.map(
          (_: Link, i: number): number => (band.length * i) / belt.shoes.length,
        ),
      );
    const origins: readonly IAutoMovieTransform[] = frames(0);
    const shoes: IShoe<Link>[] = [];
    for (const [i, shoe] of belt.shoes.entries()) {
      const result: IShoe<Link> | IAutoMovieMotionVehicleDriveFailure =
        prepareShoe({
          shoe,
          field: field + ".shoes[" + i + "]",
          path: belt.path,
          origin: origins[i]!,
          links,
          driven,
        });
      if ("success" in result) return result;
      shoes.push(result);
    }
    bands.push({ frames, shoes });
  }
  if (Math.abs(left - right - track) > GEOMETRY_EPSILON)
    return refuse(
      "vehicle.track",
      track,
      "match the lateral distance from the right belt plane to the left belt plane",
    );

  const spins: ISpin<Link>[] = [];
  for (const [i, wheel] of wheels.entries()) {
    const field: string = "vehicle.wheels[" + i + "]";
    const link: ILink<Link> = links.get(wheel.spin)!;
    const joint: IAutoMovieJoint = link.bone.joint;
    if (joint.type !== "continuous" && joint.type !== "revolute")
      return refuse(field + ".spin", 0, "name a turning wheel joint");
    const sign: number = axialSign(link.rest, joint.axis);
    const x: number = link.rest.translation.x;
    if (
      sign === 0 ||
      x === middle ||
      joint.coupling !== undefined ||
      joint.interlock !== undefined ||
      (joint.type === "revolute" && joint.limit.max - joint.limit.min < 360)
    )
      return refuse(
        field + ".spin",
        0,
        "give each wheel an independent full-turn joint on one belt side, parallel to the belt axis",
      );
    if (!(wheel.radius > 0))
      return refuse(
        field + ".radius",
        wheel.radius,
        "give a positive wheel radius",
      );
    const side: 0 | 1 = x > middle ? 0 : 1;
    spins.push({
      link: wheel.spin,
      side,
      degreesPerMetre: (sign * DEGREES) / wheel.radius,
      travel: prepareVehicleWheelTravel(joint),
      circumference: 2 * Math.PI * wheel.radius,
    });
  }

  function factors(
    state: IVehicleRollGridInput,
  ): AutoMovieEngineMotionVehicle.IBelts {
    if (state.curvature === 0) return STRAIGHT_FACTORS;
    // Progress carries the direction of travel. Express yaw in the same
    // basis, then use the track kernel for each belt's signed contribution.
    const curvature: number = state.reverse
      ? -state.curvature
      : state.curvature;
    const run: number = Math.hypot(1, state.grade);
    const yaw: number = curvature / run;
    const centre: number = Math.hypot(centreRate(curvature), state.grade) / run;
    const along: number = centre - middle * yaw;
    const belt: AutoMovieEngineMotionVehicle.IBelts = differential({
      speed: 0,
      curvature: 0,
      yaw: yaw * DEGREES,
    });
    belt.left = along + belt.left;
    belt.right = along + belt.right;
    return belt;
  }
  const rolls: IPreparedVehicleBeltRolls = prepareVehicleBeltRolls(
    grid,
    factors,
  );

  return {
    pose: (
      state: IAutoMovieMotionTrajectory.IState,
      t: number,
    ): IAutoMovieMotionPose<Link> => {
      const travels: Partial<Record<Link, number>> = {};
      const sample: IVehicleRollSample = grid.sample(t, state);
      const displacement: readonly [number, number] = rolls.rollAtSample(sample);
      for (const [i, band] of bands.entries()) {
        const frames: readonly IAutoMovieTransform[] = band.frames(
          displacement[i]!,
        );
        band.shoes.forEach((shoe: IShoe<Link>, k: number): void =>
          shoe.write(frames[k]!, travels),
        );
      }
      for (const spin of spins)
        travels[spin.link] = spin.travel(
          spin.degreesPerMetre * displacement[spin.side]!,
        );
      return {
        root: {
          position: state.placement.translation,
          rotation: state.placement.rotation,
        },
        links: {},
        travels,
      };
    },
    cycles: spins.map((spin: ISpin<Link>): IAutoMovieMotionCycle => {
      const covered: IPreparedVehicleRollDistance = rolls.covered[spin.side];
      return AutoMovieEngineMotionCycle.prepareFromTurns({
        name: "spin:" + spin.link,
        turns: (t: number): number => covered.at(t) / spin.circumference,
        period: (t: number): number => {
          const speed: number = covered.rate(t);
          return speed === 0 ? Infinity : spin.circumference / speed;
        },
        when: (turns: number): number => covered.when(turns * spin.circumference),
      });
    }),
    instants: [],
    analytic: true,
    settles: true,
  };
}

interface ILink<Link extends string> {
  bone: IAutoMovieArticulatedRig.IBone<Link>;
  rest: IAutoMovieTransform;
}

/** A belt's shoes and the reader of all their frames at a belt displacement. */
interface IBand<Link extends string> {
  frames: (displacement: number) => readonly IAutoMovieTransform[];
  shoes: IShoe<Link>[];
}

interface IShoe<Link extends string> {
  write(sample: IAutoMovieTransform, travels: Partial<Record<Link, number>>): void;
}

interface ISpin<Link extends string> {
  link: Link;
  side: 0 | 1;
  degreesPerMetre: number;
  travel: (degrees: number) => number;
  circumference: number;
}

/**
 * An articulated rig expresses the shoe's planar transform with the two
 * slides before its hinge. Bind the inverse of the two slide axes once.
 */
interface IShoeInput<Link extends string> {
  shoe: Link;
  field: string;
  path: readonly IAutoMovieVector3[];
  /** The shoe's frame at its station with the belt at rest. */
  origin: IAutoMovieTransform;
  links: ReadonlyMap<Link, ILink<Link>>;
  driven: Set<Link>;
}

function prepareShoe<Link extends string>({
  shoe,
  field,
  path,
  origin,
  links,
  driven,
}: IShoeInput<Link>): IShoe<Link> | IAutoMovieMotionVehicleDriveFailure {
  const shoeLink: ILink<Link> | undefined = links.get(shoe);
  const first: ILink<Link> | undefined = parentOf(shoeLink, links);
  const second: ILink<Link> | undefined = parentOf(first, links);
  const hinge: IAutoMovieJoint | undefined = shoeLink?.bone.joint;
  const a: IAutoMovieJoint | undefined = first?.bone.joint;
  const b: IAutoMovieJoint | undefined = second?.bone.joint;
  if (
    shoeLink === undefined ||
    first === undefined ||
    second === undefined ||
    (hinge?.type !== "continuous" && hinge?.type !== "revolute") ||
    a?.type !== "prismatic" ||
    b?.type !== "prismatic" ||
    [hinge, a, b].some(
      (joint) => joint.coupling !== undefined || joint.interlock !== undefined,
    ) ||
    (hinge.type === "revolute" && hinge.limit.max - hinge.limit.min < 360)
  )
    return refuse(
      field,
      0,
      "give the shoe a full-turn hinge on two independent parent slides",
    );
  const aLink: Link = first.bone.bone;
  const bLink: Link = second.bone.bone;
  if ([shoe, aLink, bLink].some((link) => driven.has(link)))
    return refuse(field, 0, "give each shoe its own three driven joints");
  for (
    let ancestor: ILink<Link> | undefined = parentOf(second, links);
    ancestor !== undefined;
    ancestor = parentOf(ancestor, links)
  )
    if (ancestor.bone.joint.type !== "fixed")
      return refuse(field, 0, "attach the shoe slides to a fixed chassis link");
  const direction: number = axialSign(shoeLink.rest, hinge.axis);
  const u: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    first.rest.rotation,
    a.axis,
  );
  const v: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    second.rest.rotation,
    b.axis,
  );
  const determinant: number = u.y * v.z - v.y * u.z;
  if (
    direction === 0 ||
    Math.abs(u.x) > GEOMETRY_EPSILON ||
    Math.abs(v.x) > GEOMETRY_EPSILON ||
    Math.abs(determinant) <= GEOMETRY_EPSILON
  )
    return refuse(
      field,
      0,
      "span the belt plane with the two slide axes and put the hinge normal to it",
    );
  const neutral: IAutoMovieVector3 = shoeLink.rest.translation;
  const { x, y, z }: IAutoMovieVector3 = origin.translation;
  if (Math.hypot(neutral.x - x, neutral.y - y, neutral.z - z) > GEOMETRY_EPSILON)
    return refuse(
      field,
      0,
      "put the shoe's rest origin at its station on the belt path",
    );
  const slideA = (point: IAutoMovieVector3): number =>
    ((point.y - y) * v.z - (point.z - z) * v.y) / determinant;
  const slideB = (point: IAutoMovieVector3): number =>
    (u.y * (point.z - z) - u.z * (point.y - y)) / determinant;
  for (const point of path) {
    const da: number = slideA(point);
    const db: number = slideB(point);
    if (
      da < a.limit.min ||
      da > a.limit.max ||
      db < b.limit.min ||
      db > b.limit.max
    )
      return refuse(
        field,
        0,
        "give both shoe slides enough travel to reach every belt vertex",
      );
  }
  driven.add(shoe);
  driven.add(aLink);
  driven.add(bLink);
  const travel: (degrees: number) => number = prepareVehicleWheelTravel(
    hinge,
  );
  const tangent: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    origin.rotation,
    VEHICLE_FORWARD,
  );
  return {
    write: (sample: IAutoMovieTransform, travels: Partial<Record<Link, number>>): void => {
      travels[aLink] = slideA(sample.translation);
      travels[bLink] = slideB(sample.translation);
      const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        sample.rotation,
        VEHICLE_FORWARD,
      );
      travels[shoe] = travel(
        direction *
          DEGREES *
          Math.atan2(
            tangent.y * forward.z - tangent.z * forward.y,
            tangent.y * forward.y + tangent.z * forward.z,
          ),
      );
    },
  };
}

function parentOf<Link extends string>(
  link: ILink<Link> | undefined,
  links: ReadonlyMap<Link, ILink<Link>>,
): ILink<Link> | undefined {
  const parent: Link | null | undefined = link?.bone.parent;
  return parent === null || parent === undefined
    ? undefined
    : links.get(parent);
}

function axialSign(rest: IAutoMovieTransform, axis: IAutoMovieVector3): number {
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rest.rotation,
    axis,
  );
  return Math.hypot(normal.y, normal.z) <= GEOMETRY_EPSILON
    ? Math.sign(normal.x)
    : 0;
}

/** The signed YZ area distinguishes the forward-running side of the loop. */
function beltPath(path: readonly IAutoMovieVector3[], x: number): boolean {
  let area: number = 0;
  for (let i = 0; i < path.length; ++i) {
    const from: IAutoMovieVector3 = path[i]!;
    const to: IAutoMovieVector3 = path[(i + 1) % path.length]!;
    if (Math.abs(from.x - x) > GEOMETRY_EPSILON) return false;
    area += from.y * to.z - from.z * to.y;
  }
  return path.length >= 3 && area > 0;
}

function refuse(
  axis: string,
  value: number,
  fix: string,
): IAutoMovieMotionVehicleDriveFailure {
  return { success: false, axis, value, feasible: null, reason: fix, fix };
}

const AXIS: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

const DEGREES: number = 180 / Math.PI;

const GEOMETRY_EPSILON: number = 1e-9;

const STRAIGHT_FACTORS: AutoMovieEngineMotionVehicle.IBelts = {
  left: 1,
  right: 1,
};
