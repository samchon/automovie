import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPullCover,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanVariation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrace } from "../../authoring/AutoMovieMotionHumanTrace";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Pull a cover up while lying, or push it off. Each hand's way runs over its
 * own side of the lying body, from the front of the hip, where a lying arm's
 * reach ends, to its side of the upper abdomen below the ribs (`WAY`), where
 * two gathering fists still hold apart, each region `OVER` out along its
 * normal, read on the posture the body lies in at the start. Pulling, both
 * hands, closing as they go, come palm down to the hip end by `ready`, gather
 * the soft cover there (`AutoMovieMotionHumanGrip.soft`: the prop binds its
 * particle nearest each hand) and draw it up the way by `strokeEnd`, both arms
 * in one plan so each keeps clear of the other
 * (`AutoMovieMotionHumanReach.both` with trace stages), where they hold it;
 * pushing runs the way down. The approach is
 * timed by the distance it travels (`transport`), the draw by its way at the
 * drawing pace (`AutoMovieMotionHumanTrace.length`), and the hands rest a
 * beat as they close in the cloth and a beat at the end of the way. A
 * performer not lying on the back (the sternum less than half the chest's
 * depth above the upper back) is refused.
 *
 * Events: `start`, `ready`, `gathered`, `strokeEnd` and `end`.
 */
export const pullCover: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPullCover> =
  AutoMovieMotionHumanAuthoring.law({
    name: "pullCover",
    interrupts: {},
    plan: act,
  });

/*
 * How far above the skin the gathering hand's palm rides, metres:
 * provisional, missing the closed fist's half depth over a blanket's
 * thickness.
 */
const OVER: number = 0.05;

/*
 * The rest as the fingers close in the cloth and at the end of the way,
 * seconds: a beat, read at the performer's skill and scattered per performer
 * and occurrence.
 */
const BEAT: IAutoMovieMotionHumanVariation.IRange = {
  key: "pullCover.beat",
  novice: 0.25,
  elite: 0.25,
  unit: "s",
  source: {
    type: "provisional",
    missing:
      "the pause of a lying person gathering a blanket and holding it drawn up, and its spread across trials",
  },
  axis: "timing",
  scatter: [0.15, 0.08],
};

/*
 * The pace a cover is drawn along the body, metres per second, read at the
 * performer's skill and scattered per performer and occurrence.
 */
const DRAW: IAutoMovieMotionHumanVariation.IRange = {
  key: "pullCover.draw",
  novice: 0.6,
  elite: 0.6,
  unit: "m/s",
  source: {
    type: "provisional",
    missing:
      "the hand speed of a person pulling up a blanket while lying, and its spread across skill and trials",
  },
  axis: "timing",
  scatter: [0.12, 0.05],
};

/*
 * Each hand's way up the body, its own side's regions from the front of the
 * hip to the upper abdomen.
 */
const WAY: Readonly<Record<AutoMovieHumanSide, readonly AutoMovieHumanoidRegion[]>> = {
  left: ["pocketFrontLeft", "spleen"],
  right: ["pocketFrontRight", "liver"],
};

/*
 * A pull cover's act: both arms reach the way's start, trace it while the
 * hands gather the cover, and rest there, over the lying base.
 * Parameter context: The cover, the direction and the body lying on its back.
 * Returns: The act.
 * When the body does not lie on its back.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPullCover>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanPullCover = context.params;
  // Lying on the back, the sternum lies a chest's depth above the upper back;
  // standing or on a side the two are about level, and face down the sternum
  // lies below.
  const height = (site: AutoMovieHumanoidRegion): number =>
    AutoMovieMotionHumanFrame.at(context, {
      target: { type: "site", site },
      seconds: 0,
    }).position.y;
  if (height("sternum") - height("upperBack") < context.body.measure.chestDepth / 2)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: context.entry.base.kind,
      feasible: { kind: "alternatives", values: ["lying on the back"] },
      reason: "a cover is drawn over a body lying on its back",
      fix: "lie down on the back first",
    });

  // Each hand's way in the root's frame, read once on the body as it lies.
  const ways: Record<AutoMovieHumanSide, IAutoMovieVector3[]> = {
    left: way(context, "left", p.off === true),
    right: way(context, "right", p.off === true),
  };
  const hand = (side: AutoMovieHumanSide): IAutoMovieVector3 =>
    AutoMovieMotionHumanFrame.relative(context, {
      target: { type: "site", site: side === "left" ? "palmLeft" : "palmRight" },
      in: ROOT,
      seconds: 0,
    }).position;
  const reach: number = Math.max(
    ...(["left", "right"] as const).map((side: AutoMovieHumanSide): number =>
      distance(hand(side), ways[side][0]!),
    ),
  );
  // The draw lasts as the longer way takes at the performer's drawing pace,
  // never less than the hand's rate limits allow
  // (`AutoMovieMotionHumanTrace.length`).
  const pace: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: DRAW });
  const stroke: number = Math.max(
    ...(["left", "right"] as const).map((side: AutoMovieHumanSide): number =>
      AutoMovieMotionHumanTrace.length(context, {
        path: { type: "polyline", points: ways[side] },
        frame: ROOT,
        speed: pace.value,
      }),
    ),
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: { type: "transport", reach }, event: false },
        // The fingers close in the cloth before the draw.
        { name: "ready", length: { type: "range", range: BEAT }, still: true },
        { name: "gathered", length: stroke, fixed: true },
        // The hands hold the drawn cover where the way ends.
        { name: "strokeEnd", length: { type: "range", range: BEAT }, still: true },
      ],
    });
  // Each arm's trajectory: the palm laid on the way's start, then the way traced.
  function arm(side: AutoMovieHumanSide): IAutoMovieMotionHumanReach.IArm<string> {
    return {
      phases,
      side,
      stages: [
          {
            type: "goal",
            // The palm laid down onto the way's first region, out over the
            // cover, free to turn about its own normal (the rest hand's -Y,
            // `AutoMovieMotionHumanHand.facing`).
            goal: {
              effector: { type: "hand", side, surface: "palm" },
              target: over(WAY[side][p.off === true ? WAY[side].length - 1 : 0]!),
              align: "contact",
              freedom: { type: "slab", normal: { x: 0, y: -1, z: 0 } },
            },
            start: "ready",
          },
          {
            type: "trace",
            path: { type: "polyline", points: ways[side] },
            frame: ROOT,
            start: "gathered",
            end: "strokeEnd",
          },
        ],
    };
  }
  // Each hand closes in the cloth on its way down and holds it to the end.
  function gather(side: AutoMovieHumanSide): IAutoMovieMotionHumanAuthoring.IPart {
    return AutoMovieMotionHumanGrip.soft(context, {
      phases,
      side,
      prop: p.prop,
      start: "start",
      time: "ready",
      end: "end",
    });
  }
  return {
    phases,
    base: AutoMovieMotionHumanBase.lie(context, { phases }),
    decisive: "strokeEnd",
    parts: [
      // Both arms in one plan, so each hand keeps clear of the other.
      AutoMovieMotionHumanReach.both(context, {
        left: arm("left"),
        right: arm("right"),
      }),
      gather("left"),
      gather("right"),
      // The drawing pace read for this performer, reported with the plan.
      AutoMovieMotionHumanAuthoring.part({ variations: [pace.use] }),
    ],
  };
}

/*
 * The performer's own root frame, the frame the ways are laid in.
 */
const ROOT: IAutoMovieMotionFrameTarget = { type: "root" };

/*
 * A hand's way in the root's frame: each region of its side `OVER` out along
 * the region's normal, from the hip to the upper abdomen, or reversed to push the
 * cover off.
 */
function way(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPullCover>,
  side: AutoMovieHumanSide,
  off: boolean,
): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = WAY[side].map(
    (site: AutoMovieHumanoidRegion): IAutoMovieVector3 =>
      AutoMovieMotionHumanFrame.relative(context, {
        target: over(site),
        in: ROOT,
        seconds: 0,
      }).position,
  );
  return off ? points.reverse() : points;
}

/*
 * A region of the performer's own body, `OVER` out along its normal: where
 * the gathering palm rides over the cover there.
 */
function over(site: AutoMovieHumanoidRegion): IAutoMovieMotionFrameTarget {
  return {
    type: "offset",
    of: { type: "site", site },
    transform: place({ x: 0, y: OVER, z: 0 }),
  };
}

/*
 * A transform that moves to a point and turns nothing.
 */
function place(position: IAutoMovieVector3): {
  position: IAutoMovieVector3;
  rotation: { x: number; y: number; z: number; w: number };
} {
  return { position, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

/*
 * The straight distance between two points, metres.
 */
function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
