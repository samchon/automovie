import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieAffordance,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { humanGraspAt, humanGraspHand } from "../../compose/internal/HumanGrasp";
import { pickUpPostureShoulder } from "../../handling/internal/pickUpPostureShoulder";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { wardrobeFootPassage } from "./wardrobeFootPassage";
import { wardrobeHands } from "./wardrobeHands";

/*
 * Stage seated shoe or sock transfer with the working foot at the floor and
 * the other grounded.
 *
 * The seat and opposite foot carry the body while the working foot passes
 * into or out of the footwear on the floor ahead of it, toes first, and the
 * spine leans to it (`wardrobeFootPassage`); the hand slides the footwear in
 * under the foot or out beside it and holds it by the side of its heel counter
 * while the foot passes, beside the heel and outside the shin. The five
 * distinct phases recorded in the seated shoe study include
 * raising a leg and inserting the foot (Miyadera and Furuta 2019, J Phys Ther
 * Sci 31:387, Table 2, https://pmc.ncbi.nlm.nih.gov/articles/PMC6451954/). The
 * slow hand phase here is an authored stage timing.
 * Parameter context: The live entry and held or worn footwear.
 * Parameter side: The foot that enters or leaves the footwear.
 * Parameter hand: The hand that holds the prop.
 * Parameter remove: Whether to take it off instead of putting it on.
 * Returns: A seated performance with an actual aperture crossing and custody
 * transfer.
 * For a failed seat, reach, identity or fit.
 */
export function wardrobeFoot(
  context: IAutoMovieMotionHumanActionContext<wardrobeHands.IPropParams>,
  side: AutoMovieHumanSide,
  hand: AutoMovieHumanSide,
  remove: boolean,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params }: typeof context = context;
  if (remove && entry.holds[hand] !== undefined)
    throw wardrobeHands.refusal(
      "hand",
      hand,
      "clear the hand that removes the footwear",
    );
  // The foot is presented by the first of the fixed presentations whose hand
  // trajectory is laid (`wardrobeFootPassage.presentations`): one body reaches
  // its footwear clear of its own thigh at a knee flexion and hip side angle
  // another does not, and the trajectory itself, not a reading of a few
  // instants, is what clears the arm. Where none is laid, the nearest miss
  // refuses.
  const reader: IAutoMovieMotionHumanPropReader = context.prop(params.prop);
  const picked: IAutoMovieMotionHumanHeld.IHeld | undefined = remove
    ? undefined
    : motionHumanHeld(context, hand, params.prop);
  // The hand works the heel counter's side toward its own side of the body,
  // beside the heel and outside the shin: the side whose outward normal
  // points from the other shoulder toward the working one.
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    pickUpPostureShoulder(context, hand, entry.posture),
    pickUpPostureShoulder(
      context,
      hand === "left" ? "right" : "left",
      entry.posture,
    ),
  );
  function counter(shoe: IAutoMovieRigidTransform): IAutoMovieAffordance {
    const left: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineQuaternion.rotateVector(shoe.rotation, {
        x: 1,
        y: 0,
        z: 0,
      }),
      toward,
    );
    return wardrobeHands.site(
      reader.prop,
      left >= 0 ? "heelLeft" : "heelRight",
      "handle",
    );
  }
  // Where the hand grips the footwear: putting on, where it holds it;
  // taking off, the heel counter's side it takes.
  const passage: ReturnType<typeof wardrobeFootPassage> = wardrobeFootPassage(
    context,
    side,
    hand,
    remove,
    (shoe: IAutoMovieRigidTransform): IAutoMovieVector3 =>
      picked === undefined
        ? AutoMovieEngineRigidTransform.compose(shoe, wardrobeHands.frame(counter(shoe)))
            .position
        : AutoMovieEngineRigidTransform.parent(shoe, picked.frame).position,
  );
  let nearest: AutoMovieMotionHumanRefusal | undefined;
  for (const presentation of wardrobeFootPassage.presentations(side, hand))
    try {
      return present(passage(presentation));
    } catch (error: unknown) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      if (error.kind !== "reach") throw error;
      if (nearest === undefined || nearer(error, nearest)) nearest = error;
    }
  throw nearest!;

  // The donning or removal on one presentation of the foot.
  function present(
    passage: wardrobeFootPassage.IPassage,
  ): IAutoMovieMotionHumanActionPlan {
    const base: IAutoMovieMotionHumanActionPlan = passage.plan;
    const holdStart: number = event(base, "footRaised");
    const holdEnd: number = event(base, "footLowering");
    const hold: number = holdEnd - holdStart;
    const gripTime: number = holdStart + hold * wardrobeFootPassage.PHASES.grip;
    const passTime: number = holdStart + hold * wardrobeFootPassage.PHASES.pass;
    const finish: number = holdStart + hold * wardrobeFootPassage.PHASES.finish;
    const atWork: IAutoMovieMotionHumanPosture = passage.worn;
    const opening: IAutoMovieAffordance = wardrobeHands.site(
      reader.prop,
      "opening",
      "aperture",
    );
    wardrobeHands.middle(opening);
    const wear: IAutoMovieAffordance = wardrobeHands.site(
      reader.prop,
      "wear",
      "socket",
    );
    const foot: AutoMovieHumanoidBone =
      side === "left" ? "leftFoot" : "rightFoot";
    const seated: IAutoMovieRigidTransform = passage.placed;
    // The foot where it wears the footwear lies within the opening by the
    // air, a quarter of it at either side and half of it at either end: its
    // colliders' bounds in the footwear's own frame, so the foot's turn on
    // its bone and its toe-out are read as they are.
    const middle: IAutoMovieVector3 = wardrobeHands.middle(opening).position;
    const room: wardrobeFootPassage.IFootprint = wardrobeFootPassage.footprint(
      body,
      atWork,
      side,
      seated,
    );
    if (
      room.min.x < middle.x - opening.width! / 2 + AIR / 4 ||
      room.max.x > middle.x + opening.width! / 2 - AIR / 4 ||
      room.min.z < middle.z - opening.height! / 2 + AIR / 2 ||
      room.max.z > middle.z + opening.height! / 2 - AIR / 2
    )
      throw wardrobeHands.refusal(
        "opening",
        params.prop,
        "the footwear opening cannot clear the selected foot",
      );
    const depth: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(
        wardrobeHands.middle(opening).position,
        wear.frame.translation,
      ),
      { x: 0, y: 1, z: 0 },
    );
    if (depth <= 0)
      throw wardrobeHands.refusal(
        "opening",
        opening.id,
        "the heel seat must lie below the actual opening",
      );
    // The hand where the entry shows it, clear of the body: the seat holds the
    // body still, so the upright trunk at the action's start and end shows it
    // there again. A grip read on the leaned trunk at the entry's arm angles
    // lies where that arm sinks into the hips.
    const resting: IAutoMovieRigidTransform = wardrobeHands.grip(
      body,
      entry.posture,
      hand,
    );

    // A worn foot determines the approach frame without asking the hand that will take over.
    const wornOffset: IAutoMovieRigidTransform | undefined = remove
      ? AutoMovieEngineRigidTransform.relative(
          wardrobeHands.bone(body, entry.posture, foot),
          reader.frame(context.start - 1e-6),
        )
      : undefined;
    const worn: IAutoMovieRigidTransform =
      wornOffset === undefined
        ? seated
        : AutoMovieEngineRigidTransform.compose(
            wardrobeHands.bone(body, atWork, foot),
            wornOffset,
          );
    if (
      remove &&
      (AutoMovieEngineVector3.distance(worn.position, seated.position) >
        wardrobeHands.MISS ||
        AutoMovieEngineQuaternion.angle(worn.rotation, seated.rotation) >
          Math.PI / 12)
    )
      throw wardrobeHands.refusal(
        "opening",
        params.prop,
        "the named prop is not fitted to the selected foot",
      );
    const removalGrip: IAutoMovieRigidTransform = gripFrame(
      body,
      reader.prop,
      worn,
      counter(worn),
      hand,
    );
    const caught: IAutoMovieRigidTransform = wardrobeHands.grip(
      body,
      wardrobeHands.arm(body, atWork, hand, removalGrip),
      hand,
    );
    const offset: IAutoMovieRigidTransform =
      picked?.frame ?? AutoMovieEngineRigidTransform.relative(caught, worn);
    function fit(goal: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
      return AutoMovieEngineRigidTransform.parent(goal, offset);
    }
    // Putting on, the hand sets the footwear down beside the foot, slides it
    // in under the hovering foot and holds it while the toes and then the
    // heel go in; taking off, it takes the heel counter's side while the heel
    // and then the toes come out, and slides the footwear out beside the
    // foot.
    const beside: IAutoMovieRigidTransform = fit(passage.beside);
    const taking: IAutoMovieRigidTransform = remove ? removalGrip : beside;
    const crossing: IAutoMovieRigidTransform = remove
      ? removalGrip
      : fit(seated);
    const terminal: IAutoMovieRigidTransform = remove ? beside : crossing;
    const approach = wardrobeHands.preparePath(resting, taking);
    const pass = wardrobeHands.preparePath(taking, crossing);
    const finishGrip = wardrobeHands.preparePath(crossing, terminal);
    const returnGrip = wardrobeHands.preparePath(terminal, resting);
    function target(seconds: number): IAutoMovieRigidTransform {
      if (seconds <= gripTime) return approach(seconds / gripTime);
      if (seconds <= passTime)
        return pass((seconds - gripTime) / (passTime - gripTime));
      if (seconds <= finish)
        return finishGrip((seconds - passTime) / (finish - passTime));
      return returnGrip((seconds - finish) / (base.duration - finish));
    }
    // A demand that leaves the arm out (`trajectoryArmGoal`, the arm on its
    // trajectory) takes no goal of it (`wardrobeHands.arm`).
    function posture(
      seconds: number,
      channels?: readonly AutoMovieMotionHumanChannel[],
    ): IAutoMovieMotionHumanPosture {
      return wardrobeHands.arm(
        body,
        base.posture(seconds),
        hand,
        target(seconds),
        channels,
      );
    }
    // The posed hand on the footwear's grip at the exchange's instants, within
    // the wearable contact's tolerance (`wardrobeHands.MISS`, the check
    // `wardrobeHands.verify` makes): a hand that cannot hold the grip where
    // the foot takes the footwear is a reach this body lacks, not a wrong
    // wearable.
    for (const at of [gripTime, passTime, finish]) {
      const miss: number = AutoMovieEngineVector3.distance(
        wardrobeHands.grip(body, posture(at), hand).position,
        target(at).position,
      );
      if (miss > wardrobeHands.MISS)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "hand",
          value: 1000 * miss,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: 1000 * wardrobeHands.MISS,
            unit: "mm",
          },
          reason: `the ${hand} hand cannot hold ${params.prop} ${remove ? "by its heel counter" : "as it holds it"} where the ${side} foot ${remove ? "leaves" : "enters"} it: the posed grip misses by ${(1000 * miss).toFixed(1)} mm at ${at.toFixed(3)} s`,
          fix: "work the footwear from a body that reaches its grip beside the heel: a lower seat, or the foot presented nearer the hand",
        });
    }
    const from: number = remove ? gripTime : 0;
    const to: number = remove ? base.duration : finish;

    // The traced plan, whose posture is the hand the performance shows: the
    // shell's custody reads that hand, so the shown shell lands on its target
    // whatever branch or swivel the trajectory took. Set once the trajectory is laid.
    const trajectory: ITrajectory = {};
    const shell: ReturnType<typeof wardrobeHands.preparePath> | undefined =
      remove ? wardrobeHands.preparePath(worn, passage.beside) : undefined;
    let closureOffset: IAutoMovieRigidTransform = offset;
    function held(seconds: number): IAutoMovieMotionHumanPosture {
      return trajectory.shown === undefined
        ? posture(seconds)
        : trajectory.shown.posture(seconds);
    }
    const contact: IAutoMovieMotionHumanContactWindow = {
      ...wardrobeHands.contact(
        params.prop,
        hand,
        from / base.duration,
        to / base.duration,
      ),
      // The small round pull can roll and slide in the fingers as the shell
      // aligns to the foot. Once aligned the shell lies on its own admitted
      // frame, its attitude and its place, not on where the fitted hand lands
      // within its 10 mm, so the passage keeps the opening square to the foot
      // and the worn offset taken at `finish` is the seated frame itself.
      inHand: (
        share: number,
        grip?: IAutoMovieRigidTransform,
        readGrip?: (seconds: number) => IAutoMovieRigidTransform,
      ): IAutoMovieRigidTransform => {
        const time: number = from + share * (to - from);
        const at: number = Math.min(time, finish);
        const rollStart: number = remove ? gripTime : holdStart;
        const rollEnd: number = remove ? passTime : gripTime;
        const fraction: number = (at - rollStart) / (rollEnd - rollStart);
        if (fraction <= 0)
          return wardrobeHands.roll(
            body,
            entry.posture,
            hand,
            target(at),
            fraction,
          );
        const prepared: IAutoMovieRigidTransform | undefined =
          at === time
            ? grip
            : shell === undefined
              ? undefined
              : readGrip?.(context.start + at);
        const displayed: IAutoMovieRigidTransform =
          prepared ?? wardrobeHands.grip(body, held(at), hand);
        // Custody composes this displacement before its stored closure offset.
        const full: IAutoMovieRigidTransform =
          shell === undefined
            ? AutoMovieEngineRigidTransform.relative(displayed, target(at))
            : AutoMovieEngineRigidTransform.parent(
                AutoMovieEngineRigidTransform.relative(
                  displayed,
                  shell((at - passTime) / (finish - passTime)),
                ),
                closureOffset,
              );
        const u: number =
          AutoMovieEngineMotionSampling.minimumJerkShare(fraction);
        return {
          position: AutoMovieEngineVector3.scale(full.position, u),
          rotation: AutoMovieEngineQuaternion.slerp(
            { x: 0, y: 0, z: 0, w: 1 },
            full.rotation,
            u,
          ),
        };
      },
    };
    // The hand is laid as one trajectory over its target (`trajectoryArmGoal`): the
    // planner's reach to the footwear, the passage read at every second with
    // branch and swivel continuity, and the planner's return, in place of a
    // fresh fit at each second, whose seeded display could take another
    // forearm twist than the fit the shell's custody reads. The checks above
    // read the goal. The trajectory spans the whole action, from the entry's arm to
    // the upright trunk at the foot's set-down: the trunk leans over the raised
    // foot before the hold and straightens after it, and an arm kept at its
    // entry angles on that lean sinks into the hips (52.8 mm on m1 seated).
    const shown: IAutoMovieMotionHumanActionPlan = trajectoryArmGoal({
      context,
      side: hand,
      rest: humanArmAnglesAngles(entry.pose, hand),
      span: { start: 0, ready: gripTime, relax: finish, end: base.duration },
      plan: {
        ...base,
        events: [
          ...base.events,
          { name: "footwearReady", share: gripTime / base.duration },
          { name: "footwearOpening", share: passTime / base.duration },
          {
            name: remove ? "footwearClear" : "footwearWorn",
            share: finish / base.duration,
          },
          { name: "relax", share: 1 },
        ],
        contacts: [...base.contacts, contact],
        hands: [hand],
        ...(remove
          ? {
              holds: [
                {
                  prop: params.prop,
                  side: hand,
                  from: gripTime / base.duration,
                },
              ],
            }
          : {
              wears: [
                { prop: params.prop, bone: foot, from: finish / base.duration },
              ],
            }),
        posture,
      },
    });
    trajectory.shown = shown;
    if (wornOffset !== undefined) {
      // The admitted wrist may turn differently from the preliminary grip fit.
      const closure: IAutoMovieMotionHumanPosture = shown.posture(gripTime);
      closureOffset = AutoMovieEngineRigidTransform.relative(
        wardrobeHands.grip(body, closure, hand),
        AutoMovieEngineRigidTransform.compose(
          wardrobeHands.bone(body, closure, foot),
          wornOffset,
        ),
      );
    }
    return shown;
  }
}

/*
 * Whether one refusal's miss is nearer than another's: a measured miss under
 * an unmeasured one, a smaller under a larger.
 */
function nearer(
  a: AutoMovieMotionHumanRefusal,
  b: AutoMovieMotionHumanRefusal,
): boolean {
  if (typeof a.value !== "number") return false;
  return typeof b.value !== "number" || a.value < b.value;
}

/*
 * Positive axial clearance at either end of a visible hand-foot exchange.
 */
const AIR: number = 0.025;

/*
 * The traced plan once it is laid, read by the shell's custody through the
 * hand it shows.
 */
interface ITrajectory {
  /*
   * The traced plan; absent until the trajectory is laid.
   */
  shown?: IAutoMovieMotionHumanActionPlan;
}

/*
 * Find an actual phase boundary in seconds.
 */
function event(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
  return (
    plan.events.find(
      (key: IAutoMovieMotionEvent): boolean => key.name === name,
    )!.share * plan.duration
  );
}

/*
 * At removal, take the heel counter's side as a pick up takes a handle
 * (`humanGraspHand`): the hand from the grip's outer side, wrapped about its
 * line, so taking off and putting on hold the footwear alike.
 */
function gripFrame(
  body: IAutoMovieMotionHumanActionContext["body"],
  prop: IAutoMovieMotionHumanPropReader["prop"],
  shoe: IAutoMovieRigidTransform,
  hold: IAutoMovieAffordance,
  hand: AutoMovieHumanSide,
): IAutoMovieRigidTransform {
  const wrist: IAutoMovieMotionHumanHand.IWrist = humanGraspHand(
    body,
    hand,
    humanGraspAt(prop, hold.id, shoe),
  );
  return {
    position: AutoMovieEngineVector3.add(
      wrist.point,
      AutoMovieEngineQuaternion.rotateVector(
        wrist.rotation,
        HumanHand.offset(body, hand, "grip").point,
      ),
    ),
    rotation: wrist.rotation,
  };
}
