import type { AutoMovieHumanSide } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { onPart } from "../../../internal/statement/onPart";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { floorWay } from "./floorWay";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { onSides } from "./onSides";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";
import { tilted } from "../../../internal/whole-body/tilted";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IPose = Omit<setCase.IPosition, "name" | "arrives">;
type ISeen = NonNullable<setCase.ISet["also"]>;

/**
 * Stretches, each held for three seconds between the moments `posed` and `released`. First those on
 * the feet, then those on the ground.
 *
 * All metres, degrees and seconds are chosen for the grown person of the cases.
 */
export function stretchCases(): readonly IStagedCase[] {
  return [neckSide(), overheadSide(), crossBody(), calf(), quadriceps(), triangle(), seatedFold(), ...SIDES.flatMap((side) => [hurdler(side), pnfHamstring(side)])];
}

/** The head goes down toward one shoulder. */
function neckSide(): IStagedCase {
  const pose: IPose = { ...STANDS, feet: [floorWay.raised("crown", { x: -0.12, y: 1.73 }), floorWay.raised("chin", { x: -0.03 })] };
  return standing("neckSide", pose, 0.6, [
    seen.moved("crown", "set/still", HELD, { most: -0.06 }, seen.LEFT), seen.leans("neck", "crown", seen.UP, HELD, { least: 15, most: 45 }), seen.moved("chest", "set/still", HELD, { most: 0.03 }),
  ]);
}

/** One arm goes up beside the head, and the trunk bends away from it. */
function overheadSide(): IStagedCase {
  const pose: IPose = {
    hips: { x: -0.04 }, chest: { x: 0.05 }, arms: LOOSE, hands: { left: { fingers: FINGERS.eased }, right: { fingers: FINGERS.flat, at: { out: 0.02, up: 0.74, ahead: 0.05, fingers: { x: -0.3, y: 1, z: 0 }, palm: { x: -1, y: -0.3, z: 0 } } } },
  };
  return standing("overheadSide", pose, 0.8, [
    seen.past("rightPalm", "crown", seen.UP, HELD, { least: 0.05 }), seen.bent("rightLowerArm", HELD, -2, 30), seen.leans("hips", "neck", seen.UP, HELD, { least: 8, most: 30 }), seen.past("neck", "hips", seen.LEFT, HELD, { least: 0.05 }),
    seen.moved("leftPalm", "set/still", HELD, { most: -0.01 }, seen.UP),
  ]);
}

/** One arm lies across the chest, and the other hand draws it in at the elbow. */
function crossBody(): IStagedCase {
  const pose: IPose = {
    hips: {}, arms: LOOSE, hands: { left: { fingers: FINGERS.eased }, right: { fingers: FINGERS.flat, at: { out: -0.32, up: 0.2, ahead: 0.21, fingers: { x: -1, y: 0, z: 0.1 }, palm: { x: 0, y: 0, z: -1 } } } },
  };
  return standing("crossBody", pose, 0.9, [seen.past("rightPalm", "leftUpperArm", seen.LEFT, HELD, { least: 0.02 }), seen.past("rightPalm", "leftUpperArm", seen.UP, HELD, { least: -0.12, most: 0.12 })], [
    { a: onPart("a", "rightElbow"), b: onPart("a", "leftPalm"), hold: tilted(60), from: "posed", to: "released", sets: "still" },
  ]);
}

/**
 * One foot steps back and its leg stays straight, while the front knee bends over its foot. The
 * ankle gives 13 degrees alone, so the rear heel stands 3 cm over the ground.
 */
function calf(): IStagedCase {
  const over: IPose = { hips: { y: -0.02, z: -0.1 }, arms: LOOSE };
  const pose: IPose = { hips: { y: -0.045, z: -0.084 }, chest: { z: -0.03 }, arms: LOOSE };
  return stepped("calf", { left: undefined, right: { z: -0.42 } }, over, pose, { from: "rightToePads", at: (span) => floorWay.tucked("right", -0.42, span) }, [
    seen.bent("rightLowerLeg", HELD, -2, 12), seen.bent("leftLowerLeg", HELD, 20, 55), seen.moved("hips", "set/still", HELD, { most: -0.04 }, seen.AHEAD), seen.past("rightHeel", onPart("ground", "top"), seen.UP, HELD, { least: -0.01, most: 0.045 }),
    seen.moved("rightToePads", "set/still", HELD, { most: -0.4 }, seen.AHEAD),
  ]);
}

/** On one leg, the hand of the other side holds its foot behind the body. */
function quadriceps(): IStagedCase {
  const over: IPose = { hips: { x: 0.08 }, arms: LOOSE };
  const pose: IPose = {
    hips: { x: 0.08, z: 0.02 }, chest: { x: 0.08, z: -0.01 }, arms: LOOSE, hands: { left: { fingers: FINGERS.eased }, right: { fingers: FINGERS.gripped } }, feet: [floorWay.raised("rightLowerLeg", { x: -0.01, y: 0.517, z: -0.055 }), floorWay.raised("rightFoot", { y: 0.885, z: -0.27 })],
  };
  return setCase("stretch-quadriceps", {
    positions: [
      { ...over, name: "shifts", arrives: 0.6 }, { ...over, feet: [footRaised("right", { y: 0.35, z: -0.32 })], name: "lifted", arrives: 0.5 }, { ...pose, name: "posed", arrives: 0.8 }, { ...pose, name: "released", arrives: 3 },
      { ...over, feet: [footRaised("right", { y: 0.35, z: -0.32 })], name: "lets", arrives: 0.6 }, { ...over, name: "landed", arrives: 0.5 }, { ...STANDS, name: "rest", arrives: 0.5 },
    ],
    contacts: [
      ...PARTS.flatMap((part) => [footing(`left${part}`, {}, { from: "begin", to: null, sets: null }), footing(`right${part}`, {}, { from: "begin", to: "shifts", sets: null }), footing(`right${part}`, {}, { from: "landed", to: null, sets: null })]),
      { a: onPart("a", "rightFootTop"), b: onPart("a", "rightPalm"), hold: tilted(60), from: "posed", to: "released", sets: "shifts" },
    ],
    balanced: ALWAYS, fingers: FINGERS.eased,
    also: [seen.bent("rightLowerLeg", HELD, 130, 180), seen.past("rightSole", onPart("ground", "top"), seen.UP, HELD, { least: 0.5 }), seen.bent("leftLowerLeg", HELD, -2, 15)],
  });
}

/** One foot far ahead on straight legs, the trunk folds sideways over it, with one hand down at its ankle and the other one up. */
function triangle(): IStagedCase {
  const over: IPose = { hips: null, feet: [floorWay.raised("hips", { x: 0, y: 0.86, z: 0.35 })], arms: LOOSE };
  // The chest opens to the left, so the shoulders stand over each other.
  const pose: IPose = {
    hips: null, chest: { z: 0.66 }, arms: LOOSE,
    hands: {
      left: { fingers: FINGERS.flat, at: { from: "world", out: 0.02, up: 1.8, ahead: 0.83, fingers: { x: 0, y: 1, z: 0 }, palm: { x: 1, y: 0, z: 0 } } }, right: { fingers: FINGERS.flat, at: { from: "world", out: 0, up: 0.3, ahead: 0.8, fingers: { x: 0, y: -1, z: 0 }, palm: { x: -1, y: 0, z: 0 } } },
    },
    feet: [floorWay.raised("hips", { x: 0, y: 0.855, z: 0.33 }), floorWay.chestUp(0.96), floorWay.raised("rightUpperArm", { y: 0.83 }), floorWay.raised("leftUpperArm", { y: 1.23 })],
  };
  return stepped("triangle", { left: { turn: 70 }, right: { z: 0.7 } }, over, pose, null, [
    ...SIDES.map((side) => seen.bent(`${side}LowerLeg`, HELD, -2, 12)), seen.past("leftPalm", "rightPalm", seen.UP, HELD, { least: 0.5 }), seen.past("leftUpperArm", "rightUpperArm", seen.UP, HELD, { least: 0.2 }), seen.past("rightUpperArm", "hips", seen.AHEAD, HELD, { least: 0.1 }),
    seen.moved("rightSole", "set/still", HELD, { least: 0.4 }, seen.AHEAD),
  ]);
}

/** On the seat with long legs, the trunk folds over them. */
function seatedFold(): IStagedCase {
  return folded("floor-stretch-seated-fold", SIDES, {}, []);
}

/** One leg lies long, the sole of the other one lies at its thigh with the knee out, and the trunk folds over the long one. */
function hurdler(side: AutoMovieHumanSide): IStagedCase {
  const [other, out]: readonly [AutoMovieHumanSide, 1 | -1] = side === "left" ? ["right", -1] : ["left", 1];
  return folded(`floor-stretch-hurdler-${side}`, [side], { feet: [floorWay.raised(`${other}LowerLeg`, { x: 0.42 * out, y: 0.1, z: -0.23 })] }, [
    seen.bent(`${other}LowerLeg`, HELD, 60, 145), seen.past(`${other}LowerLeg`, `${other}UpperLeg`, { x: out, y: 0, z: 0 }, HELD, { least: 0.15 }),
  ], [{ a: onPart("a", `${side}ThighInner`), b: onPart("a", `${other}Sole`), hold: { ...tilted(50), x: ALONG, y: ZERO, z: ALONG }, from: "long", to: null, sets: "seated" }]);
}

function folded(name: string, straight: readonly AutoMovieHumanSide[], more: Pick<IPose, "feet">, also: ISeen, contacts: readonly IContact[] = []): IStagedCase {
  const down: floorWay.IWay = floorWay.seated();
  const sits: IPose = { ...floorWay.sitting(), ...more };
  const over: IPose = {
    hips: { y: -0.82, z: -0.5 }, chest: { z: -0.23 }, arms: LOOSE, hands: onSides({ fingers: FINGERS.flat, at: { from: "world", out: 0.12, up: 0.16, ahead: 0.36, fingers: { x: 0, y: -0.15, z: 1 }, palm: { x: 0, y: -1, z: 0 } } }), feet: [floorWay.chestUp(0.28), ...(more.feet ?? [])],
  };
  return setCase(name, {
    positions: [...down.positions, { ...sits, name: "long", arrives: 0.9 }, { ...over, name: "posed", arrives: 1.5 }, { ...over, name: "released", arrives: 3 }, { ...sits, name: "upright", arrives: 1.5 }],
    contacts: [
      ...down.contacts, down.on("seat", null), ...straight.map((side) => footing(`${side}Heel`, { z: 0.35 }, { from: "long", to: null, sets: "seated" })), ...contacts,
      // The soles leave the ground as soon as the seat bears.
      ...SIDES.map((side) => down.on(`${side}ToePads`, "seated")),
    ],
    balanced: down.balanced, fingers: FINGERS.eased,
    also: [...straight.map((side) => seen.bent(`${side}LowerLeg`, HELD, -2, 12)), seen.past("neck", "hips", seen.AHEAD, HELD, { least: 0.25 }), seen.leans("hips", "neck", seen.UP, HELD, { least: 45, most: 80 }), ...also],
  });
}

/** On the back, a straight leg goes up, presses for a second against its hold, and then gives way farther. */
function pnfHamstring(side: AutoMovieHumanSide): IStagedCase {
  const down: floorWay.IWay = floorWay.supine();
  const raised = (degrees: number): IPose => {
    const angle: number = (degrees * Math.PI) / 180;
    return { ...floorWay.lying(), feet: [floorWay.chestUp(0.11), floorWay.raised(`${side}Foot`, { y: 0.11 + 0.86 * Math.sin(angle), z: -0.5 + 0.86 * Math.cos(angle) })] };
  };
  const [first, second]: readonly [IPose, IPose] = [raised(60), raised(75)];
  return setCase(`floor-stretch-pnf-hamstring-${side}`, {
    positions: [
      ...down.positions, { ...first, name: "reached", arrives: 1.5 }, { ...first, name: "contracts", arrives: 0.5 }, { ...first, name: "relaxes", arrives: 1 }, { ...second, name: "deeper", arrives: 1 }, { ...second, name: "released", arrives: 1.5 },
      { ...floorWay.lying(), name: "lowered", arrives: 1.5 },
    ],
    contacts: [
      ...down.contacts, ...["seat", "lowerBack", "upperBack", "headBack"].map((part) => down.on(part, null)),
      ...SIDES.flatMap((leg) => PARTS.flatMap((part) => leg === side ? [down.on(`${leg}${part}`, "supine"), footing(`${leg}${part}`, {}, { from: "lowered", to: null, sets: "released" })] : [down.on(`${leg}${part}`, null)])),
    ],
    balanced: down.balanced,
    also: [
      ...["reached", "contracts", "relaxes"].map((when) => seen.bent(`${side}UpperLeg`, `set/${when}`, 53, 67)), ...["deeper", "released"].map((when) => seen.bent(`${side}UpperLeg`, `set/${when}`, 68, 82)),
      seen.bent(`${side}LowerLeg`, ["set/reached", "set/released"], -2, 12),
    ],
  });
}

/** A stretch on both feet that stay. */
function standing(kind: string, pose: IPose, enter: number, also: ISeen, contacts: readonly IContact[] = []): IStagedCase {
  return setCase(`stretch-${kind}`, {
    positions: [{ ...pose, name: "posed", arrives: enter }, { ...pose, name: "released", arrives: 3 }, { ...STANDS, name: "rest", arrives: 0.8 }],
    contacts: [...SIDES.flatMap((side) => PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null }))), ...contacts], balanced: ALWAYS, fingers: FINGERS.eased, also,
  });
}

/**
 * A stretch in a stride. The feet that step go back to where they stood.
 *
 * @param over The body between the steps and the stretch.
 * @param bears What of a foot stands in the stride, where it is not the whole sole.
 */
function stepped(
  kind: string, feet: { readonly left: stanceWay.IFoot | undefined; readonly right: stanceWay.IFoot }, over: IPose, pose: IPose,
  bears: { readonly from: string; readonly at: (span: Pick<IContact, "from" | "to" | "sets">) => IContact } | null, also: ISeen,
): IStagedCase {
  const { left, right } = feet;
  const way = stanceWay.into({ ...(left === undefined ? {} : { left }), right, first: left === undefined ? "right" : "left", pose: over });
  // The right foot comes back first, and the left one turns back after it.
  const back = { hips: { x: 0.07, y: -0.02 }, arms: LOOSE } as const;
  return setCase(`stretch-${kind}`, {
    positions: [
      ...way.positions, { ...pose, name: "posed", arrives: 1.1 }, { ...pose, name: "released", arrives: 3 }, { ...over, name: "rises", arrives: 1.1 },
      { ...back, feet: [footRaised("right", { y: 0.05, z: (right.z ?? 0) / 2 })], name: "stepsBack", arrives: 0.4 }, { ...back, name: "closed", arrives: 0.4 },
      ...(left === undefined ? [] : [{ hips: { x: -0.07, y: -0.02 }, arms: LOOSE, name: "shifts", arrives: 0.4 }, { hips: { x: -0.07, y: -0.02 }, arms: LOOSE, feet: [footRaised("left", { y: 0.04 })], name: "turnsBack", arrives: 0.25 }]),
      { ...STANDS, name: "rest", arrives: 0.4 },
    ],
    contacts: [
      ...way.contacts, ...way.on(left === undefined ? null : "shifts", ["left"]), ...(bears === null ? way.on("rises", ["right"]) : [bears.at({ from: "stance", to: "rises", sets: null })]),
      ...PARTS.map((part) => footing(`right${part}`, {}, { from: "closed", to: null, sets: null })), ...(left === undefined ? [] : PARTS.map((part) => footing(`left${part}`, {}, { from: "rest", to: null, sets: null }))),
    ],
    balanced: [...way.balanced, { bodies: ["a"], from: "stance", to: "rises" }, { bodies: ["a"], from: "closed", to: left === undefined ? null : "shifts" }], fingers: FINGERS.eased,
    also: [...also, seen.moved("rightSole", "set/still", "set/closed", { most: 0.03 })],
  });
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const PARTS = ["Heel", "ToePads"] as const;
const HELD = ["set/posed", "set/released"] as const;
const LOOSE = [0, 5] as const;
const STANDS: IPose = { hips: {}, arms: LOOSE };
const ALWAYS = [{ bodies: ["a"], from: "begin", to: null }] as const;
const ALONG = bounded(0.12);
