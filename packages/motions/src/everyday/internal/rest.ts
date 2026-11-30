import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanRest,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanInterrupt } from "../../compose/internal/AutoMovieMotionHumanInterrupt";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanBound } from "../../law/internal/HumanBound";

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
 * (`Reach.arm`). A hand at `side` is not moved. Over a carrier the rest is an
 * overlay on the carried body.
 *
 * Events: `reach` at the start, `placed` once both hands arrive.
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
          blend: AutoMovieMotionHumanInterrupt.BLENDS.deliberate,
        },
      ],
      look: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
      gesture: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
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
 * The elbow's bend preset by place (`AutoMovieMotionHumanBend`); crossed arms
 * take none, since each arm's elbow follows from the other's goal, which
 * `Reach.both` orders.
 */
const ELBOW: Readonly<Record<Exclude<Moved, "crossed">, IAutoMovieMotionHumanBend.Arm>> = {
  pocket: "tucked",
  hip: "akimbo",
  claspedFront: "front",
  claspedBehind: "behind",
  behindHead: "raised",
  chinRest: "forward",
  elbowSupport: "folded",
};

/*
 * The hand's shape by place: open on a flat place, closed under the chin,
 * relaxed round an arm or in the other palm.
 */
const SHAPE: Readonly<Record<Moved, IAutoMovieMotionHumanHand.Shape>> = {
  pocket: "flat",
  hip: "flat",
  crossed: "relaxed",
  claspedFront: "flat",
  claspedBehind: "relaxed",
  behindHead: "flat",
  chinRest: "fist",
  elbowSupport: "relaxed",
};

/*
 * A quarter turn about a contact frame's outward normal (+Y), taking its +Z to
 * +X: laid on that frame, the fingers point along the frame's +X.
 */
const TOWARD_X: IAutoMovieQuaternion = {
  x: 0,
  y: Math.SQRT1_2,
  z: 0,
  w: Math.SQRT1_2,
};

/*
 * A quarter turn about a contact frame's outward normal (+Y), taking its +Z to
 * -X: laid on that frame, the fingers point along the frame's -X.
 */
const TOWARD_MINUS_X: IAutoMovieQuaternion = {
  x: 0,
  y: -Math.SQRT1_2,
  z: 0,
  w: Math.SQRT1_2,
};

/*
 * No turn.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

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
  const places: Record<AutoMovieHumanSide, IAutoMovieMotionHumanRest.Place> = {
    left: context.params.left ?? "side",
    right: context.params.right ?? "side",
  };
  admit(places);
  const hold: number = context.params.hold ?? 2;
  HumanBound.above("hold", hold, 0, "s");
  const goals: Partial<Record<AutoMovieHumanSide, IAutoMovieMotionHumanEffectorGoal>> = {};
  for (const side of ["left", "right"] as const) {
    const goal: IAutoMovieMotionHumanEffectorGoal | undefined = restGoal(
      context.body,
      side,
      places,
    );
    if (goal !== undefined) goals[side] = goal;
  }
  const moving: readonly AutoMovieHumanSide[] = (["left", "right"] as const).filter(
    (side: AutoMovieHumanSide): boolean => goals[side] !== undefined,
  );
  // The farther hand's travel times the shared reach.
  const reach: number = Math.max(
    0,
    ...moving.map(
      (side: AutoMovieHumanSide): number =>
        AutoMovieMotionHumanReach.measure(context, {
          limb: `${side}Arm`,
          side,
          target: goals[side]!.target,
          seconds: 0,
          effector: goals[side]!.effector,
        }).travel,
    ),
  );
  const phases: IAutoMovieMotionHumanPhases<RestInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "reach", length: { type: "transport", reach } },
        { name: "placed", length: hold, still: true },
      ],
    });
  const arms: Partial<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanReach.IArm<RestInstant>>
  > = {};
  for (const side of moving) {
    const place: Moved = places[side] as Moved;
    const arm: IAutoMovieMotionHumanReach.IArm<RestInstant> = {
      phases,
      side,
      stages: [{ type: "goal", goal: goals[side]!, at: "placed", until: "end" }],
      shape: SHAPE[place],
    };
    if (place !== "crossed") arm.elbow = { type: "preset", preset: ELBOW[place] };
    arms[side] = arm;
  }
  const reaching: IAutoMovieMotionHumanAuthoring.IPart[] =
    arms.left !== undefined && arms.right !== undefined
      ? [
          AutoMovieMotionHumanReach.both(context, {
            left: arms.left,
            right: arms.right,
          }),
        ]
      : moving.map(
          (side: AutoMovieHumanSide): IAutoMovieMotionHumanAuthoring.IPart =>
            AutoMovieMotionHumanReach.arm(context, arms[side]!),
        );
  const shaped: IAutoMovieMotionHumanAuthoring.IPart[] = moving.map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanAuthoring.IPart =>
      AutoMovieMotionHumanHand.shape(context, {
        phases,
        side,
        shape: SHAPE[places[side] as Moved],
        from: "start",
        to: "end",
      }),
  );
  return {
    phases,
    base:
      context.carrier === undefined
        ? AutoMovieMotionHumanBase.stand(context, { phases })
        : AutoMovieMotionHumanBase.entered(context, { phases }),
    decisive: "placed",
    parts: [...reaching, ...shaped],
  };
}

/*
 * One hand's rest goal on the performer's own body: the hand surface laid on
 * the place, its fingers turned along the place's frame where the place names
 * their direction. Frames are the own-body sites, segments and places of
 * `IAutoMovieMotionFrameTarget`, each with +Y the skin's outward normal; a laid
 * hand's fingers run along its goal frame's +Z.
 *
 * - `side`: no goal.
 * - `pocket`: the palm on the same side's front pocket region; the region's +Z
 *   runs down the thigh, so the fingers point down.
 * - `hip`: the palm on the side of the pelvis, raised from the hip region by
 *   half the hip-to-waist height, midway to the waist, fingers forward along
 *   the iliac crest (the region's +X), elbow out (akimbo).
 * - `crossed`: each palm on the front of the other upper arm three quarters of
 *   the way to its elbow, fingers round its outside.
 * - `claspedFront`: the named `clasp` place, the right palm on the back of the
 *   left hand.
 * - `claspedBehind`: parade rest; the back of the left hand on the lower back,
 *   fingers across toward the right, and the back of the right hand in the
 *   left palm.
 * - `behindHead`: the named `behindHead` place, fingers toward the midline.
 * - `chinRest`: the top of the fist under the chin; with both hands, the
 *   named `chinOnFists` place, the fists stacked.
 * - `elbowSupport`: the palm under the point of the other elbow, while that
 *   hand is at `chinRest`.
 * Parameter body: The body, whose measure places the akimbo hand.
 * Parameter side: The hand.
 * Parameter places: Both hands' places.
 * Returns: The goal, or nothing for a hand left at its side.
 */
export function restGoal(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  places: Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionHumanRest.Place>>,
): IAutoMovieMotionHumanEffectorGoal | undefined {
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const suffix: "Left" | "Right" = side === "left" ? "Left" : "Right";
  const palm: IAutoMovieMotionHumanEffectorGoal["effector"] = {
    type: "hand",
    side,
    surface: "palm",
  };
  // The place's +X is the body's left on every frame used here: a turn toward
  // +X points the right hand's fingers inward, the left's outward.
  const inward: IAutoMovieQuaternion = side === "right" ? TOWARD_X : TOWARD_MINUS_X;
  switch (places[side]) {
    case "side":
      return undefined;
    case "pocket":
      return {
        effector: palm,
        target: { type: "site", site: `pocketFront${suffix}` },
      };
    case "hip":
      return {
        effector: palm,
        target: {
          type: "offset",
          of: { type: "site", site: `hip${suffix}` },
          transform: {
            position: {
              x: 0,
              y: (body.measure.waistHeight - body.measure.hipHeight) / 2,
              z: 0,
            },
            rotation: IDENTITY,
          },
          axes: "world",
        },
        align: "contact",
        offset: { position: { x: 0, y: 0, z: 0 }, rotation: TOWARD_X },
      };
    case "crossed":
      return {
        effector: palm,
        target: {
          type: "segment",
          link: `${other}UpperArm`,
          share: 0.75,
          face: "front",
        },
        align: "contact",
        // Round the other arm's outside: the left arm's +X, the right's -X.
        offset: {
          position: { x: 0, y: 0, z: 0 },
          rotation: side === "right" ? TOWARD_X : TOWARD_MINUS_X,
        },
      };
    case "claspedFront":
      return {
        effector: palm,
        target: { type: "place", name: "clasp", side },
        align: "contact",
      };
    case "claspedBehind":
      return side === "left"
        ? {
            effector: { type: "hand", side, surface: "handBack" },
            target: { type: "site", site: "lowerBack" },
            offset: { position: { x: 0, y: 0, z: 0 }, rotation: TOWARD_MINUS_X },
          }
        : {
            effector: { type: "hand", side, surface: "handBack" },
            target: { type: "site", site: "palmLeft" },
          };
    case "behindHead":
      return {
        effector: palm,
        target: { type: "place", name: "behindHead", side },
        align: "contact",
        offset: { position: { x: 0, y: 0, z: 0 }, rotation: inward },
      };
    case "chinRest":
      return {
        effector: { type: "hand", side, surface: "fist" },
        target:
          places[other] === "chinRest"
            ? { type: "place", name: "chinOnFists", side }
            : { type: "site", site: "chin" },
        align: "contact",
      };
    case "elbowSupport":
      return {
        effector: palm,
        target: {
          type: "segment",
          link: `${other}LowerArm`,
          share: 0,
          face: "back",
        },
        align: "contact",
      };
  }
}

/*
 * Refuse places that cannot be held together.
 * Parameter places: Both hands' places.
 * When a paired place names one hand only, or `elbowSupport` lacks the other
 * hand at `chinRest`.
 */
function admit(
  places: Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionHumanRest.Place>>,
): void {
  for (const place of PAIRED)
    if ((places.left === place) !== (places.right === place))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "rest",
        value: place,
        reason: `${place} holds both hands; name it for both`,
        fix: `name ${place} for both hands`,
      });
  for (const side of ["left", "right"] as const)
    if (
      places[side] === "elbowSupport" &&
      places[side === "left" ? "right" : "left"] !== "chinRest"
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
type RestInstant = "start" | "reach" | "placed" | "end";
