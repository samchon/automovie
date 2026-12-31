import type {
  AutoMovieBodySide,
  IAutoMovieFrameReference,
} from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStart } from "../../primitives/act/IAutoMovieMotionStart";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionFrame } from "../../templates/AutoMovieMotionFrame";
import { OPEN } from "../statement/OPEN";
import { PASSAGE } from "../statement/PASSAGE";
import { UP } from "../statement/UP";
import { ZERO } from "../statement/ZERO";
import { bodyOf } from "../statement/bodyOf";
import { leaning } from "../statement/leaning";
import { sum } from "../statement/sum";
import { FOOT_PARTS } from "../whole-body/FOOT_PARTS";
import { beat } from "../whole-body/beat";
import { limbsOf } from "../whole-body/limbsOf";
import { otherOf } from "../whole-body/otherOf";
import { sized } from "../whole-body/sized";
import { spreadsOf } from "../whole-body/spreadsOf";
import { stanceWays } from "../whole-body/stanceWays";
import { standsOn } from "../whole-body/standsOn";
import type { IBlow } from "./IBlow";

/**
 * A body steps out of standing into a fighting stance and, where a blow is stated, strikes out of
 * it, while the blow itself says what the striking end does. It is the way of a course.
 *
 * Its beats are `still`, `loads`, `passes` and `guard`, where the stance is taken. A blow adds
 * `winds`, `drives`, where it lands, and `settles`. With a kick the foot leaves at `bears`, which
 * comes before `winds`, and behind `drives` come `draws`, `lands` and `stands` instead.
 */
export function fightCourse(
  { body, stood, ground, lead, stance, blow = null }: fightCourse.IWay,
): Omit<AutoMovieMotionPassage.ICourse, keyof IAutoMovieMotionStart> {
  const { leg, legs } = limbsOf(body);
  const { footRaised, footing, massOver } = standsOn({ body, stood });
  const { placed } = stanceWays({ body, stood });
  const spreads = spreadsOf(body);
  const rear: AutoMovieBodySide = otherOf(lead);
  const base: IAutoMovieFrameReference = AutoMovieMotionFrame.held(AutoMovieMotionFrame.on(body), stood);
  const middle: sized.INumber = sized.times(stance.length, 0.5);
  /** The hips over a place, or where the feet have them when none is stated, facing degrees to the left without wrapping. */
  const facingAt = (
    ahead: sized.INumber | null,
    y: sized.INumber | null,
    degrees: sized.INumber,
  ): IAutoMovieMotionPlacing => ({
    frame: AutoMovieMotionFrame.on(body),
    in: AutoMovieMotionFrame.beside(
      base,
      ahead === null ? undefined : legs({ x: 0, z: ahead }),
      leaning({ yaw: degrees }),
    ),
    place: {
      ...(y === null ? {} : { y: leg(y) }),
      ...(ahead === null ? {} : { x: 0, z: 0 }),
    },
    facing: 0,
    spread: spreads.hips,
  });
  /** A beat turns from the heading of the one before to its own without wrapping, so more than half a circle keeps its sense. */
  const turns = (
    from: string,
    before: sized.INumber,
    degrees: sized.INumber,
  ): Pick<AutoMovieMotionPassage.ICourse.IBeat, "turns"> => ({
    turns: {
      from,
      frame: AutoMovieMotionFrame.on(body),
      in: AutoMovieMotionFrame.beside(base, undefined, leaning({ yaw: degrees })),
      axis: UP,
      count: { type: "winding", from: before, to: degrees },
      hold: { turnY: ZERO },
    },
  });
  const pivots = (
    side: AutoMovieBodySide,
    from: string,
    to: string | null,
  ): AutoMovieMotionPassage.ICourse.IContact => ({
    a: ground,
    b: AutoMovieMotionFrame.on(body, `${side}ToePads`),
    hold: {
      ...AutoMovieMotionFrame.kept(from === "begin" ? stood : PASSAGE.at(from)),
      turnX: OPEN,
      turnY: OPEN,
    },
    from,
    to,
    sets: null,
  });
  const taken: AutoMovieMotionPassage.ICourse["beats"] = [
    beat("still", stance.still),
    beat("loads", stance.loads, {
      root: facingAt(null, null, 0),
      named: [massOver({ [`${rear}Sole`]: 1 })],
      sets: "still",
    }),
    beat("passes", stance.passes, {
      named: [footRaised(lead, legs({ y: stance.passLift, z: middle }))],
    }),
    beat("guard", stance.guard, {
      root: facingAt(middle, sized.times(stance.hipsDrop, -1), 0),
    }),
  ];
  const steps = FOOT_PARTS.map((part) =>
    footing(`${lead}${part}`, {}, { from: "begin", to: "loads", sets: null }),
  );
  const heel = footing(
    `${rear}Heel`,
    {},
    { from: "begin", to: "guard", sets: null },
  );
  if (blow === null) return {
    beats: taken, balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: "loads" }, { bodies: [bodyOf.id(body)], from: "guard", to: null }],
    contacts: [...steps, heel, placed(lead, legs({ z: stance.length }), { from: "guard", to: null, sets: null }), pivots(rear, "begin", null)],
  };
  const { kicks, switches = false, winds, drives, faces, push, sinks, lowers, settles, hopTimes, kickTimes } = blow;
  const [guarded, sunk, low]: readonly [sized.INumber, sized.INumber, sized.INumber] = [
    sized.times(stance.hipsDrop, -1),
    sized.times(sinks, -1),
    sized.times(lowers, -1),
  ];
  const feet: readonly [AutoMovieBodySide, AutoMovieBodySide] = switches
    ? [rear, lead]
    : [lead, rear];
  const [front, behind] = feet;
  const support: AutoMovieBodySide | null = kicks === null
    ? null
    : kicks.foot === front
      ? behind
      : front;
  const over: IAutoMovieMotionPlacing | null = support === null
    ? null
    : massOver({ [`${support}ToePads`]: 1 });
  const driven: IAutoMovieMotionPlacing | null = support === null
    ? null
    : push === 0
      ? over!
      : {
          ...over!,
          in: AutoMovieMotionFrame.beside(
            {
              type: "aligned",
              place: AutoMovieMotionFrame.facing(AutoMovieMotionFrame.on(body, `${support}ToePads`)),
              attitude: base,
            },
            legs({ z: push }),
          ),
        };
  const leaves: string = switches ? "hops" : support === null ? "" : "bears";
  /** Where a foot stands from the guard on. */
  const stands = (side: AutoMovieBodySide) => legs({
    z: side === front ? stance.length : 0,
  });
  return {
    balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: "loads" }],
    beats: [
      ...taken,
      ...(switches ? [beat("hops", hopTimes.hops, { root: facingAt(middle, low, 0) }), beat("swapped", hopTimes.swapped, { root: facingAt(middle, low, 0) })] : []),
      ...(kicks === null ? [
        beat("winds", winds, { root: facingAt(middle, sunk, faces[0]), ...turns(switches ? "swapped" : "guard", 0, faces[0]) }),
        beat("drives", drives, { root: facingAt(sum({ value: stance.length, factor: 0.5 }, push), low, faces[1]), ...turns("winds", faces[0], faces[1]) }),
        beat("settles", settles, { root: facingAt(middle, guarded, 0), ...turns("drives", faces[1], 0) }),
      ] : [
        beat("bears", kickTimes.bears, { root: facingAt(null, sunk, kicks.bears), named: [over!], ...turns(switches ? "swapped" : "guard", 0, kicks.bears) }),
        beat("winds", winds, { root: facingAt(null, sunk, faces[0]), named: [over!], ...turns("bears", kicks.bears, faces[0]) }),
        beat("drives", drives, { root: facingAt(null, sunk, faces[1]), named: [driven!], ...turns("winds", faces[0], faces[1]) }),
        beat("draws", kickTimes.draws, { ...(kicks.draws === null ? {} : { root: facingAt(null, null, kicks.draws), ...turns("drives", faces[1], kicks.draws) }), named: [over!, footRaised(kicks.foot, legs({ y: kickTimes.drawLift }))] }),
        beat("lands", kickTimes.lands, { root: facingAt(middle, guarded, 0) }), beat("stands", kickTimes.stands),
      ]),
    ],
    contacts: [
      ...steps, heel, placed(lead, legs({ z: stance.length }), { from: "guard", to: leaves === "" ? null : leaves, sets: null }), pivots(rear, "begin", support === rear && !switches || leaves === "" ? null : leaves),
      ...(switches ? feet.map((side) => placed(side, stands(side), {
        from: "swapped", to: kicks === null ? null : "bears", sets: "hops",
      })) : []),
      // The foot that bears turns on its ball.
      ...(support === null || (support === rear && !switches) ? [] : [pivots(support, "bears", null)]), ...(kicks === null ? [] : [placed(kicks.foot, stands(kicks.foot), { from: "lands", to: null, sets: null })]),
    ],
  };
}
export namespace fightCourse {
  /** Who fights, and how the body goes. */
  export interface IWay extends standsOn.IStanding {
    /** The level ground below the body. */
    readonly ground: IAutoMovieFrameReference;

    /** The foot that is ahead in the stance. */
    readonly lead: AutoMovieBodySide;

    /** Authored stance timing and offsets. */
    readonly stance: IStance<sized.INumber>;

    /**
     * How the body goes with a blow. `null` or absent, it only takes the stance and keeps it.
     * Several beats read `length`, `hipsDrop`, `sinks`, `lowers` and each heading of the hips, so a
     * drawn one carries a name.
     */
    readonly blow?: IStruck<sized.INumber> | null;
  }

  /** Authored stance step timings and leg-share offsets. */
  export interface IStance<Quantity extends sized.INumber = number> {
    readonly still: AutoMovieMotionWhen;
    readonly loads: AutoMovieMotionWhen;
    readonly passes: AutoMovieMotionWhen;
    readonly guard: AutoMovieMotionWhen;
    readonly length: Quantity;
    readonly passLift: Quantity;
    readonly hipsDrop: Quantity;
  }

  /** How the body goes with a blow, its degrees counted to the left. */
  export interface IStruck<Quantity extends sized.INumber = number> extends Pick<IBlow<Quantity>, "drives" | "switches" | "push" | "sinks"> {
    /** Degrees by which the hips are turned at the turning point and at the contact. The compiler counts the whole turns between two of them. */
    readonly faces: readonly [winds: Quantity, drives: Quantity];

    /** The foot that strikes. `null`, both feet stay on the ground. */
    readonly kicks: IKick<Quantity> | null;

    /** When the blow turns. */
    readonly winds: AutoMovieMotionWhen;

    /** Legs by which the hips are down through a change of the feet and where a blow lands that is no kick. */
    readonly lowers: Quantity;

    /** When the body settles after a punch or knee. */
    readonly settles: AutoMovieMotionWhen;

    /** Switch-step timings. */
    readonly hopTimes: { readonly hops: AutoMovieMotionWhen; readonly swapped: AutoMovieMotionWhen };

    /** Kick beat timings and draw lift. */
    readonly kickTimes: { readonly bears: AutoMovieMotionWhen; readonly draws: AutoMovieMotionWhen; readonly lands: AutoMovieMotionWhen; readonly stands: AutoMovieMotionWhen; readonly drawLift: Quantity };
  }

  /** A foot that leaves the ground, and degrees by which the hips face meanwhile. */
  export interface IKick<Quantity extends sized.INumber = number> {
    readonly foot: AutoMovieBodySide;

    /** As the foot has left the ground. */
    readonly bears: Quantity;

    /** As the foot is drawn back. `null` leaves them open. */
    readonly draws: Quantity | null;
  }
}
