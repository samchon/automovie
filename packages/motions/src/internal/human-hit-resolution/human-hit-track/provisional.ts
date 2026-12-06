import { AutoMovieEngineCompositionContact } from "@automovie/engine";
import type { IAutoMovieInteractionEvent, IAutoMovieMotionHumanPreparedWeapon, IAutoMovieResolveContactEvents, IAutoMovieVector3 } from "@automovie/interface";
import { prepareHumanCollidersDistance } from "../../collider-distance/prepareHumanCollidersDistance";
import { prepareHumanCollidersDistanceToSegment } from "../../collider-distance/prepareHumanCollidersDistanceToSegment";
import { prepareHumanPerformanceBones } from "../../human-performance-reading/prepareHumanPerformanceBones";
import type { IHumanSweptWeapon } from "../IHumanSweptWeapon";
import { findHumanPerson } from "../../action-placement/index";
import { prepareSweepHumanWeapon } from "../prepareSweepHumanWeapon";

import type { IProvisionalTarget as IHumanHitTrackProvisionalTarget } from "./IProvisionalTarget";
import { CONTACT as HUMAN_SEGMENT_CLOCK_CONTACT } from "../../action-placement/human-segment-clock/CONTACT";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";

/**
 * The melee hits on a person while placing: each placed weapon of another
 * person swept against them alone.
 */
export function provisional(
  self: IHumanPerformanceState,
  on: string,
): IAutoMovieInteractionEvent[] {
  const struck = findHumanPerson(self, on);
  if (struck === undefined) return [];
  let target: IHumanHitTrackProvisionalTarget | undefined;
  const out: IAutoMovieInteractionEvent[] = [];
  for (const person of self.people) {
    if (person === struck) continue;
    for (const segment of person.segments) {
      const swept: readonly IHumanSweptWeapon[] =
        segment.motion.weapons
          .map(
            (
              weapon: IAutoMovieMotionHumanPreparedWeapon,
            ): IHumanSweptWeapon =>
              prepareSweepHumanWeapon(self, person, segment, weapon),
          )
          .filter(
            (weapon: IHumanSweptWeapon): boolean =>
              weapon.end > weapon.start,
          );
      if (swept.length !== 0) {
        const { bones, distanceOf }: IHumanHitTrackProvisionalTarget = (target ??= {
          bones: prepareHumanPerformanceBones(
            self,
            on,
            struck.performer.body.colliders.bones,
          ),
          distanceOf: prepareHumanCollidersDistance(struck.performer.body),
        });
        const events: IAutoMovieResolveContactEvents.IEvent[] =
          AutoMovieEngineCompositionContact.prepareResolveEvents({
            weapons: [...swept],
            bodies: [
              {
                id: on,
                distance: (p: IAutoMovieVector3, t: number): number =>
                  distanceOf(bones(t))(p).distance,
                axis: (
                  a: IAutoMovieVector3,
                  b: IAutoMovieVector3,
                  t: number,
                  _: IAutoMovieResolveContactEvents.IStops,
                  taper?: readonly [number, number],
                ): number =>
                  prepareHumanCollidersDistanceToSegment(
                    struck.performer.body,
                    taper,
                  )(bones(t))(a, b).distance,
              },
            ],
            step: HUMAN_SEGMENT_CLOCK_CONTACT,
          })(
            Math.min(
              ...swept.map(
                (w: IHumanSweptWeapon): number => w.start,
              ),
            ),
            Math.max(
              ...swept.map(
                (w: IHumanSweptWeapon): number => w.end,
              ),
            ),
          );
        for (const e of events) {
          const w: IHumanSweptWeapon = swept.find(
            (weapon: IHumanSweptWeapon): boolean =>
              weapon.id === e.weapon,
          )!;
          out.push({
            id: `hit:${person.performer.subject}:${w.id}:${on}:${e.time.toFixed(6)}`,
            kind: "hit",
            source: "collisionSolver",
            time: e.time,
            actor: person.performer.subject,
            target: on,
            object: null,
            point: w.position(e.time),
            actionIndex: segment.entry,
            reaction: null,
          });
        }
      }
    }
  }
  return out;
}
