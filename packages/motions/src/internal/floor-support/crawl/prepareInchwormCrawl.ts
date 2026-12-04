import { INCHWORM_HAND } from "./INCHWORM_HAND";
import { INCHWORM_FOOT } from "./INCHWORM_FOOT";
import { INCHWORM_STEP } from "./INCHWORM_STEP";
import type { InchwormLimb } from "./InchwormLimb";
import { INCHWORM_LIMBS } from "./INCHWORM_LIMBS";
import { INCHWORM_DOWN } from "./INCHWORM_DOWN";
import { INCHWORM_RISE } from "./INCHWORM_RISE";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionManner,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionTarget,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionEvent,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { motionManner } from "../../../compose/internal/motionManner";
import type { IFloorEntryStart } from "../IFloorEntryStart";
import { prepareFloorEntryReference } from "../prepareFloorEntryReference";
import { AutoMovieMotionHumanBase } from "../../../authoring/AutoMovieMotionHumanBase";
import { humanFrameForward } from "../../../posture/internal/humanFrameForward";
import type { ICrawlChain } from "./ICrawlChain";
import { prepareCrawlChain } from "./prepareCrawlChain";
import { prepareCrawlLaidPalms } from "./prepareCrawlLaidPalms";
import { prepareInchwormCrawlPose } from "./prepareInchwormCrawlPose";
import { prepareHumanFrame } from "../../../posture/internal/prepareHumanFrame";
import { AutoMovieEngineGravity } from "@automovie/engine";
import { standQuietKey } from "../../../compose/locomotion/standQuietKey";

/*
 * Plan an inchworm.
 * Parameter context: The crawl's context.
 * Returns: The plan.
 * When the cycle count is not a positive integer, or a
 * placement the body cannot bear on (`support`).
 */
export function prepareInchwormCrawl(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrawl.IParams>,
): IAutoMovieMotionHumanPreparedPart & { end: number } {
  const body: IAutoMovieMotionHumanBody = context.body;
  const m = body.measure;
  const cycles: number = AutoMovieMotionHumanRefusal.Bound.whole(
    "count",
    context.params.count ?? 3,
  );
  const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
    context,
    context.params.manner,
  );

  // The reaches are measured from a stance over the entry's feet, so an
  // inchworm entered crouched or on the knees walks from where it is.
  const { standing }: IFloorEntryStart = prepareFloorEntryReference(
    context,
    "inchworm",
    "feet",
    (): IAutoMovieMotionHumanPosture =>
      AutoMovieMotionHumanBase.standEntry(context),
  );
  const frame: IAutoMovieMotionHumanFrame = {
    origin: { ...standing.root, y: 0 },
    yaw: standing.yaw,
  };
  const forward: ReturnType<typeof humanFrameForward> =
    humanFrameForward(standing.yaw);
  const chain: ICrawlChain = prepareCrawlChain(
    body,
    standing,
    frame,
    forward,
  );
  const laid: ReturnType<typeof prepareCrawlLaidPalms> =
    prepareCrawlLaidPalms(body, forward);
  const posed: ReturnType<typeof prepareInchwormCrawlPose> =
    prepareInchwormCrawlPose(body, chain, frame, laid);
  const floor: ReturnType<typeof prepareHumanFrame> =
    prepareHumanFrame(frame);
  const travel: number = Math.max(0, chain.plank - chain.folding);
  const hands: number = Math.max(
    1,
    Math.ceil(travel / (INCHWORM_HAND * (m.upperArm + m.forearm))),
  );
  const feet: number = Math.max(
    1,
    Math.ceil(travel / (INCHWORM_FOOT * (m.thigh + m.shank))),
  );
  // Every span is a share of the body's own time, the square root of its hip
  // height over gravity (equal Froude number, Alexander 1984), times the
  // manner's tempo: the fold, each step and the rise.
  const scale: number =
    Math.sqrt(m.hipHeight / AutoMovieEngineGravity.STANDARD) *
    modifiers.tempo;
  const step: number = INCHWORM_STEP * scale;

  const { stances, steps }: IPlanResult = ((): IPlanResult => {
    // Each limb's place along the heading, in the floor frame: the wrists at
    // the fold's reach before the feet's balls, the balls where they stand.
    const mu0: number = (chain.balls.left.z + chain.balls.right.z) / 2;
    const start: Record<InchwormLimb, number> = {
      leftHand: mu0 + chain.folding,
      rightHand: mu0 + chain.folding,
      leftFoot: chain.balls.left.z,
      rightFoot: chain.balls.right.z,
    };
    // A bearing hand is placed by its wrist across the floor (`support`), so
    // its place is the wrist over its flat palm, under the shoulder.
    const across: Record<InchwormLimb, number> = {
      leftHand: chain.palms.left + chain.wrists.left.x,
      rightHand: chain.palms.right + chain.wrists.right.x,
      leftFoot: chain.balls.left.x,
      rightFoot: chain.balls.right.x,
    };
    function point(x: number, along: number): IAutoMovieMotionTarget {
      return {
        kind: "point",
        frame: "world",
        at: floor.point({
          x,
          y: 0,
          z: along,
        }),
      };
    }
    // Each limb's target at the places the walk has brought the limbs to.
    function targetsAt(
      now: Record<InchwormLimb, number>,
    ): Record<InchwormLimb, IAutoMovieMotionTarget> {
      return {
        leftHand: point(across.leftHand, now.leftHand),
        rightHand: point(across.rightHand, now.rightHand),
        leftFoot: point(across.leftFoot, now.leftFoot),
        rightFoot: point(across.rightFoot, now.rightFoot),
      };
    }
    function contacts(
      targets: Record<InchwormLimb, IAutoMovieMotionTarget>,
      only?: readonly InchwormLimb[],
    ): IAutoMovieMotionHumanSupport.IContact[] {
      return (only ?? INCHWORM_LIMBS).map(
        (limb: InchwormLimb): IAutoMovieMotionHumanSupport.IContact => ({
          part: limb,
          target: targets[limb],
          kind: "bear",
        }),
      );
    }

    // Each walking stance is solved from, and kept nearest, the chain's shape
    // at its placement (`crawlInchwormPose`).
    function prefer(
      now: Record<InchwormLimb, number>,
    ): IAutoMovieMotionHumanLieDown.IPose {
      return posed(
        { left: now.leftFoot, right: now.rightFoot },
        { left: now.leftHand, right: now.rightHand },
      );
    }

    // The walk: each cycle takes the hands out a step at a time, left then
    // right, and the feet in after them; a limb's step is the count of its
    // steps so far.
    const walk: IWalkStep[] = [];
    for (let c: number = 1; c <= cycles; c++) {
      for (let i: number = 0; i < hands; i++)
        for (const side of ["left", "right"] as const)
          walk.push({
            limb: `${side}Hand`,
            n: (c - 1) * hands + i + 1,
            length: travel / hands,
            event:
              i === hands - 1 && side === "right" ? `plank${c}` : undefined,
          });
      for (let i: number = 0; i < feet; i++)
        for (const side of ["left", "right"] as const)
          walk.push({
            limb: `${side}Foot`,
            n: (c - 1) * feet + i + 1,
            length: travel / feet,
            event:
              i === feet - 1 && side === "right" ? `folded${c}` : undefined,
          });
    }

    // The stances: the fold, one per step, and standing on the feet.
    const stances: IAutoMovieMotionHumanSupport.IStance[] = [
      {
        contacts: contacts(targetsAt(start)),
        duration: INCHWORM_DOWN * scale,
        event: "down",
        prefer: prefer(start),
      },
    ];
    const steps: IStep[] = [];
    let now: Record<InchwormLimb, number> = start;
    for (const each of walk) {
      now = { ...now, [each.limb]: now[each.limb] + each.length };
      steps.push({ limb: each.limb, n: each.n, stance: stances.length });
      stances.push({
        contacts: contacts(targetsAt(now)),
        duration: step,
        prefer: prefer(now),
        ...(each.event === undefined ? {} : { event: each.event }),
      });
    }
    stances.push({
      contacts: contacts(targetsAt(now), ["leftFoot", "rightFoot"]),
      duration: INCHWORM_RISE * scale,
      event: "standing",
      prefer: standQuietKey(body),
    });
    return { stances, steps };
  })();

  // The walk's events on the support plan's keys: a limb lifts as the
  // stance before its step is left and touches down as its step bears.
  return AutoMovieMotionHumanBase.support(context, {
    stances,
    ends: { kind: "standing" },
    ...(context.params.balance === undefined ? {} : { balance: context.params.balance }),
    eventsOf: (events, byStance): IAutoMovieMotionEvent[] => {
      function time(index: number | undefined, name: string): number {
        const found: number | undefined =
          index === undefined ? undefined : events[index]?.time;
        if (found === undefined)
          throw new Error(`The inchworm support plan has no event ${name}`);
        return found;
      }
      const folded: number = steps.length;
      return [
        ...events,
        ...steps.flatMap(({ limb, n, stance }: IStep): IAutoMovieMotionEvent[] => {
          const before: number = stance - 1;
          return [
            {
              name: `${limb}Liftoff${n}`,
              time: time(byStance[before]?.stance, stances[before]!.event ?? `stance${before}`),
            },
            {
              name: `${limb}Touchdown${n}`,
              time: time(byStance[stance]?.bear, `bear${stance}`),
            },
          ];
        }),
        { name: "rising", time: time(byStance[folded]?.stance, `folded${cycles}`) },
      ].sort((a, b): number => a.time - b.time);
    },
  });
}

/*
 * The limb's step number and the stance it arrives at.
 */
type IStep = {
  limb: InchwormLimb;
  n: number;
  stance: number;
};

/*
 * One limb's step of the walk: its count, its length along the heading and
 * the event its stance names.
 */
type IWalkStep = {
  limb: InchwormLimb;
  n: number;
  length: number;
  event: string | undefined;
};

/*
 * The record of `IPlanResult`'s site.
 */
type IPlanResult = {
  stances: IAutoMovieMotionHumanSupport.IStance[];
  steps: IStep[];
};
