import type {
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import type { IMatKey } from "./IMatKey";
import { MAT_POSES } from "./MAT_POSES";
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
const FRONT: readonly Contact[] = [...HANDS, ...FEET];

/** Which crouch a family is entered from: palms ahead, or behind. */
const HUB: Readonly<Record<MatFamily, "ahead" | "behind">> = {
  front: "ahead",
  quadruped: "ahead",
  supine: "behind",
  seated: "behind",
};

/** One stance, moved into over `MOVE` unless stated. */
function stance(
  event: string,
  contacts: readonly Contact[],
  prefer: IAutoMovieMotionHumanLieDown.IPose,
  free?: readonly Part[],
  duration: number = MOVE,
): Stance {
  return {
    contacts,
    prefer,
    duration,
    event,
    ...(free === undefined ? {} : { free }),
  };
}

/**
 * The mat exercise stances: each family's rest (`front`, the straight-arm
 * front support; `supine`, lying on the back with the knees bent; `seated`,
 * the leaning seat with the feet down and the hands free; `quadruped`, on
 * hands and knees), the moves between them through a crouch, and the keyed
 * repetitions.
 */
export namespace matStances {
  /**
   * The family the entry already rests in, or null when it stands.
   *
   * @param entry The entry state.
   */
  export function family(entry: IAutoMovieMotionHumanEntryState): MatFamily | null {
    const bears = (part: Part): boolean => entry.supports.some(
      (s) => s.part === part,
    );
    if (bears("back")) return "supine";
    if (bears("leftKnee") && bears("rightKnee")) return "quadruped";
    if (bears("seat")) return "seated";
    if (bears("leftHand") && bears("rightHand")) return "front";
    return null;
  }

  /**
   * Go from the entry's rest into the family's: nothing when it already rests
   * there; between lying and sitting by propping on the hands (`propped`);
   * otherwise up to a crouch and down into the family.
   *
   * @param entry The entry state.
   * @param target The family the exercise works in.
   */
  export function enter(entry: IAutoMovieMotionHumanEntryState, target: MatFamily): Stance[] {
    const from: MatFamily | null = family(entry);
    if (from === target) return [];
    const back = (f: MatFamily | null): boolean => f === "supine" || f === "seated";
    if (back(from) && back(target))
      return [
        stance("propped", [bear("seat"), ...FEET, ...HANDS_DOWN], MAT_POSES.seated, from === "supine" ? ["back"] : undefined),
        ...settle(target),
      ];
    const out: Stance[] = from === null ? [] : up(from);
    const hub: "ahead" | "behind" = from === null ? HUB[target] : HUB[from];
    return [
      ...out,
      ...(from === null
        ? [stance("palms", [...FEET, ...HANDS], hub === "ahead" ? MAT_POSES.crouch : MAT_POSES.crouchBack)]
        : hub === HUB[target]
          ? []
          : [stance("turned", [...FEET, ...HANDS_DOWN], HUB[target] === "ahead" ? MAT_POSES.crouch : MAT_POSES.crouchBack)]),
      ...down(target),
    ];
  }

  /**
   * Leave the family's rest and stand: up to the crouch, then stand with the
   * palms let go at `stood`.
   *
   * @param from The family the exercise rests in at its end.
   */
  export function leave(from: MatFamily): Stance[] {
    return [
      ...up(from),
      stance("stood", FEET, MAT_POSES.stood, ["leftHand", "rightHand"]),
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
  export function repeat(count: number, cycle: readonly IMatKey[], hold: number): Stance[] {
    return Array.from({ length: count }, (_, i: number): Stance[] =>
      cycle.flatMap((key: IMatKey): Stance[] => {
        const moved: Stance = stance(`${key.name}${i + 1}`, key.contacts, key.prefer, key.free, key.seconds ?? MOVE);
        return key.top === true && hold > 0
          ? [moved, stance(`${key.name}Held${i + 1}`, key.contacts, key.prefer, undefined, hold)]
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

  /** The family's rest, by its contacts and posture. */
  export function rest(target: MatFamily): Pick<IMatKey, "contacts" | "prefer"> {
    const last: Stance = settle(target).at(-1)!;
    return { contacts: last.contacts, prefer: last.prefer! };
  }

  /** Down from the family's crouch into its rest. */
  function down(target: MatFamily): Stance[] {
    switch (target) {
      case "front":
        return [
          stance(
            "stepBack",
            [...HANDS, bear("leftFoot", true), FEET[1]!],
            MAT_POSES.halfPlankLeft,
          ),
          stance(
            "plank",
            [...HANDS, FEET[0]!, bear("rightFoot", true)],
            MAT_POSES.plank,
          ),
        ];
      case "quadruped":
        return [
          stance(
            "kneeled",
            [...HANDS, bear("leftKnee", true), bear("rightKnee", true)],
            MAT_POSES.quadruped,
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
            MAT_POSES.seated,
          ),
          ...settle(target),
        ];
    }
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
            MAT_POSES.hook,
            ["leftHand", "rightHand"],
          ),
        ];
      case "seated":
        return [
          stance("sat", [bear("seat"), ...FEET], MAT_POSES.vSit, [
            "leftHand",
            "rightHand",
          ]),
        ];
      case "front":
        return [stance("plank", FRONT, MAT_POSES.plank)];
      case "quadruped":
        return [
          stance(
            "kneeled",
            [...HANDS, bear("leftKnee"), bear("rightKnee")],
            MAT_POSES.quadruped,
            ["leftFoot", "rightFoot"],
          ),
        ];
    }
  }

  /** Up from the family's rest to its crouch, at `crouched`. */
  function up(from: MatFamily): Stance[] {
    switch (from) {
      case "front":
        return [
          stance(
            "stepIn",
            [...HANDS, bear("leftFoot", true), FEET[1]!],
            MAT_POSES.halfPlankRight,
          ),
          stance(
            "crouched",
            [...HANDS, FEET[0]!, bear("rightFoot", true)],
            MAT_POSES.crouch,
          ),
        ];
      case "quadruped":
        return [
          stance(
            "crouched",
            [...HANDS, bear("leftFoot", true), bear("rightFoot", true)],
            MAT_POSES.crouch,
            ["leftKnee", "rightKnee"],
          ),
        ];
      case "supine":
      case "seated":
        return [
          stance(
            "propped",
            [bear("seat"), ...FEET, ...HANDS_DOWN],
            MAT_POSES.seated,
            from === "supine" ? ["back"] : undefined,
          ),
          stance("crouched", [...FEET, ...HANDS], MAT_POSES.crouchBack, [
            "seat",
          ]),
        ];
    }
  }
}
