import type { AutoMovieBodySide } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { onPart } from "../../../internal/statement/onPart";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { ALWAYS } from "./ALWAYS";
import { AXES } from "./AXES";
import { GROUND_TOP } from "./GROUND_TOP";
import { handAt } from "./handAt";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen } from "./bodySeen";
import { floorWay } from "./floorWay";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { raisedAbout } from "./raisedAbout";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";
import { tilted } from "../../../internal/whole-body/tilted";
import { HANGING } from "../../../internal/whole-body/HANGING";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * Stretches, each held for three seconds between the moments `posed` and `released`. First those on
 * the feet, then those on the ground.
 *
 * All lengths, degrees and seconds are chosen.
 */
export function stretchCases(): readonly IStagedCase[] {
  return [neckSide(), overheadSide(), crossBody(), calf(), quadriceps(), triangle(), seatedFold(), ...SIDES.flatMap((side) => [hurdler(side), pnfHamstring(side)])];
}

/** The head goes down toward one shoulder. */
function neckSide(): IStagedCase {
  const pose: setCase.IPose = { ...setCase.STANDS, feet: [floorWay.raised("crown", limbs.legs({ x: -0.129, y: 1.86 })), floorWay.raised("chin", limbs.legs({ x: -0.032 }))] };
  return standing("neckSide", pose, 0.6, [
    bodySeen.moved("crown", "set/still", HELD, { most: limbs.leg(-0.065) }, AXES.left), bodySeen.leans("neck", "crown", AXES.up, HELD, { least: 15, most: 45 }), bodySeen.moved("chest", "set/still", HELD, { most: limbs.leg(0.032) }),
  ]);
}

/** One arm goes up beside the head, and the trunk bends away from it. */
function overheadSide(): IStagedCase {
  const pose: setCase.IPose = {
    hips: limbs.legs({ x: -0.043 }), chest: limbs.legs({ x: 0.054 }), arms: HANGING, hands: { left: { fingers: FINGERS.eased }, right: { fingers: FINGERS.flat, at: { ...limbs.reach(0.034, 1.276, 0.086), fingers: { x: -0.3, y: 1, z: 0 }, palm: { x: -1, y: -0.3, z: 0 } } } },
  };
  return standing("overheadSide", pose, 0.8, [
    bodySeen.past("rightPalm", "crown", AXES.up, HELD, { least: limbs.arm(0.087) }), bodySeen.bent("rightLowerArm", HELD, -2, 30), bodySeen.leans("hips", "neck", AXES.up, HELD, { least: 8, most: 30 }), bodySeen.past("neck", "hips", AXES.left, HELD, { least: limbs.leg(0.054) }),
    bodySeen.moved("leftPalm", "set/still", HELD, { most: limbs.arm(-0.018) }, AXES.up),
  ]);
}

/** One arm lies across the chest, and the other hand draws it in at the elbow. */
function crossBody(): IStagedCase {
  const pose: setCase.IPose = {
    ...setCase.STANDS, hands: { left: { fingers: FINGERS.eased }, right: { fingers: FINGERS.flat, at: { ...limbs.reach(-0.552, 0.345, 0.362), fingers: { x: -1, y: 0, z: 0.1 }, palm: AXES.back } } },
  };
  return standing("crossBody", pose, 0.9, [bodySeen.past("rightPalm", "leftUpperArm", AXES.left, HELD, { least: limbs.arm(0.035) }), bodySeen.past("rightPalm", "leftUpperArm", AXES.up, HELD, { least: limbs.arm(-0.206), most: limbs.arm(0.206) })], [
    { a: onPart("a", "rightElbow"), b: onPart("a", "leftPalm"), hold: tilted(60), from: "posed", to: "released", sets: "still" },
  ]);
}

/**
 * One foot steps back and its leg stays straight, while the front knee bends over its foot. The
 * ankle gives 13 degrees alone, so the rear heel stands 3 cm over the ground.
 */
function calf(): IStagedCase {
  const over: setCase.IPose = { hips: limbs.legs({ y: -0.022, z: -0.108 }), arms: HANGING };
  const pose: setCase.IPose = { hips: limbs.legs({ y: -0.048, z: -0.09 }), chest: limbs.legs({ z: -0.032 }), arms: HANGING };
  return stepped("calf", { left: undefined, right: { z: -0.452 } }, over, pose, { from: "rightToePads", at: (span) => floorWay.tucked("right", limbs.leg(-0.452), span) }, [
    bodySeen.bent("rightLowerLeg", HELD, -2, 12), bodySeen.bent("leftLowerLeg", HELD, 20, 55), bodySeen.moved("hips", "set/still", HELD, { most: limbs.leg(-0.044) }, AXES.ahead), bodySeen.past("rightHeel", GROUND_TOP, AXES.up, HELD, { least: limbs.leg(-0.01), most: limbs.leg(0.048) }),
    bodySeen.moved("rightToePads", "set/still", HELD, { most: limbs.leg(-0.431) }, AXES.ahead),
  ]);
}

/** On one leg, the hand of the other side holds its foot behind the body. */
function quadriceps(): IStagedCase {
  const over: setCase.IPose = { hips: limbs.legs({ x: 0.086 }), arms: HANGING };
  const pose: setCase.IPose = {
    hips: limbs.legs({ x: 0.086, z: 0.022 }), chest: limbs.legs({ x: 0.086, z: -0.011 }), arms: HANGING, hands: { left: { fingers: FINGERS.eased }, right: { fingers: FINGERS.rounded } }, feet: [floorWay.raised("rightLowerLeg", limbs.legs({ x: -0.011, y: 0.556, z: -0.059 })), floorWay.raised("rightFoot", limbs.legs({ y: 0.952, z: -0.29 }))],
  };
  return setCase("stretch-quadriceps", {
    positions: [
      { ...over, name: "shifts", arrives: 0.6 }, { ...over, feet: [footRaised("right", limbs.legs({ y: 0.376, z: -0.344 }))], name: "lifted", arrives: 0.5 }, { ...pose, name: "posed", arrives: 0.8 }, { ...pose, name: "released", arrives: 3 },
      { ...over, feet: [footRaised("right", limbs.legs({ y: 0.376, z: -0.344 }))], name: "lets", arrives: 0.6 }, { ...over, name: "landed", arrives: 0.5 }, { ...setCase.STANDS, name: "rest", arrives: 0.5 },
    ],
    contacts: [
      ...FOOT_PARTS.flatMap((part) => [footing(`left${part}`, {}, { from: "begin", to: null, sets: null }), footing(`right${part}`, {}, { from: "begin", to: "shifts", sets: null }), footing(`right${part}`, {}, { from: "landed", to: null, sets: null })]),
      { a: onPart("a", "rightFootTop"), b: onPart("a", "rightPalm"), hold: tilted(60), from: "posed", to: "released", sets: "shifts" },
    ],
    balanced: ALWAYS, fingers: FINGERS.eased,
    also: [bodySeen.bent("rightLowerLeg", HELD, 130, 180), bodySeen.past("rightSole", GROUND_TOP, AXES.up, HELD, { least: limbs.leg(0.538) }), bodySeen.bent("leftLowerLeg", HELD, -2, 15)],
  });
}

/** One foot far ahead on straight legs, the trunk folds sideways over it, with one hand down at its ankle and the other one up. */
function triangle(): IStagedCase {
  const over: setCase.IPose = { hips: null, feet: [floorWay.raised("hips", limbs.legs({ x: 0, y: 0.925, z: 0.376 }))], arms: HANGING };
  // The chest opens to the left, so the shoulders stand over each other.
  const pose: setCase.IPose = {
    hips: null, chest: limbs.legs({ z: 0.71 }), arms: HANGING,
    hands: {
      left: { fingers: FINGERS.flat, at: { from: "world", out: limbs.leg(0.022), up: limbs.leg(1.935), ahead: limbs.leg(0.892), fingers: AXES.up, palm: handAt.OUTWARD } }, right: { fingers: FINGERS.flat, at: { from: "world", out: 0, up: limbs.leg(0.323), ahead: limbs.leg(0.86), fingers: AXES.down, palm: handAt.INWARD } },
    },
    feet: [floorWay.raised("hips", limbs.legs({ x: 0, y: 0.919, z: 0.355 })), floorWay.chestUp(limbs.leg(1.032)), floorWay.raised("rightUpperArm", limbs.legs({ y: 0.892 })), floorWay.raised("leftUpperArm", limbs.legs({ y: 1.323 }))],
  };
  return stepped("triangle", { left: { turn: 70 }, right: { z: 0.753 } }, over, pose, null, [
    ...SIDES.map((side) => bodySeen.bent(`${side}LowerLeg`, HELD, -2, 12)), bodySeen.past("leftPalm", "rightPalm", AXES.up, HELD, { least: limbs.arm(0.863) }), bodySeen.past("leftUpperArm", "rightUpperArm", AXES.up, HELD, { least: limbs.leg(0.216) }), bodySeen.past("rightUpperArm", "hips", AXES.ahead, HELD, { least: limbs.leg(0.108) }),
    bodySeen.moved("rightSole", "set/still", HELD, { least: limbs.leg(0.431) }, AXES.ahead),
  ]);
}

/** On the seat with long legs, the trunk folds over them. */
function seatedFold(): IStagedCase {
  return folded("floor-stretch-seated-fold", SIDES, {}, []);
}

/** One leg lies long, the sole of the other one lies at its thigh with the knee out, and the trunk folds over the long one. */
function hurdler(side: AutoMovieBodySide): IStagedCase {
  const [other, out]: readonly [AutoMovieBodySide, 1 | -1] = side === "left" ? ["right", -1] : ["left", 1];
  return folded(`floor-stretch-hurdler-${side}`, [side], { feet: [floorWay.raised(`${other}LowerLeg`, limbs.legs({ x: 0.452 * out, y: 0.108, z: -0.247 }))] }, [
    bodySeen.bent(`${other}LowerLeg`, HELD, 60, 145), bodySeen.past(`${other}LowerLeg`, `${other}UpperLeg`, AXES[other], HELD, { least: limbs.leg(0.162) }),
  ], [{ a: onPart("a", `${side}ThighInner`), b: onPart("a", `${other}Sole`), hold: { ...tilted(50), x: ALONG, y: ZERO, z: ALONG }, from: "long", to: null, sets: "seated" }]);
}

function folded(name: string, straight: readonly AutoMovieBodySide[], more: Pick<setCase.IPose, "feet">, also: setCase.ISeen, contacts: readonly IContact[] = []): IStagedCase {
  const down: floorWay.IWay = floorWay.seated();
  const sits: setCase.IPose = { ...floorWay.sitting(), ...more };
  const over: setCase.IPose = {
    hips: limbs.legs({ y: -0.882, z: -0.538 }), chest: limbs.legs({ z: -0.247 }), arms: HANGING, hands: onSides({ fingers: FINGERS.flat, at: { from: "world", out: limbs.leg(0.129), up: limbs.leg(0.172), ahead: limbs.leg(0.387), fingers: { x: 0, y: -0.15, z: 1 }, palm: AXES.down } }), feet: [floorWay.chestUp(limbs.leg(0.301)), ...(more.feet ?? [])],
  };
  return setCase(name, {
    positions: [...down.positions, { ...sits, name: "long", arrives: 0.9 }, { ...over, name: "posed", arrives: 1.5 }, { ...over, name: "released", arrives: 3 }, { ...sits, name: "upright", arrives: 1.5 }],
    contacts: [
      ...down.contacts, down.on("seat", null), ...straight.map((side) => footing(`${side}Heel`, limbs.legs({ z: 0.376 }), { from: "long", to: null, sets: "seated" })), ...contacts,
      // The soles leave the ground as soon as the seat bears.
      ...SIDES.map((side) => down.on(`${side}ToePads`, "seated")),
    ],
    balanced: down.balanced, fingers: FINGERS.eased,
    also: [...straight.map((side) => bodySeen.bent(`${side}LowerLeg`, HELD, -2, 12)), bodySeen.past("neck", "hips", AXES.ahead, HELD, { least: limbs.leg(0.269) }), bodySeen.leans("hips", "neck", AXES.up, HELD, { least: 45, most: 80 }), ...also],
  });
}

/** On the back, a straight leg goes up, presses for a second against its hold, and then gives way farther. */
function pnfHamstring(side: AutoMovieBodySide): IStagedCase {
  const down: floorWay.IWay = floorWay.supine();
  const raised = (degrees: number): setCase.IPose => ({ ...floorWay.lying(), feet: [floorWay.chestUp(limbs.leg(0.118)), raisedAbout(`${side}Foot`, limbs.legs({ y: 0.118, z: -0.538 }), limbs.leg(0.925), degrees)] });
  const [first, second]: readonly [setCase.IPose, setCase.IPose] = [raised(60), raised(75)];
  return setCase(`floor-stretch-pnf-hamstring-${side}`, {
    positions: [
      ...down.positions, { ...first, name: "reached", arrives: 1.5 }, { ...first, name: "contracts", arrives: 0.5 }, { ...first, name: "relaxes", arrives: 1 }, { ...second, name: "deeper", arrives: 1 }, { ...second, name: "released", arrives: 1.5 },
      { ...floorWay.lying(), name: "lowered", arrives: 1.5 },
    ],
    contacts: [
      ...down.contacts, ...["seat", "lowerBack", "upperBack", "headBack"].map((part) => down.on(part, null)),
      ...SIDES.flatMap((leg) => FOOT_PARTS.flatMap((part) => leg === side ? [down.on(`${leg}${part}`, "supine"), footing(`${leg}${part}`, {}, { from: "lowered", to: null, sets: "released" })] : [down.on(`${leg}${part}`, null)])),
    ],
    balanced: down.balanced,
    also: [
      ...["reached", "contracts", "relaxes"].map((when) => bodySeen.bent(`${side}UpperLeg`, `set/${when}`, 53, 67)), ...["deeper", "released"].map((when) => bodySeen.bent(`${side}UpperLeg`, `set/${when}`, 68, 82)),
      bodySeen.bent(`${side}LowerLeg`, ["set/reached", "set/released"], -2, 12),
    ],
  });
}

/** A stretch on both feet that stay. */
function standing(kind: string, pose: setCase.IPose, enter: number, also: setCase.ISeen, contacts: readonly IContact[] = []): IStagedCase {
  return setCase(`stretch-${kind}`, {
    positions: [{ ...pose, name: "posed", arrives: enter }, { ...pose, name: "released", arrives: 3 }, { ...setCase.STANDS, name: "rest", arrives: 0.8 }],
    contacts: [...SIDES.flatMap((side) => FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null }))), ...contacts], balanced: ALWAYS, fingers: FINGERS.eased, also,
  });
}

/**
 * A stretch in a stride, counted in legs. The feet that step go back to where they stood.
 *
 * @param over The body between the steps and the stretch.
 * @param bears What of a foot stands in the stride, where it is not the whole sole.
 */
function stepped(
  kind: string, feet: { readonly left: stanceWay.IFoot | undefined; readonly right: stanceWay.IFoot }, over: setCase.IPose, pose: setCase.IPose,
  bears: { readonly from: string; readonly at: (span: Pick<IContact, "from" | "to" | "sets">) => IContact } | null, also: setCase.ISeen,
): IStagedCase {
  const { left, right } = feet;
  const way = stanceWay.into({ by: limbs.legOf("a"), ...(left === undefined ? {} : { left }), right, first: left === undefined ? "right" : "left", pose: over });
  // The right foot comes back first, and the left one turns back after it.
  const back = { hips: limbs.legs({ x: 0.075, y: -0.022 }), arms: HANGING } as const;
  return setCase(`stretch-${kind}`, {
    positions: [
      ...way.positions, { ...pose, name: "posed", arrives: 1.1 }, { ...pose, name: "released", arrives: 3 }, { ...over, name: "rises", arrives: 1.1 },
      { ...back, feet: [footRaised("right", limbs.legs({ y: 0.054, z: (right.z ?? 0) / 2 }))], name: "stepsBack", arrives: 0.4 }, { ...back, name: "closed", arrives: 0.4 },
      ...(left === undefined ? [] : [{ hips: limbs.legs({ x: -0.075, y: -0.022 }), arms: HANGING, name: "shifts", arrives: 0.4 }, { hips: limbs.legs({ x: -0.075, y: -0.022 }), arms: HANGING, feet: [footRaised("left", limbs.legs({ y: 0.043 }))], name: "turnsBack", arrives: 0.25 }]),
      { ...setCase.STANDS, name: "rest", arrives: 0.4 },
    ],
    contacts: [
      ...way.contacts, ...way.on(left === undefined ? null : "shifts", ["left"]), ...(bears === null ? way.on("rises", ["right"]) : [bears.at({ from: "stance", to: "rises", sets: null })]),
      ...FOOT_PARTS.map((part) => footing(`right${part}`, {}, { from: "closed", to: null, sets: null })), ...(left === undefined ? [] : FOOT_PARTS.map((part) => footing(`left${part}`, {}, { from: "rest", to: null, sets: null }))),
    ],
    balanced: [...(way.balanced ?? []), { bodies: ["a"], from: "stance", to: "rises" }, { bodies: ["a"], from: "closed", to: left === undefined ? null : "shifts" }], fingers: FINGERS.eased,
    also: [...also, bodySeen.moved("rightSole", "set/still", "set/closed", { most: limbs.leg(0.032) })],
  });
}

const HELD = ["set/posed", "set/released"] as const;
const ALONG = bounded(0.12);
