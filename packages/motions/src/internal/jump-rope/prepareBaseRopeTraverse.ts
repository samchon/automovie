import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanRopeTraverseRope,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IStationaryHangOpening } from "../container-opening/IStationaryHangOpening";
import { planHumanHang } from "../suspension-exercise/planHumanHang";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { prepareMonkeyTraverseEntry } from "../rope/prepareMonkeyTraverseEntry";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { readHumanFrameProp } from "../reference-frames/readHumanFrameProp";
import { refusal as ropeLineRefusal } from "../rope/rope-line/refusal";
import type { ILine as IRopeLineLine } from "../rope/rope-line/ILine";
import { read as ropeLineRead } from "../rope/rope-line/read";
import type { IOn as IRopeHoldsOn } from "../rope/rope-holds/IOn";
import { on as ropeHoldsOn } from "../rope/rope-holds/on";
import type { IClock as IRopeHoldsClock } from "../rope/rope-holds/IClock";
import { clock as ropeHoldsClock } from "../rope/rope-holds/clock";
import { oneFootAtATime as ropeHoldsOneFootAtATime } from "../rope/rope-holds/oneFootAtATime";
import type { IStep as IRopeHoldsStep } from "../rope/rope-holds/IStep";

/**
 * Traverse a level rope hand over hand, hanging below it, or in a monkey
 * crawl with both feet hooked over it behind the hands.
 *
 * From standing under the rope both hands take it, the feet leave the floor
 * one at a time into the hang, and in a monkey crawl the feet swing up over
 * the rope one at a time. The hand on the side the body travels toward leads;
 * then the rear hand passes the front one by a step (the defaults key
 * `rope.step`, arm lengths) until the front hand reaches the end, the hooked
 * feet following `rope.hooked` hip heights behind the rear hand on separate
 * sections of the rope. A hand hangs over the rope in an overhand grip, its
 * palm on the rope's top, so the wrist keeps one attitude along it. A monkey
 * crawl turns a quarter away from the travel and lies back under the rope,
 * the head toward the travel and the hooked ankles behind (the commando or
 * monkey crawl of military obstacle trajectories). A free hang tucks the hips and
 * knees clear of the floor; a monkey crawl's hooked feet shape the body
 * instead. The body is the hang
 * base's (`AutoMovieMotionHumanBase.hang`): each move's new hold bears before
 * the old one lets go.
 *
 * Each move lasts `rope.beat`, which the performer's manner varies by
 * skill and seed. Events: `grip`, `leftOff`, `hang`, in a monkey crawl
 * `hookLeft` and `hookRight`, then `move<k>` per hand move.
 * Parameter context: The action's displayed entry and prop readers.
 * Parameter p: The traverse.
 * Returns: The crossing's clock and fitted supports for composition.
 * Refuses (reach, `along`) when the distance runs past the rope's end and
 * (reach, `line`) when the rope is beyond the standing reach.
 */
export function prepareBaseRopeTraverse(
  context: IAutoMovieMotionHumanActionContext,
  p: IAutoMovieMotionHumanRopeTraverseRope | IAutoMovieMotionHumanBase.IHookedTraverseContinuation,
): IAutoMovieMotionHumanBase.IPreparedRopeTraverse {
  const monkey: boolean = p.style === "monkey";
  const fromHanging: boolean = "entry" in p && p.entry === "hanging";
  if (monkey) {
    AutoMovieMotionHumanEntry.base(context, [
      fromHanging ? "hanging" : "standing",
    ]);
    if (!fromHanging) {
      AutoMovieMotionHumanEntry.planted(context);
      AutoMovieMotionHumanEntry.free(context, {
        side: "left",
        axis: "leftHand",
      });
      AutoMovieMotionHumanEntry.free(context, {
        side: "right",
        axis: "rightHand",
      });
    }
    if (
      context.carrier !== undefined ||
      context.entry.time !== context.offset ||
      (context.beneath?.length ?? 0) !== 0
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "base",
        value: context.entry.base.kind,
        reason: "the crawl needs an unlayered entry at its opening instant on fixed support",
        fix: "start the crawl directly on its staged ground or bar support",
      });
  }
  const reader: IAutoMovieMotionHumanPropReader | undefined = monkey
    ? readHumanFrameProp(context, p.rope)
    : context.prop(p.rope);
  if (reader === undefined)
    throw ropeLineRefusal("rope", p.rope, "the performance has no such rope");
  const line: IRopeLineLine = ropeLineRead(
    { offset: context.offset, prop: () => reader },
    p.rope,
    p.line,
    monkey ? "fixedRigid" : undefined,
  );
  if (monkey && Math.abs(line.axis.y) >= 1e-6)
    throw ropeLineRefusal("line", p.line, "the crawl needs a level rope");
  const entered: ReturnType<typeof prepareMonkeyTraverseEntry> | undefined = fromHanging
    ? prepareMonkeyTraverseEntry(context, p, line)
    : undefined;
  const measure: IAutoMovieMotionHumanActionContext["body"]["measure"] =
    context.body.measure;
  const stepped: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "rope.step" });
  const beat: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "rope.beat" });
  const hooked: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "rope.hooked" });
  const arm: number = measure.upperArm + measure.forearm;
  const step: number = stepped.value * arm;
  if (!fromHanging && line.low.y - context.entry.posture.root.y > measure.shoulderHeight + arm)
    throw ropeLineRefusal(
      "line",
      p.line,
      "the rope is beyond the standing reach",
    );
  // A hand hanging below a level rope lies over it, its palm pressing on the
  // rope's top (an overhand hang); a hooked foot presses on it from above.
  const holds: IRopeHoldsOn = ropeHoldsOn(context, p.rope, p.line);
  function onRope(s: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      line.low,
      AutoMovieEngineVector3.scale(
        line.axis,
        Math.max(0, Math.min(line.length, s)),
      ),
    );
  }
  function hand(
    side: AutoMovieHumanSide,
    s: number,
  ): IAutoMovieMotionHumanBase.IHold {
    return {
      effector: { type: "hand", side },
      target: holds.at(onRope(s), UP),
    };
  }
  function hook(
    side: AutoMovieHumanSide,
    s: number,
  ): IAutoMovieMotionHumanBase.IHold {
    return {
      effector: { type: "foot", side },
      target: holds.at(onRope(s), UP),
    };
  }
  function ground(side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.IHold {
    return {
      effector: { type: "foot", side },
      target: {
        type: "surface",
        under: AutoMovieMotionHumanFrame.prepareAt(context, {
          target: { type: "link", link: `${side}Toes` },
        })(0).position,
      },
    };
  }

  // The stances: take the rope, leave the floor, hook the feet, then hand
  // over hand until the front hand reaches the end.
  // The hand on the side the body travels toward leads: the one whose
  // shoulder lies further along the travel.
  const sign: number = p.along >= 0 ? 1 : -1;
  const here: number = entered === undefined
    ? AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(context.entry.posture.root, line.low),
        line.axis,
      )
    : front({
        left: entered.hands.left.station,
        right: entered.hands.right.station,
      });
  const end: number = here + p.along;
  if (end < 0 || end > line.length)
    throw ropeLineRefusal("along", p.along, "the traverse runs past the rope's end");
  function shoulder(side: AutoMovieHumanSide): number {
    return AutoMovieEngineVector3.dot(
      AutoMovieMotionHumanFrame.prepareAt(context, {
        target: { type: "link", link: `${side}UpperArm` },
      })(0).position,
      line.axis,
    );
  }
  const leads: AutoMovieHumanSide =
    entered === undefined && sign * (shoulder("left") - shoulder("right")) > 0
      ? "left"
      : "right";
  // Each hand's place along the rope, passed on from one step to the next.
  const start: Record<AutoMovieHumanSide, number> = {
    left: entered?.hands.left.station ?? here + ((leads === "left" ? 1 : -1) * sign * step) / 2,
    right: entered?.hands.right.station ?? here + ((leads === "right" ? 1 : -1) * sign * step) / 2,
  };
  function rear(place: Record<AutoMovieHumanSide, number>): number {
    return sign > 0
      ? Math.min(place.left, place.right)
      : Math.max(place.left, place.right);
  }
  function front(place: Record<AutoMovieHumanSide, number>): number {
    return sign > 0
      ? Math.max(place.left, place.right)
      : Math.min(place.left, place.right);
  }
  if (monkey && entered === undefined && (Math.min(start.left, start.right) < 0 || Math.max(start.left, start.right) > line.length))
    throw ropeLineRefusal("line", p.line, "the opening hand span falls outside the rope");
  if (monkey && sign * (end - front(start)) <= 1e-6)
    throw ropeLineRefusal("along", p.along, "the destination must pass the opening leading hand");
  function hands(
    place: Record<AutoMovieHumanSide, number>,
  ): IAutoMovieMotionHumanBase.IHold[] {
    return [hand("right", place.right), hand("left", place.left)];
  }
  function feet(
    place: Record<AutoMovieHumanSide, number>,
  ): IAutoMovieMotionHumanBase.IHold[] {
    if (!monkey) return [];
    // Each foot needs its own section of rope. A shared contact point forces
    // the toes together and lets the fit fold the hips up over the rope.
    const half: number = Math.min(measure.footLength, line.length) / 2;
    const s: number = rear(place) - sign * hooked.value * measure.hipHeight;
    const center: number = Math.max(half, Math.min(line.length - half, s));
    return [
      hook("left", center - sign * half),
      hook("right", center + sign * half),
    ];
  }
  const stances: IAutoMovieMotionHumanBase.IHangStance<string>[] = [];
  // A monkey crawl lies under the rope along it, the head toward the travel:
  // a quarter turn away from the travel, then the back to the floor.
  const along: Pick<
    IAutoMovieMotionHumanBase.IHangStance<string>,
    "prefer" | "turn"
  > = {
    prefer: MONKEY,
    turn: entered !== undefined ? 0 : leads === "left" ? -90 : 90,
  };
  // The body first turns under the rope on the hands alone, still hanging,
  // then swings each foot up over it.
  let grips: IAutoMovieMotionHumanBase.IHold[] = entered === undefined
    ? hands(start)
    : [entered.hands.right.hold, entered.hands.left.hold];
  let trailing: IAutoMovieMotionHumanBase.IHold[] = entered === undefined
    ? feet(start)
    : [entered.feet.left.hold, entered.feet.right.hold];
  const opening: IStationaryHangOpening | undefined = entered === undefined
    ? undefined
    : { holds: [...grips, ...trailing] };
  if (entered === undefined) {
    const left: IAutoMovieMotionHumanBase.IHold = ground("left");
    const right: IAutoMovieMotionHumanBase.IHold = ground("right");
    stances.push(
      { time: "grip", holds: [left, right, ...grips] },
      { time: "leftOff", holds: [right, ...grips] },
      { time: "hang", holds: grips, prefer: TUCK },
    );
  }
  if (monkey && entered === undefined)
    stances.push(
      { time: "turn", holds: grips, prefer: TUCK, turn: along.turn! },
      { time: "hookLeft", holds: [...grips, trailing[0]!], ...along },
      { time: "hookRight", holds: [...grips, ...trailing], ...along },
    );
  // Hand over hand: the rear hand passes the front one by a step, until the
  // front hand reaches the end. In a monkey crawl the hooked feet follow the
  // new rear hand after it has moved, one foot after the other, so two hands
  // and a foot or both feet and a hand always bear.
  let place: Record<AutoMovieHumanSide, number> = start;
  while (sign * (end - front(place)) > 1e-6) {
    const passing: AutoMovieHumanSide =
      sign * (place.right - place.left) < 0 ? "right" : "left";
    const to: number = front(place) + sign * step;
    place = {
      ...place,
      [passing]: sign > 0 ? Math.min(end, to) : Math.max(end, to),
    };
    grips = grips.map((hold) => hold.effector.type === "hand" && hold.effector.side === passing
      ? hand(passing, place[passing]) : hold);
    stances.push({
      time: `move${stances.length}`,
      holds: [...grips, ...trailing],
      ...(monkey ? along : { prefer: TUCK }),
    });
    if (monkey) {
      trailing = feet(place);
      stances.push({
        time: `hook${stances.length}`,
        holds: [...grips, ...trailing],
        ...along,
      });
    }
  }

  // Each stance is reached one beat after the one before; the last at the end.
  const clock: IRopeHoldsClock = ropeHoldsClock(
    context,
    ropeHoldsOneFootAtATime(
      stances.map(
        (
          stance: IAutoMovieMotionHumanBase.IHangStance<string>,
        ): IRopeHoldsStep => ({
          stance,
          duration: beat.value,
        }),
      ),
    ),
    p.manner,
  );
  if (monkey) {
    const rest: boolean = reader.restsThrough?.(
      context.offset + clock.phases.end,
    ) ?? (
      reader.prop.motion === undefined &&
      reader.prop.point === undefined &&
      reader.prop.poseAt === undefined &&
      reader.prop.tracks === undefined &&
      reader.prop.articulateSite === undefined &&
      (reader.prop.articulate === undefined || reader.prop.hasArticulations === false)
    );
    if (!rest)
      throw ropeLineRefusal("line", p.line, "the crawl needs a stationary rope");
  }
  const base: IAutoMovieMotionHumanPreparedPart = prepareHumanPlan(
    planHumanHang(context, clock, undefined, monkey ? (opening ?? true) : false),
  );
  return {
    phases: clock.phases,
    base: {
      ...base,
      defaults: [...base.defaults, stepped.use, beat.use, hooked.use],
      ...(monkey ? { ends: { kind: "hanging" } } : {}),
    },
  };
}

/**
 * Straight up.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * The hanging tuck of a traverse: the hips and knees drawn up clear of what
 * the body stood on, the arms up on the line with the elbows bent, degrees.
 * Provisional: missing a measured hanging traverse posture.
 */
const TUCK: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: 0,
  roll: 0,
  joints: {
    ...HumanHandShape("left", "fist"),
    ...HumanHandShape("right", "fist"),
    leftUpperLeg: [70, 5, 0],
    rightUpperLeg: [70, 5, 0],
    leftLowerLeg: [100, 0, 0],
    rightLowerLeg: [100, 0, 0],
    leftUpperArm: [160, 20, 0],
    rightUpperArm: [160, 20, 0],
    leftLowerArm: [30, 0, 0],
    rightLowerArm: [30, 0, 0],
  },
};

/**
 * A monkey crawl's posture under the rope: lying back along it, the hips and
 * knees bent so the hooked ankles reach it behind, the arms up to the hands,
 * degrees. Provisional angles: missing a measured monkey-crawl posture.
 */
const MONKEY: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: -90,
  roll: 0,
  joints: {
    ...HumanHandShape("left", "fist"),
    ...HumanHandShape("right", "fist"),
    leftUpperLeg: [80, 0, 0],
    rightUpperLeg: [80, 0, 0],
    leftLowerLeg: [60, 0, 0],
    rightLowerLeg: [60, 0, 0],
    leftUpperArm: [170, 10, 0],
    rightUpperArm: [170, 10, 0],
    leftLowerArm: [20, 0, 0],
    rightLowerArm: [20, 0, 0],
  },
};
