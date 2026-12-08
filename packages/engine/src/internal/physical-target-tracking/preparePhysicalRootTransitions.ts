import type {
  AutoMovieEnginePhysicalRootBounds,
} from "../../physics/AutoMovieEnginePhysicalRootBounds";
import type {
  AutoMovieEnginePhysicsTrackingTypes,
} from "../../physics/AutoMovieEnginePhysicsTrackingTypes";
import type {
  AutoMovieEngineXpbdBody,
} from "../../physics/AutoMovieEngineXpbdBody";
import type {
  AutoMovieEngineXpbdWorld,
} from "../../physics/AutoMovieEngineXpbdWorld";
import {
  physicalSegmentIndex,
} from "../physical-geometry/physicalSegmentIndex";
import { boundPhysicalRootForces } from "../physical-root-bounds/boundPhysicalRootForces";
import type {
  IPhysicalRootTransitionsLimb,
} from "./IPhysicalRootTransitionsLimb";

export function preparePhysicalRootTransitions(
  fixed: Pick<
    AutoMovieEnginePhysicsTrackingTypes.IRootTransitionsInput,
    "pattern" | "profile" | "segments"
  >,
): (
  input: Omit<
    AutoMovieEnginePhysicsTrackingTypes.IRootTransitionsInput,
    "pattern" | "profile" | "segments"
  >,
) => AutoMovieEnginePhysicsTrackingTypes.IRootTransitionsResult {
  const limbs: readonly IPhysicalRootTransitionsLimb[] = fixed.pattern.map(
    (limb): IPhysicalRootTransitionsLimb => ({
      bone: limb.bone,
      carriers: (limb.contacts ?? [limb.bone]).flatMap(
        (carrier: string): AutoMovieEngineXpbdBody[] => {
          const rigid: AutoMovieEngineXpbdBody | undefined =
            fixed.segments[physicalSegmentIndex(fixed.profile, carrier)];
          return rigid ? [rigid] : [];
        },
      ),
    }),
  );
  return (
    input: Omit<
      AutoMovieEnginePhysicsTrackingTypes.IRootTransitionsInput,
      "pattern" | "profile" | "segments"
    >,
  ): AutoMovieEnginePhysicsTrackingTypes.IRootTransitionsResult => {
  /*
   * The support transitions a root task carries (`trackPhysicalRoot`): the force
   * bounds of the contacts of the limbs leaving and entering the stance
   * (`AutoMovieEnginePhysicalRootBounds`), on their carriers' bodies; the lifted limbs'
   * contacts released to the contact passes, so their swings move them off the
   * floor; and every stance limb's carriers kept the task's stance whatever
   * their load, so their legs keep their posture rows.
   * @param input The body's support pattern, its segments by bone, the stance
   * limbs, the limbs asked to step that have not lifted, the lifted limbs, the
   * feet's seating shares and the vertical force the stance is asked for,
   * newtons.
   * @returns The task's bounds, released contacts and stance, each present only
   * when not empty.
   */
    const requested: AutoMovieEnginePhysicalRootBounds.IInputLimb<number>[] =
    input.requested.map((bone) => ({
      bone: limbs.findIndex((limb) => limb.bone === bone),
      seat: input.seating?.[bone],
    }));
    const planted: AutoMovieEnginePhysicalRootBounds.IInputStanceLimb<number>[] =
    input.stance.map(({ bone }) => ({
      bone: limbs.findIndex((limb) => limb.bone === bone),
      seat: input.seating?.[bone],
      requested: input.requested.includes(bone),
    }));
    const bounds: AutoMovieEngineXpbdWorld.IBound[] =
    boundPhysicalRootForces({
      force: input.force,
      requested,
      stance: planted,
    }).flatMap(({ bone, force }): AutoMovieEngineXpbdWorld.IBound[] => {
      const carriers = limbs[bone]?.carriers;
      return carriers?.length ? [{ bodies: [...carriers], force }] : [];
    });
    const released: AutoMovieEngineXpbdBody[] = input.lifted.flatMap((bone) =>
    limbs.find((limb) => limb.bone === bone)?.carriers ?? [],
  );
    const stance: AutoMovieEngineXpbdBody[] = planted.flatMap(({ bone }) =>
    limbs[bone]?.carriers ?? [],
  );
    return {
    ...(bounds.length > 0 ? { bounds } : {}),
    ...(released.length > 0 ? { released: released.filter(
            (rigid, index): boolean => released.indexOf(rigid) === index,
          ) } : {}),
    ...(stance.length > 0 ? { stance } : {}),
  };
  };
}
