import {
  AutoMovieEngineConvexFracture,
  AutoMovieEngineMotionBallistic,
  AutoMovieEnginePhysicalProjectile,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionInterval,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";
import type { IFractureCapture } from "./IFractureCapture";
import { fractureBottom } from "./fractureBottom";
import { prepareFractureCapture } from "./prepareFractureCapture";
import { prepareFractureFloor } from "./prepareFractureFloor";
import { prepareFractureLeg } from "./prepareFractureLeg";

/** One piece's first contact second and held reference height. */
interface IFractureLanding {
  readonly shard: AutoMovieEngineConvexFracture.IShard;
  readonly time: number;
  readonly height: number;
}

/**
 * Drop the staged pieces from rest and hold each one at its floor contact.
 *
 * The pieces fall vertically under standard gravity with fixed attitudes.
 * Each comes to rest at the first contact of its lowest vertex with the
 * level floor, including a touch at release or at the closing second.
 * Preparation refuses a piece that begins through the floor or has not
 * reached it by `end`. The floor is the sole collider.
 *
 * @param props The prepared fracture, closing film second and floor height.
 * @returns The piece trajectories and their contact cues, or a typed refusal.
 * @see AutoMovieEngineMotionBallistic.prepareFlight
 * @see AutoMovieEnginePhysicalProjectile.firstPlaneContact
 */
export function fractureSettle(
  props: AutoMovieMotionProp.IFractureFall,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieMotionProp.IFractureSettlePlan>
  | IAutoMovieEngineRefusal<
      | "source"
      | "floor"
      | AutoMovieEngineMotionBallistic.FlightLegRefusal
      | AutoMovieEnginePhysicalProjectile.PlaneContactRefusal
    > {
  const prepared: ReturnType<typeof prepareFractureCapture> =
    prepareFractureCapture(props);
  if (!prepared.success) return prepared;
  const { instant, scope, shards, frame }: IFractureCapture = prepared.value;
  const { start, end }: IAutoMovieMotionInterval = scope;
  const flight: ReturnType<typeof prepareFractureLeg> = prepareFractureLeg(
    prepared.value,
    { x: 0, y: 0, z: 0 },
  );
  if (!flight.success) return flight;
  const leg: AutoMovieEngineMotionBallistic.IFlightLeg = flight.value;
  const rotation: IAutoMovieRigidTransform["rotation"] = {
    ...frame.rotation,
  };
  const landings: IFractureLanding[] = [];
  const contacts: Readonly<IAutoMovieMotionEntityPlan.IInstant>[] = [];
  let last: number = start;
  for (const shard of shards) {
    const height: number = props.floor - fractureBottom(shard, rotation);
    const floor: ReturnType<typeof prepareFractureFloor> = prepareFractureFloor(
      height,
      props.floor,
    );
    if (!floor.success) return floor;
    const contact: ReturnType<
      typeof AutoMovieEnginePhysicalProjectile.firstPlaneContact
    > = AutoMovieEnginePhysicalProjectile.firstPlaneContact(
      leg,
      [floor.value],
      {
        window: leg.interval,
        includeEnd: true,
      },
    );
    if (!contact.success) return contact;
    if (contact.value === null)
      return {
        success: false,
        type: "floor",
        axis: "end",
        value: end,
        feasible: null,
        fix: `End the drop at or after piece ${shard.site} reaches the floor.`,
      };
    if (contact.value.type === "overlap")
      return {
        success: false,
        type: "floor",
        axis: "floor",
        value: start,
        feasible: null,
        fix: `Place piece ${shard.site} on or above the floor at the fracture cue.`,
      };
    const elapsed: number = contact.value.time;
    const time: number = elapsed === leg.interval.end ? end : start + elapsed;
    if ((elapsed > 0 && time <= start) || time > end)
      return {
        success: false,
        type: "resolution",
        axis: "source.instant",
        value: time,
        feasible: null,
        fix: "Use a film clock that can represent the contact within the drop.",
      };
    landings.push({ shard, time, height });
    contacts.push(Object.freeze({ name: "floor-contact", time }));
    last = Math.max(last, time);
  }
  const { x, z }: Readonly<IAutoMovieVector3> = leg.origin;
  return {
    success: true,
    value: {
      instant,
      end,
      contacts: Object.freeze(contacts),
      at: (t: number): readonly AutoMovieMotionProp.IFracturePiecePlacement[] | null => {
        if (t < start) return null;
        const falling: AutoMovieEngineMotionBallistic.IFlightLegState | null =
          t < last ? leg.at(t - start) : null;
        return landings.map(
          ({ shard, time, height }): AutoMovieMotionProp.IFracturePiecePlacement => {
            const moving: AutoMovieEngineMotionBallistic.IFlightLegState | null =
              t < time ? falling : null;
            // Rounding near the cue cannot move a sample past its support.
            const y: number =
              moving === null ? height : Math.max(height, moving.position.y);
            return {
              shard,
              frame: { position: { x, y, z }, rotation: { ...rotation } },
              velocity:
                moving === null ? { x: 0, y: 0, z: 0 } : { ...moving.velocity },
            };
          },
        );
      },
    },
  };
}
