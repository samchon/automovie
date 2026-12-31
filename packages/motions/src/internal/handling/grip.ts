import type {
  AutoMovieBodySide,
  IAutoMovieCoordinateReference,
  IAutoMovieDirections,
  IAutoMovieFrameOffset,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingNumber,
  IAutoMovieStagingRotation,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionBend } from "../../primitives/act/IAutoMovieMotionBend";
import type { IAutoMovieMotionJoin } from "../../primitives/act/IAutoMovieMotionJoin";
import type { AutoMovieMotionClosing } from "../../primitives/closing/AutoMovieMotionClosing";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import type { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionFrame } from "../../templates/AutoMovieMotionFrame";
import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import { AHEAD } from "../statement/AHEAD";
import { ORIGIN } from "../statement/ORIGIN";
import { UNSTATED } from "../statement/UNSTATED";
import { UP } from "../statement/UP";
import { ZERO } from "../statement/ZERO";
import { bodyOf } from "../statement/bodyOf";
import { bounded } from "../statement/bounded";
import { leaning } from "../statement/leaning";
import { sharedNumber } from "../statement/sharedNumber";
import { FINGERS } from "../whole-body/FINGERS";
import type * as iFingers from "../whole-body/IFingers";
import { limbsOf } from "../whole-body/limbsOf";
import { outOf } from "../whole-body/outOf";
import { sized } from "../whole-body/sized";
import { squareTo } from "../whole-body/squareTo";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
const DIGITS = ["Thumb", "Index", "Middle", "Ring", "Little"] as const;
type Digit = (typeof DIGITS)[number];

/**
 * Internal hand-grip helpers shared by motion templates and staged cases.
 */
export namespace grip {
  /** Whose hand. */
  export interface IHand {
    readonly body: IAutoMovieMotionBody;
    readonly side: AutoMovieBodySide;
  }

  /** A hand round a bar, a handle or a rail, whose length runs along the `+X` of its site. */
  export interface IBar<Quantity extends IAutoMovieStagingNumber = number> extends IHand {
    readonly on: IAutoMovieFrameReference;
    readonly radius: Quantity;
    readonly x?: Quantity;
    readonly turn?: Quantity;
    readonly hold?: "free" | "firm";
  }

  /** The hand round a bar as two frames that agree. `a` belongs to the thing and `b` to the hand. */
  export function bar(props: IBar<IAutoMovieStagingNumber>): IAutoMovieMotionJoin {
    return {
      a: placeOf(props),
      b: AutoMovieMotionFrame.facing(closedOn(props)),
      hold: HOLDS[props.hold ?? "free"],
    };
  }

  /** The hand round a bar as a contact of `AutoMovieMotionPassage.course`, which lets both sites face each other itself. */
  export function barTouch(
    props: IBar<IAutoMovieStagingNumber>,
    span: Pick<IContact, "from" | "to" | "sets">,
  ): IContact {
    return {
      a: placeOf(props),
      b: closedOn(props),
      hold: HOLDS[props.hold ?? "free"],
      ...span,
    };
  }

  /** The pads of the digits on something thin, or a palm on a face of it. */
  export interface IThin extends IHand {
    readonly on: IAutoMovieFrameReference;
    readonly at?: IAutoMovieVector3;
    readonly out?: IAutoMovieVector3;
    readonly fingers?: IAutoMovieVector3;
    readonly before?: IAutoMovieFrameOffset.IShift;
    readonly hold?: IAutoMovieDirections;
  }

  /** A hand on something thin as two frames that agree. `a` belongs to the hand and `b` to the thing. */
  export function thin(
    { body, side, on, out = UP, fingers = AHEAD, at = ORIGIN, before = pads({
      body,
      side,
    }), hold = {} }: IThin,
  ): IAutoMovieMotionJoin {
    return {
      a: AutoMovieMotionFrame.beside(AutoMovieMotionFrame.on(body, `${side}Palm`), before),
      hold,
      b: {
        type: "offset",
        from: on,
        by: {
          position: at,
          rotation: { ...squareTo(fingers, out), z: 1, w: 0 },
        },
      },
    };
  }

  /** From a palm to between the pads of digits that are bent as the shape `pinched` says. */
  export function pads({ body, side }: IHand): IAutoMovieFrameOffset.IShift {
    return sized.place(
      { body, from: `${side}Palm`, to: `${side}IndexPad` },
      { y: 0.4, z: 0.72 },
    );
  }

  /** Degrees of the three joints from the hand to the tip, and the spread of the first one. */
  export type IDigit<Quantity extends IAutoMovieStagingNumber = number> = iFingers.IFingers.IDigit<Quantity>;

  /** The digits by their names. */
  export type IFingers<Quantity extends IAutoMovieStagingNumber = number> = iFingers.IFingers<Quantity>;

  /** A shape that a hand often takes. */
  export type Shape = keyof typeof FINGERS;

  /** The digits of a hand bent so. One that is not named is left open. */
  export function bends(
    { body, side }: IHand,
    fingers: IFingers<IAutoMovieStagingNumber>,
  ): readonly IAutoMovieMotionBend[] {
    return Object.entries(fingers).flatMap(
      ([digit, [base, middle, end, spread]]) => {
        const [first, second] = digit === "Thumb"
          ? ["Metacarpal", "Proximal"]
          : ["Proximal", "Intermediate"];
        const bend = (
          joint: string,
          axis: string,
          value: IAutoMovieStagingNumber,
        ): IAutoMovieMotionBend => ({
          coordinate: bodyOf.joint(body, `${side}${digit}${joint}`, axis),
          value,
          spread: SHAPED,
        });
        return [
          bend(first!, "flexion", base),
          bend(second!, "flexion", middle),
          bend("Distal", "flexion", end),
          ...(spread === undefined ? [] : [bend(first!, "abduction", spread)]),
        ];
      },
    );
  }

  /** The digits of a hand in one of the usual shapes, such as `fist`, `flat` or `pinched`. */
  export function shape(
    hand: IHand,
    name: Shape,
  ): readonly [IAutoMovieMotionBend, ...IAutoMovieMotionBend[]] {
    const [first, ...others] = bends(hand, FINGERS[name]);
    return [first!, ...others];
  }

  /** All digits close together from a cup. A narrower selection leaves the other digits free. */
  export const CUPPED = {
    digits: DIGITS, open: "cupped", opening: "digits", opposes: false,
    later: { Thumb: 0, Index: 0, Middle: 0, Ring: 0, Little: 0 },
  } as const;

  /** Which digits close on what. */
  export interface ICloses extends IHand {
    readonly on: string;

    /** Whether the thumb can swing across the palm even when the opening has no spread. */
    readonly opposes: boolean;
    readonly digits: readonly [Digit, ...Digit[]];

    /** The opening pose must define every digit that can open. The ring gesture leaves the index free. */
    readonly open: Exclude<Shape, "ring">;

    /** Apply the opening pose to the closing digits alone or to the whole hand. */
    readonly opening: "digits" | "hand";

    /** The shape of the closed digits, for a thing whose size is known. Its digits come together, so neither `later` nor `spread` counts. */
    readonly closed?: Shape;

    /** Seconds by which each digit finishes after the first one. */
    readonly later: Readonly<Record<Digit, IAutoMovieStagingNumber>>;

    /** Metres by which the digits and the thing may press into each other. */
    readonly depth: IAutoMovieStagingNumber;

    /** Metres from the surface at which a digit still counts as closed. */
    readonly spread: IAutoMovieStagingNumber;

    /** Seconds before the end of the hold at which the digits begin to open, and after it for which they and the thing still stop each other. `null`, they stay closed. */
    readonly parts: Pick<AutoMovieMotionClosing.IClose.IParting, "begins" | "solid"> | null;
  }

  /** Digits that close on a body until each segment touches it or has the angles of a shape, and open again when the hold ends. */
  export function closes(
    { body, side, on, opposes, digits, open, opening, closed, later, depth, spread, parts }: ICloses,
  ): AutoMovieMotionClosing.IGrasp {
    const selected = (fingers: IFingers, names: readonly Digit[]): IFingers =>
      Object.fromEntries(names.flatMap((digit) => fingers[digit] === undefined ? [] : [[digit, fingers[digit]]]));
    const posture: IFingers = selected(FINGERS[open], opening === "hand" ? DIGITS : digits);
    const [firstBend, ...rest] = bends({ body, side }, posture);
    const opens = [firstBend!, ...rest] as const;
    const grasp = {
      on: { bodies: [on] },
      opens,
      depth,
      parts: parts === null ? null : { bends: opens, ...parts },
    };
    if (closed !== undefined) {
      const fingers: IFingers = FINGERS[closed];
      return {
        ...grasp,
        members: [],
        stands: bends({ body, side }, selected(fingers, digits)),
      };
    }
    const tolerance = sharedNumber("@Closing/gripSpread", spread);
    const members = digits.flatMap((
      digit,
    ): readonly AutoMovieMotionClosing.IClose.IMember[] => {
      const bend = (joint: string): IAutoMovieCoordinateReference => bodyOf.joint(body, `${side}${digit}${joint}`, "flexion");
      const [base, middle] = digit === "Thumb" ? (["Metacarpal", "Proximal"] as const) : (["Proximal", "Intermediate"] as const);
      const delay = sharedNumber(`@Closing/gripLater${digit}`, later[digit]);
      const member = (
        segment: string,
        by: AutoMovieMotionClosing.IClose.IMember["by"],
      ): AutoMovieMotionClosing.IClose.IMember =>
        ({ solid: { body: bodyOf.id(body), part: bodyOf.part(body, `${side}${digit}${segment}`) }, by, later: delay, spread: tolerance });
      // Both interphalangeal joints place the fingertip. Solve their contacts together
      // so the last joint can extend while the middle phalanx comes down. A thumb has
      // just one interphalangeal joint.
      const tip: AutoMovieMotionClosing.IClose.IMember["by"] = digit === "Thumb"
        ? [bend("Distal")]
        : [bend(middle), bend("Distal")];
      const sideways: boolean = posture[digit]?.[3] !== undefined || (digit === "Thumb" && opposes);
      const first: AutoMovieMotionClosing.IClose.IMember["by"] = sideways
        ? [bend(base), bend(middle), bodyOf.joint(body, `${side}${digit}${base}`, "abduction")]
        : [bend(base), bend(middle)];
      return [member(middle, first), member("Distal", tip)];
    });
    return { ...grasp, members };
  }

  /** Where the surface of a hand is, where its fingers point and what its palm looks at. */
  export interface IPlace extends IHand {
    readonly from?: string | IAutoMovieFrameReference;
    readonly surface?: "Palm" | "IndexTip" | "MiddleTip";
    readonly out: sized.ILength;
    readonly up: sized.ILength;
    readonly ahead: sized.ILength;
    readonly fingers: IAutoMovieVector3;
    readonly palm: IAutoMovieVector3;
  }

  /** A target for a surface of a hand. It is stated for the hand that acts and mirrored for the other one. */
  export function placeFor(
    { body, side, from = "chest", surface = "Palm", out, up, ahead, fingers, palm }: IPlace,
  ): IAutoMovieFrameOffset {
    const flat: IAutoMovieStagingRotation = squareTo(
      fingers,
      palm,
      side === "right" ? "x" : undefined,
    );
    return AutoMovieMotionFrame.beside(
      typeof from === "string" ? AutoMovieMotionFrame.on(body, from) : from,
      { x: sized.times(out, outOf(side)), y: up, z: ahead },
      surface === "Palm"
        ? flat
        : { ...flat, turns: [{ axis: "x", degrees: 90 }] },
    );
  }

  /** A number of lengths of the arm, for the places of a hand, so that they fit every body. */
  export function arm(
    body: IAutoMovieMotionBody,
    share: IAutoMovieStagingNumber,
  ): sized.ILength {
    return limbsOf(body).arm(share);
  }

  /** A hand that goes back to where it was. */
  export interface IHome extends IHand {
    readonly stood: IAutoMovieInstantReference;
    readonly arrives: AutoMovieMotionWhen;
  }

  /** The palm of a body that stands still goes back to where it hung at a moment. */
  export function home(
    { body, side, stood, arrives }: IHome,
  ): AutoMovieMotionReach.IThrough.IPlace {
    const palm = AutoMovieMotionFrame.on(body, `${side}Palm`);
    return { end: palm, target: AutoMovieMotionFrame.held(palm, stood), arrives, stance: UNSTATED };
  }
}

function placeOf({ on, x = 0, turn = 0 }: grip.IBar<IAutoMovieStagingNumber>): IAutoMovieFrameReference {
  return AutoMovieMotionFrame.beside(on, { x }, leaning({ yaw: turn }));
}

/**
 * The axis of the bar as a hand that grips a cylinder has it: a few millimetres behind the knuckles,
 * and oblique, further from the roots of the fingers at the little one than at the index.
 */
function closedOn({ body, side, radius }: grip.IBar<IAutoMovieStagingNumber>): IAutoMovieFrameReference {
  return AutoMovieMotionFrame.beside(
    AutoMovieMotionFrame.on(body, `${side}Palm`),
    {
      ...sized.place({ body, from: `${side}Hand`, to: `${side}MiddleProximal` }, { z: 0.4 }),
      y: radius,
    },
    leaning({ yaw: side === "right" ? 20 : -20 }),
  );
}

/** Degrees within which a digit is bent as a shape says. */
const SHAPED: number = 3;

const FREE: IAutoMovieDirections = {
  x: ZERO,
  y: ZERO,
  z: ZERO,
  turnX: { type: "open" },
  turnY: bounded(20),
  turnZ: bounded(15),
};
const HOLDS = {
  free: FREE,
  firm: { ...FREE, turnX: bounded(15), turnY: bounded(15) },
} as const satisfies Record<string, IAutoMovieDirections>;
