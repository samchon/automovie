import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEnteredRoute,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import type { IMatKey } from "./IMatKey";
import type { IMatPose } from "./IMatPose";
import { MAT_OUTCOMES } from "./MAT_OUTCOMES";
import { MAT_POSES } from "./MAT_POSES";
import { MAT_SALUTATION_POSES } from "./MAT_SALUTATION_POSES";
import type { MatFamily } from "./MatFamily";

/**
 * The seconds of one move between two keyed stances of a mat exercise: a
 * push-up's lowering or its press, about two seconds a repetition at a
 * moderate cadence (provisional, after ACSM's Guidelines for Exercise Testing
 * and Prescription, 11th ed.).
 */
const MOVE: number = 1;

type Part = IAutoMovieMotionHumanSupport.Part;
type Contact = IAutoMovieMotionHumanSupport.IContact;
type Stance = IAutoMovieMotionHumanSupport.IStance;

/** A part bearing where it bore, or set down anew when it steps. */
function bear(part: Part, step?: boolean): Contact {
  return step === true
    ? { part, kind: "bear", step: true }
    : { part, kind: "bear" };
}

const HANDS: readonly Contact[] = [bear("leftHand"), bear("rightHand")];
const HANDS_DOWN: readonly Contact[] = [
  bear("leftHand", true),
  bear("rightHand", true),
];
const FEET: readonly Contact[] = [bear("leftFoot"), bear("rightFoot")];
/**
 * Both feet set down anew: the second foot steps back beside the first and
 * the first settles with it, so the support's solve lays them where the
 * straight body reaches from the palms, not where the tucked leg's hips let
 * the first foot reach.
 */
const FEET_DOWN: readonly Contact[] = [
  bear("leftFoot", true),
  bear("rightFoot", true),
];
const FRONT: readonly Contact[] = [...HANDS, ...FEET];

/** A part set down anew on the action's surface, on its own side of it. */
function onto(part: Part): Contact {
  return { part, kind: "bear", target: "on", step: true };
}

/** The other foot than the one that steps first. */
function trailing(lead: AutoMovieHumanSide): AutoMovieHumanSide {
  return lead === "left" ? "right" : "left";
}

/** The palms bearing, one foot set down anew and the other bearing where it bore. */
function stepping(foot: AutoMovieHumanSide): Contact[] {
  return [...HANDS, bear(`${foot}Foot`, true), bear(`${trailing(foot)}Foot`)];
}

/** The palms bearing, one foot set onto the surface and the other bearing. */
function lifted(foot: AutoMovieHumanSide): Contact[] {
  return [...HANDS, onto(`${foot}Foot`), bear(`${trailing(foot)}Foot`)];
}

/** The step between the crouch and the front support, by the foot set back. */
const HALF_PLANK: Readonly<Record<AutoMovieHumanSide, IMatPose>> = {
  left: MAT_OUTCOMES.halfPlankLeft,
  right: MAT_OUTCOMES.halfPlankRight,
};

/** Which crouch a family is entered from: palms ahead, or behind. */
const HUB: Readonly<Record<MatFamily, "ahead" | "behind">> = {
  front: "ahead",
  incline: "ahead",
  decline: "ahead",
  quadruped: "ahead",
  supine: "behind",
  seated: "behind",
};

/** The rests a body may be entered in, each by the parts that bear it. */
const RESTS: readonly (readonly [MatFamily, readonly Part[]])[] = [
  ["supine", ["back"]],
  ["quadruped", ["leftKnee", "rightKnee"]],
  ["seated", ["seat"]],
  ["front", ["leftHand", "rightHand"]],
];

/** An authored posture a stance stays nearest. */
function posed(prefer: IAutoMovieMotionHumanPose.IBodyShape): IMatPose {
  return { prefer };
}

/** One stance, moved into over `MOVE` unless stated. */
function stance(
  event: string,
  contacts: readonly Contact[],
  pose: IMatPose,
  free?: readonly Part[],
  duration: number = MOVE,
): Stance {
  const { prefer, shape, angles }: IMatPose = pose;
  return {
    contacts,
    duration,
    event,
    ...(prefer === undefined ? {} : { prefer }),
    ...(shape === undefined ? {} : { shape }),
    ...(angles === undefined ? {} : { angles }),
    ...(free === undefined ? {} : { free }),
  };
}

/**
 * The mat exercise stances: each family's rest (`front`, the straight-arm
 * front support; `incline` and `decline`, that support with the palms or the
 * toes on the action's raised surface; `supine`, lying on the back with the
 * knees bent; `seated`, the leaning seat with the feet down and the hands
 * free; `quadruped`, on hands and knees), the moves between them through a
 * crouch or a stand, the side plank and the keyed repetitions.
 */
export namespace matStances {
  /**
   * The ways into the family's rest from each rest the body may be entered in,
   * and from standing.
   *
   * @param target The family the exercise works in.
   * @param lead The foot that steps first.
   * @param standing The way from standing; down through the crouch when absent.
   */
  export function enter(
    target: MatFamily,
    lead: AutoMovieHumanSide,
    standing: readonly Stance[] = route(null, target, lead),
  ): IAutoMovieMotionHumanEnteredRoute[] {
    return [
      ...RESTS.map(([family, from]) => ({
        from,
        stances: route(family, target, lead),
      })),
      { from: [], stances: standing },
    ];
  }

  /**
   * Go from one rest into the family's: nothing when it already rests there;
   * between lying and sitting by propping on the hands (`propped`); into a
   * support on the action's surface from standing, standing up first from any
   * other rest; otherwise up to a crouch and down into the family.
   */
  function route(
    from: MatFamily | null,
    target: MatFamily,
    lead: AutoMovieHumanSide,
  ): Stance[] {
    if (from === target) return [];
    if (target === "incline" || target === "decline")
      return [...(from === null ? [] : leave(from, lead)), ...down(target, lead)];
    const back = (f: MatFamily | null): boolean => f === "supine" ||
      f === "seated";
    if (back(from) && back(target))
      return [
        propped(from === "supine"),
        ...settle(target),
      ];
    const out: Stance[] = from === null ? [] : up(from, lead);
    const hub: "ahead" | "behind" = from === null ? HUB[target] : HUB[from];
    return [
      ...out,
      ...(from === null
        ? [stance("palms", [...FEET, ...HANDS], hub === "ahead" ? MAT_OUTCOMES.crouch : MAT_OUTCOMES.crouchBack)]
        : hub === HUB[target]
          ? []
          : [stance("turned", [...FEET, ...HANDS_DOWN], HUB[target] === "ahead" ? MAT_OUTCOMES.crouch : MAT_OUTCOMES.crouchBack)]),
      ...down(target, lead),
    ];
  }

  /**
   * Leave the family's rest and stand: up to the crouch, then stand with the
   * palms let go at `stood`.
   *
   * @param from The family the exercise rests in at its end.
   * @param lead The foot that steps in first under the palms after a plank.
   */
  export function leave(from: MatFamily, lead: AutoMovieHumanSide): Stance[] {
    return [
      ...up(from, lead),
      stance("stood", FEET, posed(MAT_POSES.stood), ["leftHand", "rightHand"]),
    ];
  }

  /**
   * Repeat a cycle of keys, each key's event suffixed with the one-based
   * repetition, a key marked `top` held still `hold` seconds after it at
   * `<name>Held<i>`.
   *
   * @param count Whole repetitions.
   * @param cycle The keys of one repetition.
   * @param hold Seconds each top is held, none when zero.
   */
  export function repeat(
    count: number,
    cycle: readonly IMatKey[],
    hold: number,
  ): Stance[] {
    return Array.from({ length: count }, (_, i: number): Stance[] =>
      cycle.flatMap((key: IMatKey): Stance[] => {
        const moved: Stance = stance(`${key.name}${i + 1}`, key.contacts, key, key.free, key.seconds ?? MOVE);
        return key.top === true && hold > 0
          ? [moved, stance(`${key.name}Held${i + 1}`, key.contacts, key, undefined, hold)]
          : [moved];
      }),
    ).flat();
  }

  /**
   * Hold the family's rest still to `held`.
   *
   * @param target The family.
   * @param hold Seconds held.
   */
  export function still(target: MatFamily, hold: number): Stance[] {
    const rest: Stance = settle(target).at(-1)!;
    return [{ ...rest, duration: hold, event: "held" }];
  }

  /**
   * Move once into a key, its event unsuffixed.
   *
   * @param key The key.
   */
  export function once(key: IMatKey): Stance {
    return stance(
      key.name,
      key.contacts,
      key,
      key.free,
      key.seconds ?? MOVE,
    );
  }

  /**
   * Turn from the front support onto one straight arm, hold the side plank
   * still to `held` and come back down onto both palms at `plank`.
   *
   * The body turns a quarter toward the free hand's side, so it rolls onto
   * the bearing arm about its own long axis with the head still where the
   * front support put it; the feet are set down again stacked.
   *
   * @param bearing The hand that bears.
   * @param hold Seconds held, above zero.
   */
  export function side(bearing: AutoMovieHumanSide, hold: number): Stance[] {
    const free: Part = bearing === "left" ? "rightHand" : "leftHand";
    const hand: Part = bearing === "left" ? "leftHand" : "rightHand";
    const pose: IMatPose =
      bearing === "left"
        ? MAT_OUTCOMES.sidePlankLeft
        : MAT_OUTCOMES.sidePlankRight;
    // A quarter turn toward the left (+yaw) lays a right-side plank's head
    // where the front support's was; a left-side plank turns right.
    const turn: number = bearing === "left" ? -90 : 90;
    return [
      {
        ...stance(
          "sided",
          [bear(hand), bear("leftFoot", true), bear("rightFoot", true)],
          pose,
          [free],
        ),
        turn,
      },
      {
        ...stance("held", [bear(hand), ...FEET], pose, undefined, hold),
        turn,
      },
      stance(
        "plank",
        [bear(hand), bear(free, true), bear("leftFoot", true), bear("rightFoot", true)],
        MAT_OUTCOMES.plank,
      ),
    ];
  }

  /**
   * One round of the sun salutation (K. Pattabhi Jois, Yoga Mala, 1999, Surya
   * Namaskara A): standing, the arms rise overhead (`raised`); the body folds
   * forward over straight legs onto the palms on the floor before the feet
   * (`palms`) and
   * steps back into the front support (`stepBack`, `plank`); it lowers into
   * the push-up's bottom (`lowered`), lifts the chest into the upward dog
   * (`upward`), raises the hips into the downward dog (`downward`) and holds
   * it `hold` seconds (`downwardHeld`); unless `stay`, the feet step in
   * between the palms into the fold (`stepIn`, `folded`), the body rises with
   * the arms overhead (`reached`) and they lower (`stood`). Entered already in
   * the front support, it starts lowering.
   *
   * @param hold Seconds the downward dog is held, none when zero.
   * @param stay Whether to end in the downward dog.
   * @param lead The foot that steps back first and in first.
   */
  export function salute(
    hold: number,
    stay: boolean,
    lead: AutoMovieHumanSide,
  ): Pick<IAutoMovieMotionHumanBase.ISupportStances, "enter" | "stances"> {
    const poses: typeof MAT_SALUTATION_POSES = MAT_SALUTATION_POSES;
    const enter: IAutoMovieMotionHumanEnteredRoute[] = matStances.enter("front", lead, [
      stance("raised", FEET, poses.raised),
      stance("palms", [...FEET, ...HANDS], poses.folded),
      ...down("front", lead),
    ]);
    const stances: Stance[] = [
      stance("lowered", FRONT, MAT_OUTCOMES.bottom),
      stance("upward", FRONT, poses.upward),
      stance("downward", FRONT, poses.downward),
      ...(hold > 0 ? [stance("downwardHeld", FRONT, poses.downward, undefined, hold)] : []),
      ...(stay
        ? []
        : [
            ...up("front", lead).map(
              (step: Stance): Stance =>
                step.event === "crouched" ? { ...step, event: "folded", ...poses.folded } : step,
            ),
            stance("reached", FEET, poses.raised, ["leftHand", "rightHand"]),
            stance("stood", FEET, posed(MAT_POSES.stood)),
          ]),
    ];
    return { enter, stances };
  }

  /** The family's rest, by its contacts and posture. */
  export function rest(
    target: MatFamily,
  ): Pick<Stance, "contacts" | "prefer" | "shape" | "angles"> {
    const { contacts, prefer, shape, angles }: Stance = settle(target).at(-1)!;
    return {
      contacts,
      ...(prefer === undefined ? {} : { prefer }),
      ...(shape === undefined ? {} : { shape }),
      ...(angles === undefined ? {} : { angles }),
    };
  }

  /**
   * Down from the family's crouch into its rest; onto a surface from standing:
   * the palms laid on the surface ahead from a bent stand (`palms`), or the
   * front support taken on the floor (`floorPlank`) and the feet lifted one
   * by one onto the surface behind (`footUp`, `plank`). The front support's
   * second step sets both feet down anew, so they lie where the straight
   * body reaches from the palms.
   */
  function down(target: MatFamily, lead: AutoMovieHumanSide): Stance[] {
    switch (target) {
      case "incline":
        return [
          stance(
            "palms",
            [...FEET, onto("leftHand"), onto("rightHand")],
            MAT_OUTCOMES.lean,
          ),
          stance("stepBack", stepping(lead), MAT_OUTCOMES.plank),
          stance("plank", [...HANDS, ...FEET_DOWN], MAT_OUTCOMES.plank),
        ];
      case "decline":
        // Back into the front support on the floor, then each foot lifted
        // onto the surface at the toes: a foot set down on it
        // straight from the crouch would reach a leg's length past the
        // tucked one.
        return [
          stance("palms", [...FEET, ...HANDS], MAT_OUTCOMES.crouch),
          ...down("front", lead).map(
            (floor: Stance): Stance =>
              floor.event === "plank" ? { ...floor, event: "floorPlank" } : floor,
          ),
          stance("footUp", lifted(lead), MAT_OUTCOMES.plank),
          stance("plank", lifted(trailing(lead)), MAT_OUTCOMES.plank),
        ];
      case "front":
        return [
          stance("stepBack", stepping(lead), HALF_PLANK[lead]),
          stance("plank", [...HANDS, ...FEET_DOWN], MAT_OUTCOMES.plank),
        ];
      case "quadruped":
        return [
          stance(
            "kneeled",
            [...HANDS, bear("leftKnee", true), bear("rightKnee", true)],
            posed(MAT_POSES.quadruped),
            ["leftFoot", "rightFoot"],
          ),
        ];
      case "supine":
      case "seated":
        return [
          stance(
            "seated",
            [
              bear("seat", true),
              bear("leftFoot", true),
              bear("rightFoot", true),
              ...HANDS,
            ],
            posed(MAT_POSES.seated),
          ),
          ...settle(target),
        ];
    }
  }

  /** Reverse the lying hook's foot placement while the seat still bears. */
  function propped(lying: boolean): Stance {
    return stance(
      "propped",
      [bear("seat"), ...(lying ? FEET_DOWN : FEET), ...HANDS_DOWN],
      posed(MAT_POSES.seated),
      lying ? ["back"] : undefined,
    );
  }

  /** From the propped seat into the supine or seated rest. */
  function settle(target: MatFamily): Stance[] {
    switch (target) {
      case "supine":
        // The feet settle as the back comes down: the seat stays on the
        // floor, and each sole is set again where the lying hook places it.
        return [
          stance(
            "lying",
            [
              bear("back", true),
              bear("seat"),
              bear("leftFoot", true),
              bear("rightFoot", true),
            ],
            posed(MAT_POSES.hook),
            ["leftHand", "rightHand"],
          ),
        ];
      case "seated":
        // The V-sit leans farther back on less bent legs than the propped
        // seat (hip 80 and knee 90 degrees against 110 and 100), so its feet
        // are set again where it reaches them while the seat bears.
        return [
          stance(
            "sat",
            [bear("seat"), bear("leftFoot", true), bear("rightFoot", true)],
            posed(MAT_POSES.vSit),
            ["leftHand", "rightHand"],
          ),
        ];
      case "front":
      case "incline":
      case "decline":
        return [stance("plank", FRONT, MAT_OUTCOMES.plank)];
      case "quadruped":
        return [
          stance(
            "kneeled",
            [...HANDS, bear("leftKnee"), bear("rightKnee")],
            posed(MAT_POSES.quadruped),
            ["leftFoot", "rightFoot"],
          ),
        ];
    }
  }

  /**
   * Up from the family's rest to its crouch, at `crouched`; off a surface
   * support, the feet stepped in under the palms on the surface (`upright`),
   * or stepped down from the surface behind to the floor by the palms.
   */
  function up(from: MatFamily, lead: AutoMovieHumanSide): Stance[] {
    switch (from) {
      case "incline":
        return [
          stance("stepIn", stepping(lead), MAT_OUTCOMES.plank),
          stance("upright", stepping(trailing(lead)), MAT_OUTCOMES.lean),
        ];
      case "front":
      case "decline":
        return [
          stance("stepIn", stepping(lead), HALF_PLANK[trailing(lead)]),
          stance("crouched", stepping(trailing(lead)), MAT_OUTCOMES.crouch),
        ];
      case "quadruped":
        return [
          stance(
            "crouched",
            [...HANDS, bear("leftFoot", true), bear("rightFoot", true)],
            MAT_OUTCOMES.crouch,
            ["leftKnee", "rightKnee"],
          ),
        ];
      case "supine":
      case "seated":
        return [
          propped(from === "supine"),
          stance("crouched", [...FEET, ...HANDS], MAT_OUTCOMES.crouchBack, [
            "seat",
          ]),
        ];
    }
  }
}
