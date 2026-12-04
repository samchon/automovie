import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanCarryHumanPosture,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareCarryHumanPosture } from "../../posture/internal/prepareCarryHumanPosture";

/*
 * Being carried by another person: on the back, in the arms or over a shoulder.
 * The carried person keeps the posture they are in and goes rigidly with one
 * bone of the carrier (the upper chest when none is named), so whatever the
 * carrier does (walk, turn, stoop) takes them along. The carrier performs their
 * own action, such as a carry of the load in both hands. Register
 * `HumanCarried.carried` to use it.
 *
 * The named carries (`CARRIES`: piggyback, cradle, over the shoulder,
 * supported) are two laws for the two people: `borne` puts the carried body in
 * the carry's posture with its resting region on the carrier's, and `bearing`,
 * performed over the carrier's own action, puts the carrier's hands where the
 * carry holds.
 *
 * First pass: the lift into the carry and the set-down are not planned, the
 * carried body does not sag or cling, and its weight does not lean the
 * carrier.
 */
/*
 * Be carried by another person. It lasts `seconds`, with no lift or set-down
 * (a rigid ride on one bone); a child on a back, a passenger carried through
 * a scene.
 */
export const humanCarriedCarried: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCarried.IParams> =
  {
    name: "carried",
    interrupts: {
      any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
    },
    yields: ["head", "leftHand", "rightHand", "leftArm", "rightArm"],
    plan: (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCarried.IParams>,
    ): IAutoMovieMotionHumanActionPlan => {
      const { partner: by, hold: duration } = context.params;
      const bone: AutoMovieHumanoidBone = context.params.on ?? "upperChest";
      AutoMovieMotionHumanRefusal.Bound.above("hold", duration, 0, "s");
      if (by === context.subject)
        throw new AutoMovieMotionHumanRefusal({
          kind: "participant",
          axis: "partner",
          value: by,
          reason: "a person is carried by someone else",
          fix: "name the carrier",
        });
      const carrier: IAutoMovieMotionHumanPerformerReader =
        context.performer(by);
      const held: IAutoMovieMotionHumanPosture = context.entry.posture;
      const index: number = AutoMovieEngineBoneIndex[bone];
      const bones = carrier.prepareBones();
      function frame(t: number): IAutoMovieMotionHumanCarryHumanPosture.IFrame {
        const resolved: IAutoMovieResolvedBone | undefined = bones(
          context.offset + t,
        )[index];
        if (resolved === undefined)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: "on",
            value: bone,
            reason: `the carrier has no bone ${bone}`,
            fix: "name a bone of the carrier's rig",
          });
        return {
          position: resolved.worldPosition,
          rotation: resolved.worldRotation,
        };
      }

      // The carrier's frame at the start, read once as the plan is made: the
      // read places the carrier first in the schedule's demand order.
      const origin: IAutoMovieMotionHumanCarryHumanPosture.IFrame = frame(0);
      const carried: (
        now: IAutoMovieMotionHumanCarryHumanPosture.IFrame,
      ) => IAutoMovieMotionHumanPosture =
        prepareCarryHumanPosture(origin)(held);
      return {
        end: duration,
        events: [],
        contacts: [
          {
            part: "seat",
            kind: "seat",
            start: 0,
            end: 1,
            support: { kind: "person", subject: by, region: "upperBack" },
          },
        ],
        posture: (t: number): IAutoMovieMotionHumanPosture =>
          carried(frame(Math.min(duration, Math.max(0, t)))),
      };
    },
  };
