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
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { prepareHumanArmTargetFromWrist } from "../../compose/internal/humanArmTargetFromWrist";
import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { HumanGraspTarget } from "../../compose/internal/HumanGraspTarget";
import { prepareHumanGraspHand } from "../../compose/internal/prepareHumanGraspHand";
import { preparePickUpPostureShoulder } from "../../handling/internal/pickUpPostureShoulder";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { preparePlaceHumanHandSurface } from "../../posture/internal/placeHumanHandSurface";
import { prepareWardrobeFootBend } from "./prepareWardrobeFootBend";
import { wardrobeFootPassage } from "./wardrobeFootPassage";
import {
  type IWardrobeFootTrace,
  WARDROBE_FOOT_TRACE,
} from "./wardrobeFootTrace";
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
 * Parameter clock: The optional placed opening, clear and end, in seconds.
 * Returns: A seated performance with an actual aperture crossing and custody
 * transfer.
 * For a failed seat, reach, identity or fit.
 */
export function wardrobeFoot(
  context: IAutoMovieMotionHumanActionContext<wardrobeHands.IPropParams>,
  side: AutoMovieHumanSide,
  hand: AutoMovieHumanSide,
  remove: boolean,
  clock?: IWardrobeFootClock,
): IAutoMovieMotionHumanActionPlan {
  return prepareWardrobeFoot(context, side, hand, remove, clock, (_times, show) =>
    show(),
  );
}

/** Read the natural clock of an admitted exchange. */
export function measureWardrobeFoot(
  context: IAutoMovieMotionHumanActionContext<wardrobeHands.IPropParams>,
  side: AutoMovieHumanSide,
  hand: AutoMovieHumanSide,
  remove: boolean,
): IWardrobeFootClock {
  return prepareWardrobeFoot(
    context,
    side,
    hand,
    remove,
    undefined,
    (times) => times,
  );
}

/** Admit a presentation before supplying its requested result. */
function prepareWardrobeFoot<Result>(
  context: IAutoMovieMotionHumanActionContext<wardrobeHands.IPropParams>,
  side: AutoMovieHumanSide,
  hand: AutoMovieHumanSide,
  remove: boolean,
  clock: IWardrobeFootClock | undefined,
  read: (
    times: IWardrobeFootClock,
    show: () => IAutoMovieMotionHumanActionPlan,
  ) => Result,
): Result {
  const { body, entry, params }: typeof context = context;
  const opposite: AutoMovieHumanoidBone =
    side === "left" ? "rightFoot" : "leftFoot";
  if (
    context.carrier !== undefined ||
    entry.base.kind !== "seated" ||
    entry.base.seat === undefined ||
    entry.base.seat.astride === true ||
    !entry.supports.some(
      (contact: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        contact.kind === "seat",
    ) ||
    !entry.supports.some(
      (contact: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        contact.part === opposite && contact.kind === "plant",
    )
  )
    throw wardrobeHands.refusal(
      "base",
      entry.base.kind,
      "footwear exchange needs a stationary chair and an opposite foot plant",
    );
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
  // Where the hand grips the footwear: putting on, where it holds it;
  // taking off, the heel counter's side it takes.
  const pickedParent: ReturnType<
    typeof AutoMovieEngineRigidTransform.prepareParent
  > | undefined =
    picked === undefined
      ? undefined
      : AutoMovieEngineRigidTransform.prepareParent(picked.frame);
  const gripSite: IAutoMovieVector3 = HumanHand.prepareOffset(body, hand, "grip")()
    .point;
  const wristAt: ReturnType<typeof preparePlaceHumanHandSurface> =
    preparePlaceHumanHandSurface(gripSite);
  const frameOf: ReturnType<typeof prepareGripFrame> | undefined = remove
    ? prepareGripFrame(context, reader.prop, hand, gripSite)
    : undefined;
  const passage: ReturnType<typeof wardrobeFootPassage> = wardrobeFootPassage(
    context,
    side,
    hand,
    remove,
    (shoe: IAutoMovieRigidTransform): IAutoMovieVector3 => {
      const grip: IAutoMovieRigidTransform = pickedParent === undefined
        ? frameOf!(shoe)
        : pickedParent(shoe);
      return wristAt(grip.position, grip.rotation).point;
    },
  );
  const foot: AutoMovieHumanoidBone =
    side === "left" ? "leftFoot" : "rightFoot";
  const gripOf: ReturnType<typeof wardrobeHands.prepareGrip> =
    wardrobeHands.prepareGrip(body, hand);
  const footBone: ReturnType<typeof wardrobeHands.prepareBone> =
    wardrobeHands.prepareBone(body, foot);
  const limb: "leftArm" | "rightArm" =
    hand === "left" ? "leftArm" : "rightArm";
  const armGoal: ReturnType<typeof prepareHumanArmTargetFromWrist> =
    prepareHumanArmTargetFromWrist(gripSite);
  const arm: Parameters<typeof AutoMovieMotionHumanBend.prepareSolve>[0] = {
    body,
    side: hand,
    fallback: "hang",
  };
  const bendAt: ReturnType<typeof AutoMovieMotionHumanBend.prepareSolve> =
    AutoMovieMotionHumanBend.prepareSolve(arm);
  const prepareHeldBend: ReturnType<typeof prepareWardrobeFootBend.placed> =
    prepareWardrobeFootBend.placed(body, hand);
  const roll: ReturnType<typeof wardrobeHands.prepareRoll> =
    wardrobeHands.prepareRoll(body, hand);
  const rest: ReturnType<ReturnType<typeof prepareHumanArmAnglesAngles>> =
    prepareHumanArmAnglesAngles(hand)(entry.pose);
  let restingGrip: IAutoMovieRigidTransform | undefined;
  let entryWear: IAutoMovieRigidTransform | undefined;
  let nearest: AutoMovieMotionHumanRefusal | undefined;
  const trace: IWardrobeFootTrace[typeof WARDROBE_FOOT_TRACE] = (
    context as typeof context & IWardrobeFootTrace
  )[WARDROBE_FOOT_TRACE];
  for (const presentation of wardrobeFootPassage.presentations(side, hand))
    try {
      trace?.({ presentation, stage: "footing" });
      return present(passage(presentation), presentation);
    } catch (error: unknown) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      trace?.({ presentation, stage: "refused", refusal: error });
      if (error.kind !== "reach") throw error;
      if (nearest === undefined || nearer(error, nearest)) nearest = error;
    }
  throw nearest!;

  // The donning or removal on one presentation of the foot.
  function present(
    passage: wardrobeFootPassage.IPassage,
    presentation: wardrobeFootPassage.IPresentation,
  ): Result {
    trace?.({ presentation, stage: "grip" });
    const natural: IAutoMovieMotionHumanActionPlan = passage.plan;
    const raised: number = event(natural, "footRaised");
    const wait: number = event(natural, "footLowering") - raised;
    const grip: number = raised + wait * wardrobeFootPassage.PHASES.grip;
    const suggested: IWardrobeFootClock = {
      opening: raised + wait * wardrobeFootPassage.PHASES.pass,
      clear: raised + wait * wardrobeFootPassage.PHASES.finish,
      end: natural.end,
    };
    const write: (time: number) => number =
      clock === undefined
        ? (time: number): number => time
        : prepareFootwearTime(suggested, clock);
    const base: IAutoMovieMotionHumanActionPlan =
      clock === undefined
        ? natural
        : placeFootwearBase(
            natural,
            clock.end,
            write,
            prepareFootwearTime(clock, suggested),
          );
    const holdStart: number = write(raised);
    const gripTime: number = write(grip);
    const passTime: number = clock?.opening ?? suggested.opening;
    const finish: number = clock?.clear ?? suggested.clear;
    const transition: number = write(passage.transition);
    const atWork: IAutoMovieMotionHumanPosture = passage.worn;
    const opening: IAutoMovieAffordance = wardrobeHands.site(
      reader.prop,
      "opening",
      "aperture",
    );
    // The opening's middle, which refuses an aperture without dimensions.
    const aperture: IAutoMovieRigidTransform = wardrobeHands.middle(opening);
    const wear: IAutoMovieAffordance = wardrobeHands.site(
      reader.prop,
      "wear",
      "socket",
    );
    const seated: IAutoMovieRigidTransform = passage.placed;
    // The foot where it wears the footwear lies within the opening by the
    // air, a quarter of it at either side and half of it at either end: its
    // colliders' bounds in the footwear's own frame, so the foot's turn on
    // its bone and its toe-out are read as they are.
    const middle: IAutoMovieVector3 = aperture.position;
    const room: wardrobeFootPassage.IFootprint = passage.footprint();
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
        aperture.position,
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
    const resting: IAutoMovieRigidTransform =
      restingGrip ??= gripOf(entry.posture);
    // A worn foot determines the approach frame without asking the hand that
    // will take over.
    const wornOffset: IAutoMovieRigidTransform | undefined = remove
      ? (entryWear ??= AutoMovieEngineRigidTransform.prepareRelative(
          footBone(entry.posture),
        )(reader.frame(context.offset - 1e-6)))
      : undefined;
    const worn: IAutoMovieRigidTransform =
      wornOffset === undefined
        ? seated
        : AutoMovieEngineRigidTransform.prepareCompose(footBone(atWork))(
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
    const removalGrip: IAutoMovieRigidTransform | undefined = remove
      ? frameOf!(worn)
      : undefined;
    let wornBend: ReturnType<typeof prepareHeldBend> | undefined;
    const bendWhenWorn: ReturnType<typeof prepareHeldBend> = (wrist) =>
      (wornBend ??= prepareHeldBend(atWork))(wrist);
    function armGrip(
      posture: IAutoMovieMotionHumanPosture,
      wrist: IAutoMovieMotionHumanHand.IWrist,
      bend: IAutoMovieVector3,
    ): IAutoMovieMotionHumanPosture {
      return {
        ...posture,
        limbs: { ...posture.limbs, [limb]: armGoal(wrist, bend) },
      };
    }
    const offset: IAutoMovieRigidTransform =
      picked?.frame ??
      (() => {
        const wrist: IAutoMovieMotionHumanHand.IWrist = wristAt(
          removalGrip!.position,
          removalGrip!.rotation,
        );
        return AutoMovieEngineRigidTransform.prepareRelative(
          gripOf(armGrip(atWork, wrist, bendWhenWorn(wrist))),
        )(worn);
      })();
    const fit: ReturnType<typeof AutoMovieEngineRigidTransform.prepareParent> =
      pickedParent ?? AutoMovieEngineRigidTransform.prepareParent(offset);
    // Putting on, the hand sets the footwear down beside the foot, slides it
    // in under the hovering foot and holds it while the toes and then the
    // heel go in; taking off, it takes the heel counter's side while the heel
    // and then the toes come out, and slides the footwear out beside the
    // foot.
    const beside: IAutoMovieRigidTransform = fit(passage.beside);
    const taking: IAutoMovieRigidTransform = removalGrip ?? beside;
    const crossing: IAutoMovieRigidTransform = removalGrip ?? fit(seated);
    const terminal: IAutoMovieRigidTransform = remove ? beside : crossing;
    const approach = wardrobeHands.preparePath(resting, taking);
    const pass = wardrobeHands.preparePath(taking, crossing);
    const finishGrip = wardrobeHands.preparePath(crossing, terminal);
    const returnGrip = wardrobeHands.preparePath(terminal, resting);
    const heldGrip: IAutoMovieRigidTransform = (remove ? pass : finishGrip)(0);
    const heldWrist: IAutoMovieMotionHumanHand.IWrist = wristAt(
      heldGrip.position,
      heldGrip.rotation,
    );
    const elbow: ReturnType<typeof prepareWardrobeFootBend> =
      prepareWardrobeFootBend({
        approach: gripTime,
        opening: passTime,
        clear: finish,
        transition,
        heldWrist,
        remove,
        worn: bendWhenWorn,
        hover: () => prepareHeldBend(passage.hovered()),
        passing: (wrist) => prepareHeldBend(support(transition))(wrist),
        solve: bendAt,
      });
    // Each leg of the hand's route holds from its start to the next one's.
    function target(t: number): IAutoMovieRigidTransform {
      if (t < gripTime) return approach(t / gripTime);
      if (t < passTime)
        return remove ? heldGrip : pass((t - gripTime) / (passTime - gripTime));
      if (t < finish)
        return remove
          ? finishGrip((t - passTime) / (finish - passTime))
          : heldGrip;
      return returnGrip((t - finish) / (base.end - finish));
    }
    // The body read and its arm goal share a support pose during admission.
    // A support-only read therefore skips the elbow fit and the arm goal.
    let supports: Map<number, IAutoMovieMotionHumanPosture> | undefined =
      new Map();
    function support(t: number): IAutoMovieMotionHumanPosture {
      const known: IAutoMovieMotionHumanPosture | undefined = supports?.get(t);
      if (known !== undefined) return known;
      const at: IAutoMovieMotionHumanPosture = base.posture(t);
      supports?.set(t, at);
      return at;
    }
    function aim(
      t: number,
      grip: IAutoMovieRigidTransform,
    ): IAutoMovieMotionHumanPosture {
      const at: IAutoMovieMotionHumanPosture = support(t);
      const stationary: boolean = grip === heldGrip;
      const wrist: IAutoMovieMotionHumanHand.IWrist = stationary
        ? { point: { ...heldWrist.point }, rotation: { ...heldWrist.rotation } }
        : wristAt(grip.position, grip.rotation);
      return armGrip(at, wrist, elbow(t, at, wrist));
    }
    // A demand that leaves the arm out takes no goal of it.
    // Share the arm goal between the preflight keys and repeated goal reads.
    let samples: Map<number, IAutoMovieMotionHumanPosture> | undefined =
      new Map();
    function posture(t: number): IAutoMovieMotionHumanPosture {
      const known: IAutoMovieMotionHumanPosture | undefined = samples?.get(t);
      if (known !== undefined) return known;
      const aimed: IAutoMovieMotionHumanPosture = aim(t, target(t));
      samples?.set(t, aimed);
      return aimed;
    }
    function preparePosture(
      channels?: readonly AutoMovieMotionHumanChannel[],
    ): IAutoMovieMotionHumanActionPlan.Read {
      return channels !== undefined && !channels.includes(limb)
        ? base.posture
        : posture;
    }
    // The posed hand on the footwear's grip at the exchange's instants, within
    // the wearable contact's tolerance (`wardrobeHands.MISS`, the check
    // `wardrobeHands.verify` makes): a hand that cannot hold the grip where
    // the foot takes the footwear is a reach this body lacks, not a wrong
    // wearable.
    for (const t of [gripTime, passTime, finish]) {
      const grip: IAutoMovieRigidTransform = target(t);
      const aimed: IAutoMovieMotionHumanPosture = samples.get(t) ?? aim(t, grip);
      samples.set(t, aimed);
      const miss: number = AutoMovieEngineVector3.distance(
        gripOf(aimed).position,
        grip.position,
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
          reason: `the ${hand} hand cannot hold ${params.prop} ${remove ? "by its heel counter" : "as it holds it"} where the ${side} foot ${remove ? "leaves" : "enters"} it: the posed grip misses by ${(1000 * miss).toFixed(1)} mm at ${t.toFixed(3)} s`,
          fix: "work the footwear from a body that reaches its grip beside the heel: a lower seat, or the foot presented nearer the hand",
        });
    }
    const start: number = remove ? gripTime : 0;
    const end: number = remove ? base.end : finish;

    const shell: ReturnType<typeof wardrobeHands.preparePath> | undefined =
      remove ? wardrobeHands.preparePath(worn, passage.beside) : undefined;
    const {
      share,
    }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    function prepareContact(
      read: IAutoMovieMotionHumanActionPlan.Read,
      closureOffset: IAutoMovieRigidTransform,
    ): IAutoMovieMotionHumanContactWindow {
      const carry =
        shell === undefined
          ? undefined
          : AutoMovieEngineRigidTransform.prepareParent(closureOffset);
      return {
        ...wardrobeHands.contact(
          params.prop,
          hand,
          start / base.end,
          end / base.end,
        ),
        // The small round pull can roll and slide in the fingers as the shell
        // aligns to the foot. Once aligned the shell lies on its own admitted
        // frame, its attitude and its place, not on where the fitted hand lands
        // within its 10 mm, so the passage keeps the opening square to the foot
        // and the worn offset taken at `finish` is the seated frame itself.
        inHand: (
          ratio: number,
          grip?: IAutoMovieRigidTransform,
          readGrip?: (t: number) => IAutoMovieRigidTransform,
        ): IAutoMovieRigidTransform => {
          const time: number = start + ratio * (end - start);
          const t: number = Math.min(time, finish);
          const rollStart: number = remove ? gripTime : holdStart;
          const rollEnd: number = remove ? passTime : gripTime;
          const turned: number = (t - rollStart) / (rollEnd - rollStart);
          if (turned <= 0) return roll(entry.posture, target(t), turned);
          const prepared: IAutoMovieRigidTransform | undefined =
            t === time
              ? grip
              : shell === undefined
                ? undefined
                : readGrip?.(context.offset + t);
          const displayed: IAutoMovieRigidTransform =
            prepared ?? gripOf(read(t));
          // Custody composes this displacement before its stored closure offset.
          const full: IAutoMovieRigidTransform =
            shell === undefined
              ? AutoMovieEngineRigidTransform.prepareRelative(displayed)(
                  target(t),
                )
              : carry!(
                  AutoMovieEngineRigidTransform.prepareRelative(displayed)(
                    shell((t - passTime) / (finish - passTime)),
                  ),
                );
          const u: number = share(turned);
          return {
            position: AutoMovieEngineVector3.scale(full.position, u),
            rotation: AutoMovieEngineQuaternion.prepareSlerp(
              { x: 0, y: 0, z: 0, w: 1 },
              full.rotation,
            )(u),
          };
        },
      };
    }
    const contact: IAutoMovieMotionHumanContactWindow = prepareContact(
      posture,
      offset,
    );
    // The hand is laid as one trajectory over its target (`trajectoryArmGoal`): the
    // planner's reach to the footwear, the passage read at every second with
    // branch and swivel continuity, and the planner's return, in place of a
    // fresh fit at each second, whose seeded display could take another
    // forearm twist than the fit the shell's custody reads. The checks above
    // read the goal. The trajectory spans the whole action, from the entry's arm to
    // the upright trunk at the foot's set-down: the trunk leans over the raised
    // foot before the hold and straightens after it, and an arm kept at its
    // entry angles on that lean sinks into the hips (52.8 mm on m1 seated).
    trace?.({ presentation, stage: "trajectory" });
    const shown: IAutoMovieMotionHumanActionPlan = trajectoryArmGoal({
      context,
      side: hand,
      base: { ...base, posture: support },
      rest,
      span: {
        start: 0,
        ready: gripTime,
        relax: finish,
        end: base.end,
        knots: [transition],
      },
      plan: {
        ...base,
        events: [
          ...base.events,
          { name: "footwearReady", time: gripTime },
          { name: "footwearOpening", time: passTime },
          {
            name: remove ? "footwearClear" : "footwearWorn",
            time: finish,
          },
          { name: "relax", time: base.end },
        ],
        contacts: [...base.contacts, contact],
        hands: [hand],
        ...(remove
          ? {
              holds: [
                {
                  prop: params.prop,
                  side: hand,
                  start: gripTime / base.end,
                },
              ],
            }
          : {
              wears: [
                { prop: params.prop, bone: foot, start: finish / base.end },
              ],
            }),
        posture,
        preparePosture,
      },
    });
    trace?.({ presentation, stage: "admitted" });
    samples = undefined;
    supports = undefined;
    function prepareShown(
      source: IAutoMovieMotionHumanActionPlan,
    ): IAutoMovieMotionHumanActionPlan {
      // The shell follows the admitted wrist, whose turn can differ from the
      // grip fitted before the trajectory was laid.
      const closureOffset: IAutoMovieRigidTransform =
        wornOffset === undefined
          ? offset
          : (() => {
              const closure: IAutoMovieMotionHumanPosture =
                source.posture(gripTime);
              return AutoMovieEngineRigidTransform.prepareRelative(
                gripOf(closure),
              )(
                AutoMovieEngineRigidTransform.prepareCompose(footBone(closure))(
                  wornOffset,
                ),
              );
            })();
      const placed: IAutoMovieMotionHumanContactWindow = prepareContact(
        source.posture,
        closureOffset,
      );
      const { prepare, ...prepared } = source;
      return {
        ...prepared,
        contacts: source.contacts.map((window) =>
          window.inHand === contact.inHand
            ? { ...window, inHand: placed.inHand! }
            : window,
        ),
        ...(prepare === undefined
          ? {}
          : { prepare: () => prepareShown(prepare.call(source)) }),
      };
    }
    return read(suggested, () => prepareShown(shown));
  }
}

/** Fixed instants at which the footwear opens, clears and settles. */
export interface IWardrobeFootClock {
  opening: number;
  clear: number;
  end: number;
}

/** Place the support and foot path before fitting the hand and its custody. */
function placeFootwearBase(
  base: IAutoMovieMotionHumanActionPlan,
  end: number,
  write: (time: number) => number,
  read: (time: number) => number,
): IAutoMovieMotionHumanActionPlan {
  return {
    ...base,
    end,
    events: base.events.map((key) => ({ ...key, time: write(key.time) })),
    // The seat and opposite sole keep the same full-action support windows.
    posture: (time, projection, evaluation) =>
      base.posture(read(time), projection, evaluation),
  };
}

/** Convert an action second between corresponding stationary phase keys. */
function prepareFootwearTime(
  from: IWardrobeFootClock,
  to: IWardrobeFootClock,
): (t: number) => number {
  const approach: number = to.opening / from.opening;
  const pass: number = (to.clear - to.opening) / (from.clear - from.opening);
  const settle: number = (to.end - to.clear) / (from.end - from.clear);
  return (t: number): number => {
    if (t < from.opening) return t * approach;
    if (t < from.clear) return to.opening + (t - from.opening) * pass;
    if (t < from.end) return to.clear + (t - from.clear) * settle;
    return to.end;
  };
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
 * Find an actual phase boundary in seconds.
 */
function event(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
  return (
    plan.events.find(
      (key: IAutoMovieMotionEvent): boolean => key.name === name,
    )!.time
  );
}

/*
 * At removal, take the heel counter's side as a pick up takes a handle
 * (`humanGraspHand`): the hand from the grip's outer side, wrapped about its
 * line, so taking off and putting on hold the footwear alike.
 */
function prepareGripFrame(
  context: IAutoMovieMotionHumanActionContext<wardrobeHands.IPropParams>,
  prop: IAutoMovieMotionHumanPropReader["prop"],
  hand: AutoMovieHumanSide,
  site: IAutoMovieVector3,
): (shoe: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
  const { body, entry }: typeof context = context;
  // Choose the heel counter side that faces the working shoulder.
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    preparePickUpPostureShoulder(context, hand)(entry.posture),
    preparePickUpPostureShoulder(
      context,
      hand === "left" ? "right" : "left",
    )(entry.posture),
  );
  const grasp: ReturnType<typeof prepareHumanGraspHand> = prepareHumanGraspHand(
    body,
    hand,
  );
  const targets: Map<string, ReturnType<typeof HumanGraspTarget>> = new Map();
  return (shoe: IAutoMovieRigidTransform): IAutoMovieRigidTransform => {
    const left: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineQuaternion.rotateVector(shoe.rotation, { x: 1, y: 0, z: 0 }),
      toward,
    );
    const id: string = left >= 0 ? "heelLeft" : "heelRight";
    let target: ReturnType<typeof HumanGraspTarget> | undefined = targets.get(id);
    if (target === undefined) {
      const hold: IAutoMovieAffordance = wardrobeHands.site(prop, id, "handle");
      target = HumanGraspTarget(prop, hold.id);
      targets.set(id, target);
    }
    const wrist: IAutoMovieMotionHumanHand.IWrist = grasp(target.at(shoe));
    return {
      position: AutoMovieEngineVector3.add(
        wrist.point,
        AutoMovieEngineQuaternion.rotateVector(wrist.rotation, site),
      ),
      rotation: wrist.rotation,
    };
  };
}
