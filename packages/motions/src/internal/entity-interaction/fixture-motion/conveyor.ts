import {
  AutoMovieEngineMotionConveyor,
  AutoMovieEngineMotionCycle,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionConveyor,
  IAutoMovieMotionFixture,
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { admitFixtureRating, admitFixturePrismaticJoint } from "../fixtureAdmission";

/** A conveyor rail by its name and the reader of its place. */
interface IRailReader {
  name: string;
  read: IAutoMovieMotionFixture.IConveyor["tread"];
}

/**
 * Prepare the tread at a station of the band.
 * Parameter placement: The fixture's placement.
 * Parameter prepared: The band's prepared frames.
 * Returns: The reader of the tread's place by a station and a second.
 */
function prepareTread(
  placement: IAutoMovieRigidTransform,
  prepared: IAutoMovieMotionConveyor.IPrepared,
): IAutoMovieMotionFixture.IConveyor["tread"] {
  const point: ReturnType<typeof AutoMovieEngineRigidTransform.preparePoint> =
    AutoMovieEngineRigidTransform.preparePoint(placement);
  return (station: number) => {
    const frame = prepared.frame(station);
    return (t: number): IAutoMovieRigidTransform => ({
      position: point(frame(t).translation),
      rotation: placement.rotation,
    });
  };
}

/**
 * Prepare the handrail point over the tread at a station.
 * Parameter placement: The fixture's placement.
 * Parameter prepared: The band's prepared frames.
 * Parameter rail: The rail's offset across and height above the tread.
 * Returns: The reader of the rail's place by a station and a second.
 */
function prepareRail(
  placement: IAutoMovieRigidTransform,
  prepared: IAutoMovieMotionConveyor.IPrepared,
  rail: IAutoMovieMotionFixture.IRail,
): IAutoMovieMotionFixture.IConveyor["tread"] {
  const point: ReturnType<typeof AutoMovieEngineRigidTransform.preparePoint> =
    AutoMovieEngineRigidTransform.preparePoint(placement);
  const { offset, height }: IAutoMovieMotionFixture.IRail = rail;
  return (station: number) => {
    const frame = prepared.frame(station);
    return (t: number): IAutoMovieRigidTransform => {
      const under: IAutoMovieVector3 = frame(t).translation;
      return {
        position: point({
          x: under.x + offset,
          y: under.y + height,
          z: under.z,
        }),
        rotation: placement.rotation,
      };
    };
  };
}

/** Run a conveyor at its rated speed. */
export function conveyor<Link extends string>(
  props: IAutoMovieMotionFixture.IConveyorProps<Link>,
):
  | IAutoMovieMotionFixture.IConveyor<Link>
  | IAutoMovieMotionFixture.IFailure {
  const refused: IAutoMovieMotionFixture.IFailure | null =
    admitFixturePrismaticJoint(props.entity, props.band, "band") ??
    admitFixtureRating(props);
  if (refused !== null) return refused;
  const names: string[] = [];
  for (const rail of props.rails ?? []) {
    if (!names.includes(rail.name)) {
      names.push(rail.name);
      continue;
    }
    return {
      success: false,
      axis: "rails",
      value: rail.name,
      feasible: null,
      reason: `two rails are named ${rail.name}`,
      fix: "name each rail once",
    };
  }
  const velocity: number = props.direction * props.speed;
  function travel(t: number): number {
    return velocity * (t - props.epoch);
  }
  const band:
    | IAutoMovieMotionConveyor.ISuccess
    | IAutoMovieMotionConveyor.IFailure =
    AutoMovieEngineMotionConveyor.prepare({
      path: props.path,
      travel,
      orientation: { type: "level" },
    });
  if (!band.success)
    return {
      success: false,
      axis: "path",
      value: props.path.length,
      feasible: null,
      reason: band.reason,
      fix: "give the band's closed path through at least two distinct vertices",
    };
  const prepared: IAutoMovieMotionConveyor.IPrepared = band.value;
  const root: IAutoMovieRigidTransform = props.placement;
  const tread: IAutoMovieMotionFixture.IConveyor["tread"] = prepareTread(
    props.placement,
    prepared,
  );
  const readers: IRailReader[] = (props.rails ?? []).map(
    (rail: IAutoMovieMotionFixture.IRail): IRailReader => ({
      name: rail.name,
      read: prepareRail(props.placement, prepared, rail),
    }),
  );
  return {
    success: true,
    plan: {
      entity: props.entity,
      start: -Infinity,
      end: Infinity,
      pose: (t: number): IAutoMovieMotionPose<Link> => ({
        root,
        links: {},
        travels: { [props.band]: travel(t) } as Partial<Record<Link, number>>,
      }),
      rate: (): null => null,
      cycles: [
        AutoMovieEngineMotionCycle.prepareFromTime({
          name: "tread",
          start: props.epoch,
          frequency: props.speed / props.pitch,
        }),
      ],
      instants: [],
    },
    tread,
    rail: (name: string): IAutoMovieMotionFixture.IConveyor["tread"] => {
      const rail: IRailReader | undefined = readers.find(
        (one: IRailReader): boolean => one.name === name,
      );
      if (rail === undefined)
        throw new Error(
          `AutoMovieMotionFixture: the conveyor has no rail ${name}`,
        );
      return rail.read;
    },
  };
}
