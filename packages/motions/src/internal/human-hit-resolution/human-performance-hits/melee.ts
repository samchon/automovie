import type {
  IAutoMovieInteractionEvent,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { motionHumanChannel } from "../../action-channels/motionHumanChannel";
import { readHumanPerformancePerson } from "../../human-performance-reading/readHumanPerformancePerson";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { IHumanSweptWeapon } from "../IHumanSweptWeapon";
import { prepareSweepHumanWeapon } from "../prepareSweepHumanWeapon";
import type { IDistal } from "./IDistal";
import type { IPersonResult } from "./IPersonResult";
import type { ITargetReaders } from "./ITargetReaders";
import { distal } from "./distal";
import { distalMass } from "./distalMass";

/**
 * The melee stops.
 */
export function melee(
  self: IHumanPerformanceState,
  targets: ITargetReaders,
): IAutoMovieInteractionEvent[] {
  return self.strikes.map(
    (
      strike: IAutoMovieMotionHumanPerformanceState.IStrike,
    ): IAutoMovieInteractionEvent => {
      const t: number = strike.time;
      const striker: IAutoMovieMotionHumanSegment.IPerson =
        readHumanPerformancePerson(self, strike.subject);
      const swept: IHumanSweptWeapon = prepareSweepHumanWeapon(
        self,
        striker,
        strike.segment,
        strike.weapon,
      );
      const { position: point, tail }: ReturnType<typeof swept.carried> =
        swept.carried(t);
      const struck: IPersonResult = targets.nearest(
        strike.against,
        t,
        point,
        tail ?? point,
      );
      const bone: IDistal | undefined =
        distal(motionHumanChannel(strike.weapon.bone));
      const mass: number | undefined =
        bone === undefined
          ? undefined
          : distalMass(striker.performer.body, bone);
      return {
        id: `hit:${strike.subject}:${strike.weapon.id}:${strike.against}:${t.toFixed(6)}`,
        kind: "hit",
        source: "collisionSolver",
        time: t,
        actor: strike.subject,
        target: strike.against,
        object: null,
        point: struck.point,
        actionIndex: strike.segment.entry,
        reaction: null,
        bone: struck.bone,
        region: struck.region,
        velocity: strike.velocity,
        normal: struck.normal,
        ...(mass === undefined ? {} : { mass }),
        outcome: "stick",
        exit: { x: 0, y: 0, z: 0 },
      };
    },
  );
}
