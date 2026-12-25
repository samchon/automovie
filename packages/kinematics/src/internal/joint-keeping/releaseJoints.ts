import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { ILooseRequest } from "../loose-running/ILooseRequest";

/**
 * Let the joints that members release move by their mechanics, as one more loose part behind
 * those that the rig of their body states. A release asks for the simulation of its joints.
 *
 * It is the staging as a run of loose things reads it while these members move by themselves.
 * Whoever else reads the staging finds the joints led as before.
 */
export function releaseJoints<
  Staging extends Pick<IAutoMovieResolvedStaging, "bodies">,
>(
  staging: Staging,
  members: readonly Pick<ILooseRequest.IMember, "part" | "joints">[],
): Staging {
  if (members.every(({ joints }) => joints === undefined)) return staging;
  return {
    ...staging,
    bodies: staging.bodies.map((one, body): IAutoMovieResolvedBody => {
      const joints: readonly string[] = [
        ...new Set(
          members.flatMap((member) =>
            member.part.body === body ? (member.joints ?? []) : [],
          ),
        ),
      ];
      if (joints.length === 0) return one;
      const { rig } = one;
      return {
        ...one,
        simulates: [...(one.simulates ?? []), (rig.rig.loose ?? []).length],
        rig: {
          ...rig,
          // The joints go into what a record of a run is found by.
          digest: `${rig.digest}/released/${JSON.stringify(joints)}`,
          rig: {
            ...rig.rig,
            loose: [
              ...(rig.rig.loose ?? []),
              { type: "joints", id: "released joints", joints },
            ],
          },
        },
      };
    }),
  };
}
