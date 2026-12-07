import {
  AutoMovieEngineMotionConveyor,
  AutoMovieEngineMotionCycle,
} from "@automovie/engine";
import type {
  IAutoMovieMotionConveyor,
  IAutoMovieMotionFixture,
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { admitFixturePrismaticJoint } from "../fixtureAdmission-operations/admitFixturePrismaticJoint";
import { admitFixtureRating } from "../fixtureAdmission-operations/admitFixtureRating";
import type { IRailReader } from "./conveyor-operations/IRailReader";
import { prepareRail } from "./conveyor-operations/prepareRail";
import { prepareTread } from "./conveyor-operations/prepareTread";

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
