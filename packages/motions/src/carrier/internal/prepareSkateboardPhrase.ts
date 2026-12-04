import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSurface,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareStandingLegs } from "../../internal/foot-support/prepareStandingLegs";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import { HumanSupportCarry } from "./HumanSupportCarry";
import { HumanSurfaceBoardContact } from "./HumanSurfaceBoardContact";
import { HumanSurfaceBoardData } from "./HumanSurfaceBoardData";
import { PrepareSkateboardPhraseData } from "./PrepareSkateboardPhraseData";

/*
 * Transfer the entered stance between street and deck, then follow the authored
 * tail strike, flight and grounded landing. Frederick et al. measured the
 * separate launch and landing ground reactions. Nakashima et al. studied the
 * timing of separation between board and feet.
 * https://pubmed.ncbi.nlm.nih.gov/16760565/
 * https://www.jstage.jst.go.jp/article/mej/8/5/8_21-00230/_article
 * Parameter context: An acquired stance and a skateboard on the film clock.
 * Returns: A carried pose with separate deck and world support windows.
 * When the entry, deck or authored floor contacts are
 * infeasible.
 */
export function prepareSkateboardPhrase(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurface.ISkateboardPhraseParams>,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params }: typeof context = context;
  const end: number = AutoMovieMotionHumanRefusal.Bound.above(
    "duration",
    params.duration,
    0,
    "s",
  );
  const lead: AutoMovieHumanSide = params.lead;
  const other: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const leadFoot: IAutoMovieMotionHumanContactWindow["part"] =
    lead === "left" ? "leftFoot" : "rightFoot";
  const pushFoot: IAutoMovieMotionHumanContactWindow["part"] =
    other === "left" ? "leftFoot" : "rightFoot";
  const ground: number = params.ground ?? 0;
  const board: HumanSurfaceBoardContact.IDeck = HumanSurfaceBoardContact.deck(
    context,
    params.on,
  );
  if (lead !== "left" && lead !== "right")
    HumanSurfaceBoardContact.refuseBoard(
      params.on,
      "a floor elevation and a leading foot are required",
    );
  const phases: typeof HumanSurfaceBoardData.SKATEBOARD =
    HumanSurfaceBoardData.SKATEBOARD;
  const frame = (ratio: number): IAutoMovieRigidTransform =>
    board.at(end * ratio);
  const initial: IAutoMovieRigidTransform = frame(0);
  const start: IAutoMovieMotionHumanPosture = entry.posture;
  function entryFoot(
    side: AutoMovieHumanSide,
    named: IAutoMovieMotionHumanContactWindow["part"],
    foot: IAutoMovieMotionHumanEntryState.IFoot,
  ): IAutoMovieVector3 {
    if (
      !entry.supports.some(
        ({ part, support }: (typeof entry.supports)[number]): boolean =>
          part === named &&
          support.kind === "prop" &&
          support.subject === params.on,
      )
    )
      return HumanSurfaceBoardContact.refuseBoard(
        params.on,
        "each foot must start on the skateboard",
      );
    const sole: IAutoMovieVector3 = prepareHumanFootOffset(
      body,
      side,
      "sole",
    )();
    const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      foot.ankle,
      AutoMovieEngineQuaternion.rotateVector(foot.rotation, sole),
    );
    const local: IAutoMovieVector3 = HumanSurfaceBoardContact.local(
      initial,
      contact,
    );
    // A preceding prop support can bear at the ball or heel. Start from
    // the displayed sole, then settle the whole sole onto the deck.
    const footDepth: number = Math.abs(sole.y);
    if (Math.abs(local.y - board.centre.y) > footDepth)
      HumanSurfaceBoardContact.refuseBoard(
        side,
        "the entered foot is too far from the deck to settle",
      );
    return local;
  }
  const enteredFront: IAutoMovieVector3 = entryFoot(
    lead,
    leadFoot,
    lead === "left" ? entry.feet.left : entry.feet.right,
  );
  const enteredRear: IAutoMovieVector3 = entryFoot(
    other,
    pushFoot,
    other === "left" ? entry.feet.left : entry.feet.right,
  );
  const front: IAutoMovieVector3 = { ...enteredFront, y: board.centre.y };
  const behind: IAutoMovieVector3 = { ...enteredRear, y: board.centre.y };
  board.plant(front, leadFoot);
  board.plant(behind, pushFoot);
  const rear: IAutoMovieVector3 = board.site("rearStance", "surface");
  const tail: IAutoMovieVector3 = board.site("tailStance", "surface");
  const strike: IAutoMovieVector3 = board.site("tailStrike", "ledge");
  const wheels: readonly IAutoMovieVector3[] =
    PrepareSkateboardPhraseData.WHEELS.map((wheel: string): IAutoMovieVector3 =>
      board.site(wheel, "ledge"),
    );
  board.plant(rear, "rearStance");
  board.plant(tail, "tailStance");

  function prepareCheckGround(
    sites: readonly IAutoMovieVector3[],
    name: string,
  ): (ratio: number) => void {
    return (ratio: number): void => {
      const placement: IAutoMovieRigidTransform = frame(ratio);
      if (
        sites.some(
          (site: IAutoMovieVector3): boolean =>
            Math.abs(
              HumanSurfaceBoardContact.world(placement, site).y - ground,
            ) > HumanSurfaceBoardContact.GAP,
        )
      )
        HumanSurfaceBoardContact.refuseBoard(
          name,
          "the authored board misses the named street plane",
        );
    };
  }
  const checkWheels: (ratio: number) => void = prepareCheckGround(
    wheels,
    "wheels",
  );
  for (const ratio of [0, phases.push, phases.recover, phases.stance])
    checkWheels(ratio);
  prepareCheckGround([strike], "tailStrike")(phases.tail);
  prepareCheckGround(wheels, "landing wheels")(phases.land);
  const top: IAutoMovieRigidTransform = frame(phases.apex);
  if (
    [...wheels, strike].some(
      (site: IAutoMovieVector3): boolean =>
        HumanSurfaceBoardContact.world(top, site).y <=
        ground + HumanSurfaceBoardContact.GAP,
    )
  )
    HumanSurfaceBoardContact.refuseBoard(
      params.on,
      "the board has no unsupported aerial phase",
    );

  // A push plants beside the deck while the other foot travels with it.
  const outside: number = other === "left" ? 1 : -1;
  const footLength: number = AutoMovieEngineVector3.distance(
    prepareHumanFootOffset(body, other, "heel")(),
    prepareHumanFootOffset(body, other, "toe")(),
  );
  const pushDeck: IAutoMovieVector3 = {
    x:
      board.centre.x +
      outside *
        (board.width / 2 +
          PrepareSkateboardPhraseData.PUSH_MARGIN * footLength),
    y: rear.y,
    z: rear.z,
  };
  const pushFrame: IAutoMovieRigidTransform = frame(phases.push);
  const pushPoint: IAutoMovieVector3 = {
    ...HumanSurfaceBoardContact.world(pushFrame, pushDeck),
    y: ground,
  };
  const initialInverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    initial.rotation,
  );
  function prepareBoardRotation(
    side: AutoMovieHumanSide,
  ): (placement: IAutoMovieRigidTransform) => IAutoMovieQuaternion {
    const entered: IAutoMovieQuaternion = entry.feet[side].rotation;
    return (placement: IAutoMovieRigidTransform): IAutoMovieQuaternion =>
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(placement.rotation, initialInverse),
        entered,
      );
  }
  const boardLeft: (placement: IAutoMovieRigidTransform) => IAutoMovieQuaternion =
    prepareBoardRotation("left");
  const boardRight: (placement: IAutoMovieRigidTransform) => IAutoMovieQuaternion =
    prepareBoardRotation("right");
  const pushRotation: IAutoMovieQuaternion = HumanFootRotation(
    HumanSurfaceBoardContact.heading(
      (other === "left" ? boardLeft : boardRight)(pushFrame),
    ),
    0,
  );
  const support: IAutoMovieMotionHumanContactWindow.ISupport = {
    kind: "prop",
    subject: params.on,
  };
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    HumanSurfaceBoardContact.plant(
      leadFoot,
      phases.settle,
      phases.lift,
      support,
    ),
    HumanSurfaceBoardContact.plant(
      pushFoot,
      phases.settle,
      phases.step,
      support,
    ),
    HumanSurfaceBoardContact.plant(pushFoot, phases.push, phases.recover, {
      kind: "ground",
      height: ground,
    }),
    HumanSurfaceBoardContact.plant(
      pushFoot,
      phases.stance,
      phases.load,
      support,
    ),
    HumanSurfaceBoardContact.plant(pushFoot, phases.pop, phases.lift, support),
    HumanSurfaceBoardContact.plant(leadFoot, phases.land, 1, support),
    HumanSurfaceBoardContact.plant(pushFoot, phases.land, 1, support),
  ];
  const lowerForPush: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
    prepareLowerHumanPosture(body)();

  // The eases of the phrase's phase ratios.
  const lifting: (ratio: number) => number = HumanSurfaceBoardContact.prepareEase(
    phases.lift,
    phases.apex,
  );
  const falling: (ratio: number) => number = HumanSurfaceBoardContact.prepareEase(
    phases.apex,
    phases.land,
  );
  const settling: (ratio: number) => number = HumanSurfaceBoardContact.prepareEase(
    0,
    phases.settle,
  );
  const tailing: (ratio: number) => number = HumanSurfaceBoardContact.prepareEase(
    phases.load,
    phases.pop,
  );
  const stepping: (ratio: number) => number = HumanSurfaceBoardContact.prepareEase(
    phases.step,
    phases.push,
  );
  const recovering: (ratio: number) => number =
    HumanSurfaceBoardContact.prepareEase(phases.recover, phases.stance);
  const shifting: (ratio: number) => number = HumanSurfaceBoardContact.prepareEase(
    phases.lift,
    phases.land,
  );
  const popping: (ratio: number) => number = HumanSurfaceBoardContact.prepareEase(
    phases.stance,
    phases.pop,
  );
  const landing: (ratio: number) => number = HumanSurfaceBoardContact.prepareEase(
    phases.land,
    phases.absorb,
  );
  const absorbing: (ratio: number) => number =
    HumanSurfaceBoardContact.prepareEase(phases.absorb, 1);
  const toeClearance: number =
    PrepareSkateboardPhraseData.TOE_CLEARANCE * footLength;
  const carry: ReturnType<typeof HumanSupportCarry.prepareOf> =
    HumanSupportCarry.prepareOf(frame(0), frame);
  const ankleLeft: ReturnType<typeof HumanSurfaceBoardContact.prepareAnkle> =
    HumanSurfaceBoardContact.prepareAnkle(body, "left");
  const ankleRight: ReturnType<typeof HumanSurfaceBoardContact.prepareAnkle> =
    HumanSurfaceBoardContact.prepareAnkle(body, "right");
  const tailed: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
    AutoMovieEngineVector3.prepareLerp(rear, tail);
  const rested: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
    AutoMovieEngineVector3.prepareLerp(enteredRear, behind);
  const legsOf: ReturnType<typeof prepareStandingLegs> =
    prepareStandingLegs(body);

  function posture(t: number): IAutoMovieMotionHumanPosture {
    const ratio: number = Math.max(0, Math.min(1, t / end));
    const placed: IAutoMovieRigidTransform = frame(ratio);
    function at(point: IAutoMovieVector3): IAutoMovieVector3 {
      return HumanSurfaceBoardContact.world(placed, point);
    }
    const moving: IAutoMovieMotionHumanPosture = HumanSupportCarry.posture(
      carry(ratio, placed),
      start,
    );

    const takeoff: number = lifting(ratio) - falling(ratio);
    const settled: number = settling(ratio);
    const tailFoot: IAutoMovieVector3 = tailed(tailing(ratio));
    const leadsLeft: boolean = lead === "left";
    const leadPoint: IAutoMovieVector3 = at({
      ...front,
      y:
        enteredFront.y +
        settled * (front.y - enteredFront.y) +
        toeClearance * takeoff,
    });

    const departure: number = stepping(ratio);
    const recovery: number = recovering(ratio);
    const inStreet: number = departure - recovery;
    const shiftBack: number = shifting(ratio);
    const swung: IAutoMovieVector3 =
      ratio < phases.push
        ? AutoMovieEngineVector3.prepareLerp(
            at(rested(settled)),
            pushPoint,
          )(departure)
        : AutoMovieEngineVector3.prepareLerp(
            at(AutoMovieEngineVector3.prepareLerp(tailFoot, rear)(shiftBack)),
            pushPoint,
          )(inStreet);
    const pushed: IAutoMovieVector3 = {
      ...swung,
      y:
        swung.y +
        toeClearance *
          (Math.sin(Math.PI * departure) +
            Math.sin(Math.PI * recovery) +
            PrepareSkateboardPhraseData.TAKEOFF_TOE_LIFT * takeoff),
    };
    const leadRotation: IAutoMovieQuaternion = (
      leadsLeft ? boardLeft : boardRight
    )(placed);
    const pushedRotation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareSlerp(
        (leadsLeft ? boardRight : boardLeft)(placed),
        pushRotation,
      )(inStreet);

    // Compression prepares the pop and absorbs the landing. Let the
    // authored board carry the travel and keep the weight shift in the knees.
    const compression: number = popping(ratio) - lifting(ratio);
    const absorption: number = landing(ratio) - absorbing(ratio);
    const balance: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      moving.root,
      AutoMovieEngineVector3.prepareLerp(leadPoint, pushPoint)(0.5),
    )(inStreet);
    const root: IAutoMovieVector3 = {
      ...balance,
      y:
        moving.root.y -
        body.measure.thigh *
          (PrepareSkateboardPhraseData.LOAD_DROP * compression +
            PrepareSkateboardPhraseData.ABSORB_DROP * absorption +
            PrepareSkateboardPhraseData.PUSH_DROP * inStreet) +
        toeClearance * takeoff,
    };
    const leadGoal: Omit<IAutoMovieHumanLimbGoal, "bend"> = (
      leadsLeft ? ankleLeft : ankleRight
    )(leadPoint, leadRotation, false);
    const pushGoal: Omit<IAutoMovieHumanLimbGoal, "bend"> = (
      leadsLeft ? ankleRight : ankleLeft
    )(pushed, pushedRotation, false);
    const leftGoal: Omit<IAutoMovieHumanLimbGoal, "bend"> = leadsLeft
      ? leadGoal
      : pushGoal;
    const rightGoal: Omit<IAutoMovieHumanLimbGoal, "bend"> = leadsLeft
      ? pushGoal
      : leadGoal;
    // Fit the stance before solving its knees. At the ground plant the
    // full drop follows the body's measured two-leg reach. Ease it through
    // the unplanted approach and return so the pelvis can follow both feet.
    if (inStreet > 0) {
      const lowered: IAutoMovieMotionHumanPosture = lowerForPush({
        ...moving,
        root,
        limbs: {
          leftLeg: { ...leftGoal, bend: root, planted: true },
          rightLeg: { ...rightGoal, bend: root, planted: true },
        },
      });
      root.y += inStreet * (lowered.root.y - root.y);
    }
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = legsOf(moving.yaw)(
      root,
      {
        left: leftGoal.point,
        right: rightGoal.point,
      },
    );
    // Interior windows are half-open. The board still bears both feet at
    // the terminal pose, where the final landing windows end together.
    const planted = (part: "leftFoot" | "rightFoot"): boolean =>
      contacts.some(
        (window: IAutoMovieMotionHumanContactWindow): boolean =>
          window.part === part && window.start <= ratio &&
          (ratio < window.end || (ratio === 1 && window.end === 1)),
      );
    limbs.leftLeg = {
      ...limbs.leftLeg!,
      ...leftGoal,
      planted: planted("leftFoot"),
    };
    limbs.rightLeg = {
      ...limbs.rightLeg!,
      ...rightGoal,
      planted: planted("rightFoot"),
    };
    return { ...moving, root, limbs: { ...moving.limbs, ...limbs } };
  }
  return {
    end: end,
    events: Object.entries(phases).map(
      ([name, share]: [string, number]): IAutoMovieMotionEvent => ({
        name,
        time: share * end,
      }),
    ),
    contacts,
    physicalWindow: null,
    posture,
  };
}
