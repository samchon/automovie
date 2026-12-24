import type { AutoMovieHumanSide, IAutoMovieDirections } from "@automovie/interface";

import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { onPart } from "../../../internal/statement/onPart";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FACES } from "./FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { legSeen } from "./legSeen";
import { playRows } from "./playRows";
import { setCase } from "./setCase";
import { still } from "./still";
import { tilted } from "../../../internal/whole-body/tilted";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IPose = Omit<setCase.IPosition, "name" | "arrives">;

/**
 * Crouches, and kneels on one knee or on both.
 *
 * All metres, degrees and seconds are chosen for the grown person of the cases. That knee bends by
 * 140 degrees and its ankle up by 13, so who crouches low stands on the balls of the feet, and who
 * sits back on the heels stays a little above them.
 */
export function kneelCases(): readonly IStagedCase[] {
  const [braced, limp] = [true, false];
  return [
    crouch("crouch-partial", { low: { hips: { y: -0.24, z: -0.28 }, chest: { z: -0.06 }, arms: HANGING, ...laid(["left", "right"], 0) }, knee: [65, 85], seconds: [0.5, 0.4, 0.5], flat: true }),
    crouch("crouch-full", { low: { hips: { y: -0.49 }, chest: { z: 0.1 }, arms: HANGING, ...laid(["left", "right"], 0) }, knee: DEEP, seconds: [0.7, 0.5, 0.7], flat: false }),
    crouch("transition-squat-sit", { low: { hips: { y: -0.37, z: -0.09 }, chest: { z: 0.07 }, arms: [35, 5] }, knee: [108, 132], seconds: [0.6, 3, 0.6], flat: false }),
    kneel("kneel-one", { side: "right", rests: "one", lean: 0, braced, seconds: { step: 0.4, lower: 0.5, settle: 0.5, hold: 0.6 }, rises: false }),
    kneel("kneel-both", { side: "right", rests: "both", lean: 15, braced, seconds: { step: 0.4, lower: 0.5, settle: 0.5, hold: 0.6 }, rises: false }),
    kneel("kneel-sitBack", { side: "right", rests: "heels", lean: 10, braced, seconds: { step: 0.4, lower: 0.5, settle: 0.6, hold: 0.6 }, rises: false }),
    kneel("ritual-genuflect", { side: "right", rests: "one", lean: 0, braced, seconds: { step: 0.4, lower: 0.45, settle: 0.5, hold: 0 }, rises: true }),
    kneel("transition-kneel-briefly", { side: "right", rests: "one", lean: 0, braced, seconds: { step: 0.4, lower: 0.45, settle: 0.5, hold: 1 }, rises: true }),
    // Beaten: the head bows as the second knee comes down.
    kneel("gesture-drop-to-knees", { side: "right", rests: "both", lean: 18, braced: limp, seconds: DROPS, rises: false, wears: BEATEN }),
    kneel("gesture-drop-to-knees-braced", { side: "left", rests: "both", lean: 20, braced, seconds: DROPS, rises: false, wears: BEATEN }),
  ];
}

/** The hips sink between bent knees, stay and come up again. */
function crouch(name: string, { low, knee, seconds: [descend, hold, ascend], flat }: {
  readonly low: IPose;
  readonly knee: readonly [number, number];
  readonly seconds: readonly [descend: number, hold: number, ascend: number];

  /** Whether the heels stay down. */
  readonly flat: boolean;
}): IStagedCase {
  return setCase(name, {
    positions: [{ ...low, name: "lowest", arrives: descend }, { ...low, name: "kept", arrives: hold }, { name: "stood", arrives: ascend, hips: {}, arms: HANGING }],
    contacts: SIDES.flatMap((side): readonly IContact[] => [
      footing(`${side}ToePads`, {}, { from: "begin", to: null, sets: null }),
      ...(flat ? [footing(`${side}Heel`, {}, { from: "begin", to: null, sets: null })] : [
        footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null }), footing(`${side}Heel`, {}, { from: "stood", to: null, sets: "kept" }),
      ]),
    ]),
    balanced: [{ bodies: ["a"], from: "begin", to: null }],
    also: SIDES.map((side) => legSeen.bent(side, "set/lowest", ...knee)),
  });
}

/** One foot steps back and its knee comes to the ground. The other knee may follow, and the hips may go back over the heels. */
function kneel(name: string, { side, rests, lean, braced, seconds, rises, wears }: IKneel): IStagedCase {
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const out: number = outward(side);
  const arms = [lean, 5] as const;
  const over = { hips: { x: -0.07 * out }, arms: HANGING } as const;
  const apart = { hips: { y: -0.12, z: -0.36 }, arms: HANGING } as const;
  const swing: IPose = { hips: { ...over.hips, y: -0.03, z: -0.05 }, arms: HANGING, feet: [footRaised(side, { y: 0.06, z: -BACK / 2 })] };
  const down: IPose = { hips: { y: -0.44, z: KNEE }, arms: HANGING };
  const leaning = (y: number, z: number): IPose => ({ hips: { y, z }, chest: { z: z + 0.28 * Math.sin((lean * Math.PI) / 180) }, arms });
  const last: IPose = {
    ...(rests === "one" ? down : rests === "both" ? leaning(-0.45, -0.47) : leaning(-0.54, -0.65)),
    // The arm of the knee that is down is too short for its upright thigh, unless the trunk leans.
    ...(!braced ? {} : rests === "one" ? laid([other], 0) : laid(SIDES, 0.1)),
  };
  // The weight goes over the first knee while the other foot leaves the ground.
  const shifting: IPose = { hips: { x: 0.07 * out, y: -0.45, z: -0.47 }, arms };
  const { step, lower, settle, hold } = seconds;
  const ends: string = hold === 0 ? "settled" : "kept";
  const stood = (foot: AutoMovieHumanSide, span: Pick<IContact, "from" | "to" | "sets">): readonly IContact[] => [footing(`${foot}Heel`, {}, span), footing(`${foot}ToePads`, {}, span)];
  const knelt = (leg: AutoMovieHumanSide, from: string, sets: string, toes: string): readonly IContact[] => [
    { ...footing(`${leg}ToePads`, { z: -BACK }, { from: toes, to: rises ? "up" : null, sets: null }), hold: TUCKED },
    { a: shifted(onPart("ground", "top"), { x: 0.09 * outward(leg), z: KNEE }), b: onPart("a", `${leg}Knee`), hold: tilted(35), from, to: rises ? ends : null, sets },
  ];
  return setCase(name, {
    positions: [
      { ...over, name: "load", arrives: LOAD }, { ...swing, name: "out", arrives: step / 2 }, { ...apart, name: "back", arrives: step / 2 }, { ...down, name: "down", arrives: lower },
      ...(rests === "one" ? [] : [
        { ...shifting, name: "shifts", arrives: FOLLOWS }, { ...shifting, name: "passes", arrives: FOLLOWS, feet: [footRaised(other, { y: 0.15, z: -BACK / 2 })] },
        { ...leaning(-0.45, -0.47), name: "second", arrives: FOLLOWS },
      ]),
      { ...last, name: "settled", arrives: settle }, ...(hold === 0 ? [] : [{ ...last, name: "kept", arrives: hold }]),
      ...(!rises ? [] : [
        { ...apart, name: "up", arrives: lower }, { ...swing, name: "returns", arrives: step / 2 }, { ...over, name: "home", arrives: step / 2 },
        { name: "rest", arrives: 0.4, hips: {}, arms: HANGING },
      ]),
    ],
    contacts: [
      ...stood(side, { from: "begin", to: "load", sets: null }), ...knelt(side, "down", "back", "back"), ...(rises ? stood(side, { from: "home", to: null, sets: null }) : []),
      ...stood(other, { from: "begin", to: rests === "one" ? null : "shifts", sets: null }), ...(rests === "one" ? [] : knelt(other, "second", "shifts", "second")),
    ],
    balanced: [
      { bodies: ["a"], from: "begin", to: "load" }, { bodies: ["a"], from: "down", to: rests === "one" ? ends : "shifts" },
      ...(rests === "one" ? [] : [{ bodies: ["a"], from: "second", to: null }] as const), ...(rises ? [{ bodies: ["a"], from: "home", to: null }] as const : []),
    ],
    also: [
      // The other foot stands before its knee.
      legSeen.levelThigh(other, "set/down", 15), ...(rests === "heels" ? SIDES.map((leg) => legSeen.bent(leg, "set/settled", ...DEEP)) : []),
      ...(wears === undefined ? [] : [playRows("wears", setCase.BEGIN + LOAD + step + lower, [[0, still(wears)], [3 * FOLLOWS + settle, wears], [hold, wears]])]),
    ],
  });
}

/** A kneel. */
interface IKneel {
  /** The knee that comes down first. */
  readonly side: AutoMovieHumanSide;

  /** On one knee, upright on both, or back over the heels. */
  readonly rests: "one" | "both" | "heels";

  /** Degrees by which the trunk leans ahead on both knees. */
  readonly lean: number;

  /** Whether the hands lie on the thighs. Else they hang. */
  readonly braced: boolean;

  /** Seconds of the step back, down to the first knee, until the body has settled, and of the rest there. */
  readonly seconds: Readonly<Record<"step" | "lower" | "settle" | "hold", number>>;

  /** Whether the body stands up again. */
  readonly rises: boolean;

  /** What comes as the body settles, and stays. */
  readonly wears?: playRows.IShown;
}

/** Palms on the front of their thighs, some metres nearer to the hip than the middle. */
function laid(sides: readonly AutoMovieHumanSide[], higher: number): Pick<setCase.IPosition, "hands" | "meets"> {
  return {
    hands: Object.fromEntries(sides.map((side) => [side, { fingers: FINGERS.eased }])),
    meets: sides.map((side) => [`${side}Palm`, facing(shifted(onPart("a", `${side}ThighFront`), { z: higher })), tilted(45)] as const),
  };
}

function outward(side: AutoMovieHumanSide): number {
  return side === "left" ? 1 : -1;
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const HANGING = [0, 5] as const;

/** Degrees of a knee that is folded as far as it goes. A deep squat needs 140, and this joint ends at 139.8. */
const DEEP = [139, 140] as const;

/** Seconds of the first shift of the weight, and of each of the three beats in which the second knee follows. */
const LOAD: number = 0.3;
const FOLLOWS: number = 0.2;
const DROPS: IKneel["seconds"] = { step: 0.3, lower: 0.35, settle: 0.4, hold: 1.2 };
const BEATEN: playRows.IShown = { "head.flexion": 25, ...FACES.defeated };

/** Metres by which a foot steps back, and where the knees come to the ground. */
const BACK: number = 0.88;
const KNEE: number = -0.37;

/** The pads of the toes stay while the foot stands up over them. */
const ZERO = { type: "held", value: 0 } as const;
const TUCKED: IAutoMovieDirections = {
  x: ZERO, y: ZERO, z: ZERO, turnX: { type: "open" }, turnY: { type: "bounded", least: -15, most: 15 }, turnZ: { type: "bounded", least: -10, most: 10 },
};
