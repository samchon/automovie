import { AutoMovieCoreEntity, AutoMovieCoreMotionFrame } from "@automovie/core";
import type {
  IAutoMovieErrorLocation,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionLoad,
  IAutoMovieMotionMoved,
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { MovementResult } from "./MovementResult";
import { locateMovementFindings } from "./locateMovementFindings";
import { refuseMovement } from "./refuseMovement";

/**
 * Carry a separate entity on a link between two cues of its carrier.
 *
 * The load keeps the place it has in the holder when it is taken (MoveIt 2
 * `5399d29`, `moveit_core/robot_state/src/attached_body.cpp`), stays where it
 * stood before, and rests where it is let go.
 *
 * @param load The load, its holder and its two cues.
 * @param path Where the movement declares it.
 * @param carrier The carrier's plan.
 * @param location Where a finding lies.
 * @returns The load's body, or a finding for a holder the carrier lacks, a cue it
 *   does not publish or a release that does not follow the take.
 */
export function prepareMovementLoad(
  load: IAutoMovieMotionLoad,
  path: string,
  carrier: IAutoMovieMotionMoved.IBody,
  location: IAutoMovieErrorLocation,
): MovementResult<IAutoMovieMotionMoved.IBody> {
  const { entity, placement, holder }: IAutoMovieMotionLoad = load;
  const still: IAutoMovieMotionMoved.IBody = holdMovementLoad(load);
  const { entity: rig }: IAutoMovieMotionMoved.IBody = carrier;
  if (rig === undefined || !rig.rig.bones.some(({ bone }): boolean => bone === holder))
    return refuseMovement(
      {
        kind: "topology",
        path: `${path}.holder`,
        value: holder,
        expected: "a link of the carrier",
        reason: `The carrier has no link ${holder}.`,
        fix: "Name the link that takes the load.",
        location,
      },
      still,
    );
  const times: number[] = [];
  for (const cue of ["take", "release"] as const) {
    const name: string = load[cue];
    const time: number | undefined = carrier.instants.find(
      (instant): boolean => instant.name === name && !(instant.time <= times[0]!),
    )?.time;
    if (time === undefined)
      return refuseMovement(
        {
          kind: "temporal",
          path: `${path}.${cue}`,
          value: name,
          feasible: {
            kind: "alternatives",
            values: carrier.instants.map((instant): string => instant.name),
          },
          expected: cue === "take" ? "a cue of the carrier" : "a later cue of the carrier",
          reason: `The carrier publishes no ${cue === "take" ? "" : "later "}cue ${name}.`,
          fix: "Name a cue of the course or of a travel.",
          location,
        },
        still,
      );
    times.push(time);
  }
  const [take, release] = times as [number, number];
  const held: ReturnType<typeof AutoMovieCoreMotionFrame.attach> =
    locateMovementFindings(
      AutoMovieCoreMotionFrame.attach({
        child: (): IAutoMovieRigidTransform => placement,
        time: take,
        parents: [
          {
            frame: AutoMovieCoreEntity.prepareReader({ ...carrier, entity: rig }).link(
              holder,
            ),
            weight: (): number => 1,
          },
        ],
      }),
      path,
      location,
    );
  if (!held.success) return { ...held, value: still };
  const { transform }: AutoMovieCoreMotionFrame.IAttached = held.value;
  const root = (t: number): IAutoMovieRigidTransform =>
    t <= take ? still.pose(t).root : transform(Math.min(t, release));
  const instants: IAutoMovieMotionEntityPlan.IInstant[] = [
    { name: load.take, time: take },
    { name: load.release, time: release },
  ];
  return {
    ...held,
    value: {
      ...still,
      entity,
      start: take,
      end: release,
      instants,
      root,
      rate: (): null => null,
      pose: (t: number): IAutoMovieMotionPose => ({
        root: root(t),
        links: {},
        travels: {},
      }),
    },
  };
}

/** A load that nothing has taken. */
export function holdMovementLoad({
  entity,
  placement,
}: IAutoMovieMotionLoad): IAutoMovieMotionMoved.IBody {
  const root = (): IAutoMovieRigidTransform => ({
    position: { ...placement.position },
    rotation: { ...placement.rotation },
  });
  return {
    entity,
    start: -Infinity,
    end: Infinity,
    cycles: [],
    instants: [],
    root,
    rate: (): null => null,
    pose: (): IAutoMovieMotionPose => ({ root: root(), links: {}, travels: {} }),
  };
}
