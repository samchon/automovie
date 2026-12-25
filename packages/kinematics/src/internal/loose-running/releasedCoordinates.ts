import type { ILocked } from "../joint-keeping/ILocked";
import type { ITimed } from "../leg-solving/ITimed";

/** List the coordinates that a run of loose things moves because a change released their joints, each over its time. */
export function releasedCoordinates({
  staging,
  schedule: { seconds },
  requests,
}: Pick<ITimed, "staging" | "schedule" | "requests">): readonly Pick<
  ILocked,
  "body" | "coordinate" | "interval"
>[] {
  return requests.flatMap(({ members }) =>
    members.flatMap(({ part: { body }, from, to, joints = [] }) =>
      staging.bodies[body]!.rig.coordinates.flatMap(({ of }, coordinate) =>
        joints.includes(of)
          ? [
              {
                body,
                coordinate,
                interval: { start: seconds[from]!, end: seconds[to]! },
              },
            ]
          : [],
      ),
    ),
  );
}
