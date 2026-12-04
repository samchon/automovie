import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareWearableSite } from "../../internal/worn-prop/prepareWearableSite";
import { humanFreedomChoiceChosen } from "../../posture/internal/humanFreedomChoiceChosen";
import { humanFreedomChoiceTurns } from "../../posture/internal/humanFreedomChoiceTurns";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/*
 * The key pose a grasp taken to wear a thing must also hold
 * (`HumanGraspUse.IUse`, line `worn`): the thing's whole frame where it is worn
 * on the performer's own region (`prepareWearableSite`, the one `dress` puts it
 * at), the hand following rigidly from the candidate grasp, so the grasp is
 * judged at the very pose it is put on in.
 */
export namespace HumanGraspWorn {
  /*
   * The refinement step of a round worn thing's turn about its region, and the
   * spacing of the turns tried first round it, degrees (search resolution: an
   * eighth of a turn, halving to under 6).
   */
  export const ROUND: number = 45;

  /*
   * Prepare the key pose of a grasp taken to wear a thing.
   * Parameter props: The action's context, the held thing and its world frame at
   * closure and `wear` contact, the region and its point on the entry's body,
   * the hand, whether the thing is round about the region, and how far the
   * closed hand at a wrist keeps out of the body's other parts (none when
   * absent).
   * Returns: For a candidate grasp's hand, the key, with its judge: the fitted
   * hand's wear socket off the region, metres.
   */
  export function prepareKey(
    props: IKeyProps,
  ): (wrist: IAutoMovieMotionHumanHand.IWrist) => IAutoMovieMotionHumanGrasp.IKey {
    const { context, held, world, tip, at, site }: typeof props = props;
    const hand: number = AutoMovieEngineBoneIndex[`${props.side}Hand`];
    const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
    const wearing: ReturnType<ReturnType<typeof prepareWearableSite>> =
      prepareWearableSite(context.body, held.prop, at)(posture);
    // A turn's elbow is left to the body (`HumanPosture.IGoal.elbow`): the
    // fit takes the least hand error, then the least strain, in its own
    // sweep; the hanging arm's place is only where no place is legal.
    const hang: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareHang(
      context.body,
      props.side,
    )(posture);
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(context.body);
    const placeHand: ReturnType<typeof preparePoseBones> = preparePoseBones(
      context.body,
      [`${props.side}Hand`],
    );
    // A round thing's turn about the region is a wrapped freedom of the
    // shared chooser, tried every `ROUND` degrees round, nearest facing
    // the body's way first; any other is worn facing it.
    const seeds: number[] =
      props.round === true ? humanFreedomChoiceTurns(ROUND, props.side) : [0];
    const step: number =
      props.round === true ? (props.side === "left" ? -ROUND : ROUND) : 0;
    return (
      wrist: IAutoMovieMotionHumanHand.IWrist,
    ): IAutoMovieMotionHumanGrasp.IKey => {
      const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        wrist.rotation,
      );
      const position: IAutoMovieVector3 =
        AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(world.position, wrist.point),
        );
      const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        AutoMovieEngineQuaternion.multiply(inverse, world.rotation),
      );
      // The wear socket in the hand's frame, from the wrist joint.
      const socket: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(
          AutoMovieEngineVector3.add(
            world.position,
            AutoMovieEngineQuaternion.rotateVector(
              world.rotation,
              tip.frame.translation,
            ),
          ),
          wrist.point,
        ),
      );
      function keyed(degrees: number): IAutoMovieMotionHumanHand.IWrist {
        const worn: IAutoMovieRigidTransform = wearing.frame(degrees);
        const rotation: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(worn.rotation, turn),
          );
        return {
          point: AutoMovieEngineVector3.subtract(
            worn.position,
            AutoMovieEngineQuaternion.rotateVector(rotation, position),
          ),
          rotation,
        };
      }

      // How far the arm, fitted to the key within its ranges, leaves the
      // wear socket off the region, metres, and how far the closed hand
      // would lie inside the body there, added as a cost.
      function missed(degrees: number): number {
        const keyedWrist: IAutoMovieMotionHumanHand.IWrist = keyed(degrees);
        const goal: IAutoMovieHumanLimbGoal = {
          point: keyedWrist.point,
          rotation: keyedWrist.rotation,
          bend: hang,
          elbow: "strain",
        };
        const limbs: IAutoMovieMotionHumanPosture["limbs"] =
          props.side === "left"
            ? { ...posture.limbs, leftArm: goal }
            : { ...posture.limbs, rightArm: goal };
        const fitted: IAutoMovieResolvedBone = placeHand(
          resolve({ ...posture, limbs }).pose,
        )[hand]!;
        const kept: number =
          props.clear === undefined ? 0 : Math.min(0, props.clear(keyedWrist));
        const miss: number =
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(
              AutoMovieEngineVector3.add(
                fitted.worldPosition,
                AutoMovieEngineQuaternion.rotateVector(
                  fitted.worldRotation,
                  socket,
                ),
              ),
              site,
            ),
          ) - kept;
        return miss;
      }
      const turned: number = humanFreedomChoiceChosen({
        tried: seeds.map((degrees: number): number[] => [degrees]),
        freedoms: [{ kind: "wrapped", step, period: 360 }],
        judge: (values: readonly number[]): number[] => [missed(values[0]!)],
      }).values[0]!;
      const chosen: IAutoMovieMotionHumanHand.IWrist = keyed(turned);
      return {
        posture,
        wrist: chosen,
        bend: hang,
        // Judged as dress judges it: the fitted hand's wear socket off the
        // region it is worn on.
        judge: (bones: IAutoMovieResolvedBones): number => {
          const fitted: IAutoMovieResolvedBone = bones[hand]!;
          return AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(
              AutoMovieEngineVector3.add(
                fitted.worldPosition,
                AutoMovieEngineQuaternion.rotateVector(
                  fitted.worldRotation,
                  socket,
                ),
              ),
              site,
            ),
          );
        },
      };
    };
  }
}

/*
 * The record of `IKeyProps`'s site.
 */
type IKeyProps = {
  context: Pick<IAutoMovieMotionHumanActionContext, KeyPropsContext>;
  held: IAutoMovieMotionHumanPropReader;
  world: IAutoMovieRigidTransform;
  tip: IAutoMovieAffordance;
  at: AutoMovieHumanoidRegion;
  site: IAutoMovieVector3;

  side: AutoMovieHumanSide;
  round?: boolean;
  clear?: (wrist: IAutoMovieMotionHumanHand.IWrist) => number;
};

/*
 * The alternatives of `KeyPropsContext`'s site.
 */
type KeyPropsContext = "body" | "entry";
