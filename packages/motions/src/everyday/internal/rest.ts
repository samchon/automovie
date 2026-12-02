import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanRest,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { restGoal } from "./restGoal";

/*
 * Standing with the hands at rest places: in the front pockets, on the hips,
 * arms crossed, clasped in front or behind, behind the head, the chin on a
 * fist, or a palm under the other elbow; each hand moved there and held.
 *
 * Every place is an effector goal on the performer's own body (`restGoal`), so
 * the place rides the body: breathing and sway carry the hands with it, and
 * the reaching command keeps each laid hand on the skin rather than in it. The
 * hands travel together over one phase timed by the farther hand's free-space
 * travel, since two hands sent at once to targets of unequal distance arrive
 * together (Kelso, Southard and Goodman 1979, Science 203:1029), then hold for
 * `hold` seconds. Two moving hands are fitted together (`Reach.both`), which
 * orders goals that lie on the other arm or hand; one moving hand reaches alone
 * (`Reach.arm`). Crossed arms, each palm on the other arm, are set together
 * before either moves (`restCrossedArms`), so neither place waits on the
 * other arm; once both palms lie on the arms, each hand's digits close round
 * the arm under it over the defaults key `grip.closure` before the hold
 * (`AutoMovieMotionHumanHand.close`). A hand at `side` is not moved. Over a
 * carrier the rest is an overlay on the carried body.
 *
 * Events: `reach` at the start, `placed` once both hands arrive; crossed arms
 * add `wrapped` and `gripClosed` once the digits have closed round the arms.
 */
export const rest: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanRest.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "rest",
    // Holding a rest place has no stroke, so it can be cut anywhere.
    interrupts: {
      stand: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
      walk: [
        {
          window: { start: 0, end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: AutoMovieMotionHumanCut.blend("deliberate"),
        },
      ],
      look: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
      gesture: [
        { window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 },
      ],
      rest: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
    },
    // Over a carrier, a rest claims the arms it places, with their hands.
    overlay: true,
    plan: act,
  });

/*
 * Places that hold both hands together, so both hands must name them.
 */
const PAIRED: readonly IAutoMovieMotionHumanRest.Place[] = [
  "crossed",
  "claspedFront",
  "claspedBehind",
  "behindHead",
];

/*
 * A place a hand moves to.
 */
type Moved = Exclude<IAutoMovieMotionHumanRest.Place, "side">;

/*
 * One hand that moves: its side, its place and its goal.
 */
interface IMove {
  side: AutoMovieHumanSide;
  place: Moved;
  goal: IAutoMovieMotionHumanEffectorGoal;
}

/*
 * The elbow's bend preset by place (`AutoMovieMotionHumanBend`); crossed arms
 * bend toward the elbows `restCrossedArms` sets with their palms instead.
 */
function elbowOf(
  place: Exclude<Moved, "crossed">,
): IAutoMovieMotionHumanBend.Arm {
  switch (place) {
    case "pocket":
      return "tucked";
    case "hip":
      return "akimbo";
    case "claspedFront":
      return "front";
    case "claspedBehind":
      return "behind";
    case "behindHead":
      return "raised";
    case "chinRest":
      return "forward";
    case "elbowSupport":
      return "folded";
  }
}

/*
 * The hand's shape by place, carried with the arm (`Reach.arm`'s `shape`):
 * open on a flat place and when stacking the hands behind the back, closed
 * under the chin and relaxed under an elbow. A crossed hand takes no shape of
 * its own: it keeps the shape it enters with and its digits close round the
 * other arm (`act`).
 */
function shapeOf(
  place: Exclude<Moved, "crossed">,
): IAutoMovieMotionHumanHand.Shape {
  switch (place) {
    case "pocket":
    case "hip":
    case "claspedFront":
    case "claspedBehind":
    case "behindHead":
      return "flat";
    case "chinRest":
      return "fist";
    case "elbowSupport":
      return "relaxed";
  }
}

/*
 * A rest's act: the hands' reach to their places and the hold, over a stand or
 * over the carried body.
 * Parameter context: The authored places and hold.
 * Returns: The act.
 * When a paired place names one hand only, `elbowSupport` lacks the other
 * hand at `chinRest`, or the hold is not positive.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRest.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const left: IAutoMovieMotionHumanRest.Place =
    context.params.left ?? "side";
  const right: IAutoMovieMotionHumanRest.Place =
    context.params.right ?? "side";
  admit(left, right);
  const hold: number = context.params.hold ?? 2;
  AutoMovieMotionHumanRefusal.Bound.above("hold", hold, 0, "s");
  // Crossed arms are set together, before either moves, and once for both.
  const crossed:
    | Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionHumanBend.ICrossedArm>>
    | undefined =
    left === "crossed" ? AutoMovieMotionHumanBend.crossed(context) : undefined;
  const leftGoal: IAutoMovieMotionHumanEffectorGoal | undefined = restGoal(
    context,
    "left",
    left,
    right,
    crossed,
  );
  const rightGoal: IAutoMovieMotionHumanEffectorGoal | undefined = restGoal(
    context,
    "right",
    right,
    left,
    crossed,
  );
  const moving: readonly IMove[] = [
    ...(leftGoal === undefined
      ? []
      : [{ side: "left" as const, place: left as Moved, goal: leftGoal }]),
    ...(rightGoal === undefined
      ? []
      : [{ side: "right" as const, place: right as Moved, goal: rightGoal }]),
  ];
  // The farther hand's travel times the shared reach.
  const reach: number = Math.max(
    0,
    ...moving.map(
      ({ side, goal }: IMove): number =>
        AutoMovieMotionHumanReach.measure(context, {
          limb: `${side}Arm`,
          side,
          target: goal.target,
          seconds: 0,
          effector: goal.effector,
        }).travel,
    ),
  );
  // Crossed hands land on the arms at `placed` and wrap them as the hold
  // begins: their digits close only once the palm lies on the arm, as a grasp
  // closes after the hand's approach (Miller and Allen 2004), never on the way
  // past the thigh. The closure takes the defaults key `grip.closure`, or half
  // a shorter hold, so the hands still hold `hold` seconds from `placed`.
  const wrap: number =
    crossed === undefined
      ? 0
      : Math.min(
          AutoMovieMotionHumanDefaults.number(context, { key: "grip.closure" })
            .value,
          hold / 2,
        );
  const phases: IAutoMovieMotionHumanPhases<RestInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "reach", length: { type: "transport", reach } },
        ...(crossed === undefined
          ? [{ name: "placed" as const, length: hold, still: true }]
          : [
              { name: "placed" as const, length: wrap, still: true },
              { name: "wrapped" as const, length: hold - wrap, still: true },
            ]),
      ],
    });
  function armOf({
    side,
    place,
    goal,
  }: IMove): IAutoMovieMotionHumanReach.IArm<RestInstant> {
    const arm: IAutoMovieMotionHumanReach.IArm<RestInstant> = {
      phases,
      side,
      stages: [{ type: "goal", goal, start: "placed", end: "end" }],
    };
    if (place !== "crossed") {
      arm.shape = shapeOf(place);
      arm.elbow = { type: "preset", preset: elbowOf(place) };
    }
    // Crossed arms lay the right forearm over the left: that touch, from
    // either forearm, is the pose. Each elbow bends toward the elbow the
    // crossed arms were set with, which lies on its solution circle.
    else {
      arm.elbow = { type: "pole", target: crossed![side].elbow };
      arm.rests = [
        {
          part: "lowerArm",
          on: side === "right" ? "leftLowerArm" : "rightLowerArm",
        },
      ];
    }
    return arm;
  }
  const arms: readonly IAutoMovieMotionHumanReach.IArm<RestInstant>[] =
    moving.map(armOf);
  const reaching: IAutoMovieMotionHumanAuthoring.IPart[] =
    arms.length === 2
      ? [
          AutoMovieMotionHumanReach.both(context, {
            left: arms[0]!,
            right: arms[1]!,
          }),
        ]
      : arms.map(
          (
            arm: IAutoMovieMotionHumanReach.IArm<RestInstant>,
          ): IAutoMovieMotionHumanAuthoring.IPart =>
            AutoMovieMotionHumanReach.arm(context, arm),
        );
  // A crossed hand lies round the other upper arm: it opens on the way
  // (`open`, a reaching hand's aperture, Jeannerod 1984) and its digits then
  // close on the body until each touches (`AutoMovieMotionHumanHand.close`,
  // the auto-grasp stopping rule of Miller and Allen 2004), as a hand resting
  // on a round limb wraps it. A hand that arrived unopened kept its thumb
  // 12 mm inside the arm. Both close over the same window, so the act
  // publishes one `gripClosed`, as `AutoMovieMotionHumanGrip.together` does
  // for two hands on one handle.
  const wrapping: IAutoMovieMotionHumanAuthoring.IPart[] =
    crossed === undefined
      ? []
      : moving.map(
          (
            { side }: IMove,
            index: number,
          ): IAutoMovieMotionHumanAuthoring.IPart => {
            const part: IAutoMovieMotionHumanAuthoring.IPart =
              AutoMovieMotionHumanHand.close(context, {
                phases,
                side,
                target: {
                  type: "site",
                  site: side === "left" ? "upperArmRight" : "upperArmLeft",
                },
                open: { start: "start" },
                start: "wrapped",
              });
            return index === 0 ? part : { ...part, events: [] };
          },
        );
  return {
    phases,
    base:
      context.carrier === undefined
        ? AutoMovieMotionHumanBase.stand(context, { phases })
        : AutoMovieMotionHumanBase.entered(context, { phases }),
    decisive: "placed",
    parts: [...reaching, ...wrapping],
  };
}

/*
 * Refuse places that cannot be held together.
 * Parameter places: Both hands' places.
 * When a paired place names one hand only, or `elbowSupport` lacks the other
 * hand at `chinRest`.
 */
function admit(
  left: IAutoMovieMotionHumanRest.Place,
  right: IAutoMovieMotionHumanRest.Place,
): void {
  for (const place of PAIRED)
    if ((left === place) !== (right === place))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "rest",
        value: place,
        reason: `${place} holds both hands; name it for both`,
        fix: `name ${place} for both hands`,
      });
  if (
    (left === "elbowSupport" && right !== "chinRest") ||
    (right === "elbowSupport" && left !== "chinRest")
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "rest",
      value: "elbowSupport",
      reason:
        "elbowSupport holds the other arm's elbow; the other hand must be at chinRest",
      fix: "put the other hand at chinRest",
    });
}

/*
 * The rest's instants.
 */
type RestInstant = "start" | "reach" | "placed" | "wrapped" | "end";
