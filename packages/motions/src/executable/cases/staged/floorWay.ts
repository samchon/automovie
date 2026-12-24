import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameReference } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { shifted } from "../../../internal/statement/shifted";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import type { setCase } from "./setCase";
import { sized } from "./sized";
import { tilted } from "./tilted";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type ISpan = Pick<IContact, "from" | "to" | "sets">;
type IPose = Omit<setCase.IPosition, "name" | "arrives">;

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const BACKS: readonly string[] = ["upperBack", "headBack"];
const FRONTS: readonly string[] = ["abdomen", "sternum"];

/** The hands go to what they touch, and no position says more of them. */
const FREE: NonNullable<setCase.IPosition["hands"]> = { left: {}, right: {} };
const LOOSE = [0, 5] as const;

/** Metres ahead of the feet to the palms, and to each side of the middle. */
const REACH: number = 0.5;
const PALMS: number = 0.22;

/** Metres by which the toes go back into a front support, and onto all fours. */
const BACK: number = -0.86;
const SHANK: number = -0.49;

/** Metres ahead to the knees on all fours and to where the seat comes down. */
const KNEES: number = 0.02;
const SEAT: number = -0.5;

const ZERO = { type: "held", value: 0 } as const;
const bounded = (degrees: number) => ({ type: "bounded", least: -degrees, most: degrees }) as const;

/** The whole palm lies flat, and the forearm stands over it as it likes. */
const PALM: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: bounded(12), turnY: bounded(35), turnZ: bounded(12) };

/** The pads of the toes stay while the foot stands up over them. */
const TUCKED: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: { type: "open" }, turnY: bounded(15), turnZ: bounded(15) };

/**
 * Ways of the person `a` from standing down to the ground, for the positions of `setCase`.
 *
 * The person faces ahead all the time. On the hands, the feet are behind them. On the seat and on
 * the back, the feet are ahead of the hips and the head is behind them. All metres are chosen for
 * the grown person of the cases, whose hips stand 0.93 m high and whose palms reach 0.58 m from
 * the shoulders.
 */
export namespace floorWay {
  /** A way down. */
  export interface IWay {
    /** The positions on the way. The last one has the name of the way. */
    readonly positions: readonly setCase.IPosition[];

    /** What touches on the way alone. */
    readonly contacts: readonly IContact[];

    /** What bears the body at the end of the way, until the position that is named. */
    readonly on: (part: string, to: string | null) => IContact;

    /** Where the weight is kept on the way. */
    readonly balanced: AutoMovieMotionPassage.ICourse["balanced"];
  }

  /**
   * Onto both palms, and then one foot after the other back, until the body is one line from the
   * head to the heels. The palms and the toe pads bear it.
   *
   * @param props.folds Hips and chest as the palms come down, where they do not come to the ground.
   * @param props.passes Hips and chest between the two steps.
   * @param props.pose The body at the end.
   * @param props.back Metres by which the feet go back, negative.
   * @param props.lift Metres of the soles over the ground in the middle of a step.
   * @param props.palms Where the palms go.
   * @param props.toes Where the balls of the feet go.
   */
  export function plank({ folds = FOLDS, passes = { hips: { y: -0.48, z: 0 }, chest: { z: 0.3 } }, pose = front(), back = BACK, lift = 0.08, palms, toes }: IPlank = {}): IWay {
    const stepping = { ...passes, arms: LOOSE, hands: FREE } as const;
    return {
      positions: [
        { ...FOLDS, ...folds }, { name: "steps", arrives: 0.3, hips: { y: -0.42, z: -0.1 }, chest: { z: 0.2 }, arms: LOOSE, hands: FREE, ...(folds === FOLDS ? {} : folds), feet: [footRaised("right", { y: lift, z: sized.times(back, 0.5) })] },
        { ...stepping, name: "stepped", arrives: 0.3 }, { ...stepping, name: "follows", arrives: 0.3, feet: [footRaised("left", { y: lift, z: sized.times(back, 0.5) })] },
        { ...pose, name: "plank", arrives: 0.3 },
      ],
      contacts: lifts("folds", "stepped"),
      on: (part, to) => {
        const side: AutoMovieHumanSide = sideOf(part);
        if (part.endsWith("Palm")) {
          const span: ISpan = { from: "folds", to, sets: "still" };
          return palms?.(side, span) ?? palm(side, { x: PALMS, z: REACH }, span);
        }
        const span: ISpan = { from: side === "right" ? "stepped" : "plank", to, sets: null };
        return toes?.(side, span) ?? tucked(side, back, span);
      },
      balanced: [{ bodies: ["a"], from: "begin", to: "folds" }],
    };
  }

  /** What may differ of a way into a front support. */
  export interface IPlank {
    readonly folds?: Pick<setCase.IPosition, "hips" | "chest">;
    readonly passes?: Pick<setCase.IPosition, "hips" | "chest">;
    readonly pose?: IPose;
    readonly back?: sized.ILength;
    readonly lift?: sized.ILength;
    readonly palms?: (side: AutoMovieHumanSide, span: ISpan) => IContact;
    readonly toes?: (side: AutoMovieHumanSide, span: ISpan) => IContact;
  }

  /** The body of a front support: hips and chest on the line from the shoulders over the palms to the toes. */
  export function front(): IPose {
    return { hips: { y: -0.51, z: 0.02 }, chest: { z: 0.31 }, arms: LOOSE, hands: FREE, feet: [chestUp(0.52)] };
  }

  /** Down on both palms and then on both knees, with the hips over the knees. The palms, the knees and the toe pads bear the body. */
  export function fours(): IWay {
    const passes = { hips: { y: -0.45, z: 0.02 }, chest: { z: 0.32 }, arms: LOOSE, hands: FREE } as const;
    return {
      positions: [
        FOLDS, { ...passes, name: "tips", arrives: 0.4 }, { ...passes, name: "steps", arrives: 0.3, feet: [footRaised("right", { y: 0.05, z: SHANK / 2 })] }, { ...passes, name: "stepped", arrives: 0.3 },
        { ...passes, name: "follows", arrives: 0.3, feet: [footRaised("left", { y: 0.05, z: SHANK / 2 })] }, { ...allFours(), name: "fours", arrives: 0.3 },
      ],
      contacts: [...lifts("tips", "stepped")],
      on: (part, to) => {
        const side: AutoMovieHumanSide = sideOf(part);
        const came: string = side === "right" ? "stepped" : "fours";
        if (part.endsWith("Palm")) return palm(side, { x: 0.18, z: REACH }, { from: "folds", to, sets: "still" });
        return part.endsWith("Knee") ? knee(side, KNEES, { from: came, to, sets: null }) : tucked(side, SHANK, { from: came, to, sets: null });
      },
      balanced: [{ bodies: ["a"], from: "begin", to: "folds" }],
    };
  }

  /** The body on hands and knees. */
  export function allFours(): IPose {
    return { hips: { y: -0.44, z: KNEES }, chest: { z: 0.32 }, arms: LOOSE, hands: FREE };
  }

  /** Into a crouch, back onto both palms behind the body, and down on the seat with bent knees. The seat, the heels and the toe pads bear it. */
  export function seated(): IWay {
    return {
      positions: [
        { name: "crouches", arrives: 0.7, hips: { y: -0.5, z: -0.2 }, chest: { z: 0.02 }, arms: [30, 5] }, { name: "props", arrives: 0.4, hips: { y: -0.66, z: -0.4 }, chest: { z: -0.6 }, arms: LOOSE, hands: FREE },
        { ...sitting(), name: "seated", arrives: 0.4 },
      ],
      contacts: SIDES.flatMap((side) => [
        footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null }), palm(side, { x: 0.22, z: SEAT - 0.2 }, { from: "props", to: "seated", sets: "crouches" }),
      ]),
      on: (part, to) => part === "seat" ? lain(part, { from: "seated", to, sets: "props" })
        // The heels were up in the crouch.
        : part.endsWith("Heel") ? footing(part, {}, { from: "seated", to, sets: "crouches" }) : footing(part, {}, { from: "begin", to, sets: null }),
      balanced: [{ bodies: ["a"], from: "begin", to: "still" }],
    };
  }

  /** The body on its seat, almost upright. */
  export function sitting(): IPose {
    return { hips: { y: -0.82, z: SEAT }, chest: { z: SEAT - 0.07 }, arms: LOOSE, hands: FREE };
  }

  /** Down as `seated`, and then on the back, one region after the other. The seat, the three regions of the back, the heels and the toe pads bear the body. */
  export function supine(): IWay {
    const down: IWay = seated();
    return {
      positions: [
        ...down.positions, { name: "rolls", arrives: 0.6, hips: { y: -0.82, z: SEAT }, chest: { z: SEAT - 0.22 }, arms: [30, 5], feet: [chestUp(0.29)] }, { ...lying(), name: "supine", arrives: 0.6 },
      ],
      contacts: down.contacts,
      on: (part, to) => part === "lowerBack" ? lain(part, { from: "rolls", to, sets: "seated" }) : BACKS.includes(part) ? lain(part, { from: "supine", to, sets: "rolls" }) : down.on(part, to),
      balanced: down.balanced,
    };
  }

  /** The body on its back, with the arms beside it. */
  export function lying(): IPose {
    return { hips: { y: -0.83, z: SEAT }, chest: { z: SEAT - 0.3 }, arms: LOOSE, feet: [chestUp(0.11)] };
  }

  /** Down as `plank`, and then on the whole front. The abdomen, the sternum and the toe pads bear the body. */
  export function prone(): IWay {
    const down: IWay = plank();
    return {
      positions: [...down.positions, { ...flat(), name: "prone", arrives: 0.9 }],
      contacts: [...down.contacts, ...SIDES.map((side) => down.on(`${side}Palm`, "prone"))],
      on: (part, to) => FRONTS.includes(part) ? lain(part, { from: "prone", to, sets: "plank" }) : down.on(part, to),
      balanced: down.balanced,
    };
  }

  /** The body on its front. */
  export function flat(): IPose {
    return { hips: { y: -0.81, z: 0 }, chest: { z: 0.3 }, arms: LOOSE, hands: FREE, feet: [chestUp(0.12)] };
  }

  /** The chest so far over the ground, wherever else it is. */
  export function chestUp(y: sized.ILength): IAutoMovieMotionPlacing {
    return raised("chest", { y });
  }

  /** A part of the person at a place of the world. An axis that is not stated is open. */
  export function raised(part: string, place: sized.IShift): IAutoMovieMotionPlacing {
    return { frame: onPart("a", part), in: { type: "world" }, place, spread: { distance: 0.04, angle: 15 } };
  }

  /** A region of the skin that lies down on the ground where it then is, and stays there. */
  export function lain(part: string, span: ISpan): IContact {
    const kept = { type: "kept", at: span.from === "begin" ? STAGE_START : at(`set/${span.from}`) } as const;
    return { a: onPart("ground", "top"), b: onPart("a", part), hold: { ...tilted(50), x: kept, y: ZERO, z: kept }, ...span };
  }

  /** A palm with its fingers ahead on the ground, or beside another level site. */
  export function palm(side: AutoMovieHumanSide, { x = 0, z = 0 }: sized.IShift, span: ISpan, on: IAutoMovieFrameReference = onPart("ground", "top")): IContact {
    return { a: shifted(on, { x: sized.times(x, side === "left" ? 1 : -1), z }), b: onPart("a", `${side}Palm`), hold: PALM, ...span };
  }

  /** The ball of a foot on the ground with the heel up over it, so far ahead of where it stood at the begin. */
  export function tucked(side: AutoMovieHumanSide, z: sized.ILength, span: ISpan): IContact {
    return { ...footing(`${side}ToePads`, { z }, span), hold: TUCKED };
  }

  /** A knee on the ground, so far ahead of where the person stood. */
  export function knee(side: AutoMovieHumanSide, z: sized.ILength, span: ISpan): IContact {
    return { a: shifted(onPart("ground", "top"), { x: side === "left" ? 0.09 : -0.09, z }), b: onPart("a", `${side}Knee`), hold: tilted(40), ...span };
  }

  /** Both feet stand until the heels come up, and then the right and the left foot leave one after the other. */
  function lifts(right: string, left: string): readonly IContact[] {
    return [
      ...SIDES.map((side) => footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null })),
      footing("rightToePads", {}, { from: "begin", to: right, sets: null }), footing("leftToePads", {}, { from: "begin", to: left, sets: null }),
    ];
  }

  function sideOf(part: string): AutoMovieHumanSide {
    return part.startsWith("left") ? "left" : "right";
  }
}

/** Both palms come to the ground ahead of the feet. */
const FOLDS: setCase.IPosition = { name: "folds", arrives: 0.8, hips: { y: -0.4, z: -0.22 }, chest: { z: 0.08 }, arms: LOOSE, hands: FREE };
