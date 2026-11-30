import {
  AutoMovieEngineMotionConveyor,
  AutoMovieEngineMotionCycle,
} from "@automovie/engine";
import type {
  IAutoMovieMotionConveyor,
  IAutoMovieMotionFixture,
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { fixtureAdmission } from "./fixtureAdmission";
import { fixtureFrame } from "./fixtureFrame";

/*
 * A conveyor run at its rated speed, as `AutoMovieMotionFixture.conveyor`
 * documents it: one band travel on the engine conveyor moves every tread, and
 * each rail point rides the tread under it.
 */
export function fixtureConveyor<Link extends string>(
  props: IAutoMovieMotionFixture.IConveyorProps<Link>,
): IAutoMovieMotionFixture.IConveyor<Link> | IAutoMovieMotionFixture.IFailure {
  const refused: IAutoMovieMotionFixture.IFailure | null =
    fixtureAdmission.prismatic(props.entity, props.band, "band") ??
    fixtureAdmission.rated(props);
  if (refused !== null) return refused;
  const names: Set<string> = new Set();
  for (const rail of props.rails ?? []) {
    if (!names.has(rail.name)) {
      names.add(rail.name);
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
  function travel(seconds: number): number {
    return velocity * (seconds - props.epoch);
  }
  const band:
    | IAutoMovieMotionConveyor.ISuccess
    | IAutoMovieMotionConveyor.IFailure = AutoMovieEngineMotionConveyor.prepare(
    {
      path: props.path,
      travel,
      orientation: { type: "level" },
    },
  );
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
  function tread(station: number, seconds: number): IAutoMovieRigidTransform {
    const local: IAutoMovieTransform = prepared.frame(station, seconds);
    return fixtureFrame.place(props.placement, local.translation);
  }
  return {
    success: true,
    plan: {
      entity: props.entity,
      from: -Infinity,
      to: Infinity,
      pose: (seconds: number): IAutoMovieMotionPose<Link> => ({
        root: fixtureFrame.copy(props.placement),
        links: {},
        travels: { [props.band]: travel(seconds) } as Partial<
          Record<Link, number>
        >,
      }),
      rate: (): null => null,
      cycles: [
        AutoMovieEngineMotionCycle.fromTime({
          name: "tread",
          start: props.epoch,
          frequency: props.speed / props.pitch,
        }),
      ],
      instants: [],
    },
    tread,
    rail: (
      name: string,
      station: number,
      seconds: number,
    ): IAutoMovieRigidTransform => {
      const rail: IAutoMovieMotionFixture.IRail | undefined = props.rails?.find(
        (candidate: IAutoMovieMotionFixture.IRail): boolean =>
          candidate.name === name,
      );
      if (rail === undefined)
        throw new Error(
          `AutoMovieMotionFixture: the conveyor has no rail ${name}`,
        );
      const under: IAutoMovieVector3 = prepared.frame(
        station,
        seconds,
      ).translation;
      return fixtureFrame.place(props.placement, {
        x: under.x + rail.offset,
        y: under.y + rail.height,
        z: under.z,
      });
    },
  };
}
