import { AutoMovieArchetypeExerciseBall } from "@automovie/archetypes";
import type { AutoMovieBodySide } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { ballGrip } from "./ballGrip";
import { barLift as lift } from "./barLift";
import { bodySeen as seen } from "./bodySeen";
import { floorWay } from "./floorWay";
import { footing } from "./footing";
import type { handAt } from "./handAt";
import { limbs } from "./limbs";
import type { sized } from "../../../internal/whole-body/sized";
import { metBy } from "./metBy";
import { onSides } from "./onSides";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";
import { walkCase } from "./walkCase";
import { weightHeld as weight } from "./weightHeld";
import { withThings } from "./withThings";
import { HANGING } from "../../../internal/whole-body/HANGING";

type IPosition = setCase.IPosition;
type IPose = Omit<IPosition, "name" | "arrives">;

/**
 * Weights that are carried, thrown down and lifted from the ground to a stand.
 *
 * All lengths, degrees and seconds are chosen.
 */
export function loadedCases(): readonly IStagedCase[] {
  return [farmersCarry(5), farmersCarry(15), slam("loaded-medicine-ball-slam", 1), slam("loaded-medicine-ball-slam-dead", 0), ...SIDES.map(turkishGetUp)];
}

/** Three metres with 20 kg in each hand, whose arms hang out by some degrees. */
function farmersCarry(aside: number): IStagedCase {
  const [sin, cos] = [Math.sin((aside * Math.PI) / 180), Math.cos((aside * Math.PI) / 180)];
  const hangs: handAt.IPlace = { ...limbs.reach(0.345 + 0.983 * sin, 0.345 - 0.983 * cos, 0.034), fingers: { x: sin, y: -cos, z: 0 }, palm: { x: -cos, y: -sin, z: 0 } };
  const steps: number = 6;
  const style: walkCase.IStyle = { step: 0.6, seconds: 0.6, steps, shared: 0.28, lowers: -0.059, bobs: 0.016, hands: () => ({ fingers: FINGERS.gripped, at: hangs }) };
  const name: string = `loaded-farmers-carry-${aside}`;
  return withThings(name, walkCase(name, style), () => SIDES.map((side) => weight.dumbbell(side, 20)), () => [
    ...SIDES.map(weight.inHand), seen.moved("hips", "walk/still", "walk/settled", { least: (steps - 1) * style.step - 0.08, most: (steps - 1) * style.step + 0.08 }, AXES.ahead),
    ...["walk/land3", "walk/settled"].flatMap((when) => [
      seen.leans("hips", "neck", AXES.up, when, { most: 15 }),
      ...SIDES.flatMap((side) => [seen.leans(`${side}Hand`, `${side}UpperArm`, AXES.up, when, { most: aside + 10 }), seen.bent(`${side}LowerArm`, when, -2, 25), seen.past(onPart(side, "grip"), onPart("ground", "top"), AXES.up, when, { least: limbs.metre(0.4) })]),
    ]),
  ]);
}

/**
 * The ball goes from the ground over the head and is thrown down before the feet. What rises again
 * is caught for the next throw, and what does not stays there.
 */
function slam(name: string, rises: 0 | 1): IStagedCase {
  const counts: readonly number[] = rises === 1 ? [1, 2] : [1];
  const way = stanceWay.into({ by: limbs.legOf("a"), left: { x: 0.108 }, right: { x: -0.108 }, pose: { hips: {}, arms: HANGING } });
  const holding = (y: number, z: number, pose: Omit<IPose, "arms" | "hands">): IPose => ({ ...pose, arms: HANGING, hands: CUPPED, feet: [ballAt(limbs.metre(y), limbs.metre(z))] });
  const onGround = (pose: Omit<IPose, "arms" | "hands">): IPose => ({ ...holding(RADIUS, AWAY, pose), feet: [ballAt(RADIUS, AWAY)] });
  const low: IPose = onGround({ hips: limbs.legs({ y: -0.43, z: -0.355 }), chest: limbs.legs({ z: -0.054 }) });
  const free: Omit<IPose, "hips"> = { arms: [70, 25], hands: onSides({ fingers: FINGERS.cupped, at: { from: "world", out: 0.16, up: 0.62, ahead: AWAY, fingers: { x: 0, y: -0.7, z: 0.7 }, palm: { x: -0.5, y: -0.8, z: 0 } } }) };
  const moves: readonly IPosition[] = counts.flatMap((n): readonly IPosition[] => [
    ...(n === 1 ? [{ ...low, name: "rest1", arrives: 0.3 }] : []),
    { ...holding(2.02, -0.12, { hips: limbs.legs({ y: 0.065, z: 0.032 }), chest: limbs.legs({ z: -0.022 }) }), name: `overhead${n}`, arrives: 0.8 }, { ...holding(1.45, 0.42, { hips: limbs.legs({ y: -0.054, z: -0.086 }), chest: limbs.legs({ z: 0.065 }) }), name: `driven${n}`, arrives: 0.2 },
    { ...holding(0.62, 0.38, { hips: limbs.legs({ y: -0.29, z: -0.301 }), chest: limbs.metres({ z: 0 }) }), name: `thrown${n}`, arrives: 0.2 }, { ...free, hips: limbs.legs({ y: -0.323, z: -0.323 }), chest: limbs.metres({ z: 0 }), name: `follows${n}`, arrives: 0.12 },
    // Thrown at about 5 m/s, it is at the top of its way back at this time and height.
    ...(rises === 1 ? [{ ...holding(1.1, AWAY, { hips: limbs.legs({ y: -0.086, z: -0.097 }), chest: limbs.legs({ z: 0.022 }) }), name: `top${n}`, arrives: 0.42 }, { ...holding(1.02, 0.34, { hips: limbs.legs({ y: -0.086, z: -0.097 }), chest: limbs.legs({ z: 0.022 }) }), name: `held${n}`, arrives: 0.4 }]
      : [{ hips: {}, arms: HANGING, hands: onSides({ fingers: FINGERS.eased }), name: `top${n}`, arrives: 1 }]),
  ]);
  const holds = (from: string, to: string | null, sets: string) => SIDES.map((side) => ballGrip.touch(side, { on: onPart("ball", "grip"), radius: RADIUS }, { from, to, sets }));
  return setCase(name, {
    positions: [...way.positions, { ...low, hands: onSides({ fingers: FINGERS.cupped }), feet: [], name: "bends", arrives: 1 }, { ...low, name: "grips", arrives: 0.4 }, ...moves, { hips: {}, arms: HANGING, ...(rises === 1 ? { hands: CUPPED, feet: [ballAt(limbs.metre(1.1), limbs.metre(0.32))] } : {}), name: "relax", arrives: 0.9 }],
    contacts: [
      ...way.contacts,
      // The heels come up as the ball is over the head.
      ...SIDES.flatMap((side) => [
        stanceWay.stays(`${side}ToePads`, { from: side === "right" ? "set0" : "stance", to: null, sets: null }),
        ...counts.map((n) => stanceWay.stays(`${side}Heel`, { from: n === 1 ? (side === "right" ? "set0" : "stance") : `thrown${n - 1}`, to: n === 1 ? "rest1" : `held${n - 1}`, sets: null })), stanceWay.stays(`${side}Heel`, { from: `thrown${counts.length}`, to: null, sets: null }),
      ]),
      ...holds("bends", "thrown1", "stance"), ...(rises === 1 ? [...holds("top1", "thrown2", "follows1"), ...holds("top2", null, "follows2")] : []),
    ],
    balanced: [...way.balanced, { bodies: ["a"], from: "stance", to: "grips" }],
    beside: () => [placeModel({ declaration: AutoMovieArchetypeExerciseBall.create({ location: here(), id: "ball", fill: "solid", diameter: 2 * RADIUS, mass: 4, material: "rubber", rebound: { drop: 1.8, rise: rises } }), at: { x: 0, y: 0, z: AWAY } })],
    also: [
      metBy(["ball"], ["ground"], { type: "solid", rebound: rises === 1 ? 0.745 : 0 }), ...counts.flatMap((n) => [
        seen.past(onPart("ball", "grip"), "crown", AXES.up, `set/overhead${n}`, { least: 0 }), seen.past("crown", onPart("ball", "grip"), AXES.ahead, `set/overhead${n}`, { least: 0 }), seen.moved("hips", `set/overhead${n}`, `set/thrown${n}`, { least: limbs.leg(-0.645), most: limbs.leg(-0.108) }, AXES.up),
        ...SIDES.flatMap((side) => [seen.past(`${side}Heel`, onPart("ground", "top"), AXES.up, `set/overhead${n}`, { least: limbs.leg(0.033) }), seen.bent(`${side}LowerLeg`, `set/thrown${n}`, 35, 85), seen.bent(`${side}LowerLeg`, `set/overhead${n}`, -5, 15)]),
        ...(rises === 1 ? SIDES.map((side) => seen.apart(`${side}Palm`, onPart("ball", "grip"), `set/top${n}`, { least: RADIUS - 0.02, most: RADIUS + 0.03 }))
          : [seen.past(onPart("ball", "grip"), onPart("ground", "top"), AXES.up, "set/relax", { least: RADIUS - 0.03, most: RADIUS + 0.05 }), seen.leans("hips", "neck", AXES.up, "set/relax", { most: 15 })]),
      ]),
    ],
  });
}

/**
 * From the back up to a stand and down again, with a weight on a straight arm over the shoulder all
 * the time: onto the free hand, the hips up, the free leg under the body to its knee, the hand away,
 * and up on both feet.
 */
function turkishGetUp(side: AutoMovieBodySide): IStagedCase {
  const [o, free]: readonly [number, AutoMovieBodySide] = side === "left" ? [1, "right"] : [-1, "left"];
  const down = floorWay.supine();
  /** The weight over the shoulder, which is at a place of the world, and the free hand. */
  const under = (own: number, y: number, ahead: number, other?: handAt.IPlace): Pick<IPose, "arms" | "hands"> => ({
    arms: HANGING, hands: {
      [side]: { fingers: FINGERS.gripped, at: { from: "world", out: own, up: y + 0.565, ahead, fingers: AXES.up, palm: { x: -1, y: 0, z: 0 } } }, [free]: other === undefined ? { fingers: FINGERS.flat } : { fingers: FINGERS.flat, at: other },
    },
  });
  const beside: handAt.IPlace = { ...limbs.reach(0.776, -0.517, 0), fingers: { x: 0.6, y: -0.8, z: 0 }, palm: AXES.ahead };
  const hangs: handAt.IPlace = { ...limbs.reach(0.448, -0.621, 0.034), fingers: { x: 0.1, y: -1, z: 0 }, palm: { x: -1, y: 0, z: 0 } };
  const lies: IPose = { hips: floorWay.lying().hips, chest: floorWay.lying().chest, ...under(0.2, 0.14, -1.01, beside), feet: [floorWay.chestUp(limbs.leg(0.129))] };
  const propped: IPose = { hips: limbs.legs({ y: -0.86, z: -0.538 }), chest: limbs.legs({ x: -0.075 * o, z: -0.753 }), ...under(0.1, 0.55, -0.78), feet: [floorWay.chestUp(limbs.leg(0.43))] };
  const bridged: IPose = { hips: limbs.legs({ x: -0.054 * o, y: -0.516, z: -0.452 }), chest: limbs.legs({ x: -0.172 * o, z: -0.667 }), ...under(-0.02, 0.86, -0.7), feet: [floorWay.chestUp(limbs.leg(0.71))] };
  const knelt: IPose = { hips: limbs.legs({ x: -0.086 * o, y: -0.495, z: -0.452 }), chest: limbs.legs({ x: -0.237 * o, z: -0.591 }), ...under(-0.06, 0.92, -0.6), feet: [floorWay.chestUp(limbs.leg(0.774))] };
  const rose: IPose = { hips: limbs.legs({ y: -0.484, z: -0.452 }), ...under(0.2, 0.98, -0.42, hangs) };
  const tops: IPose = { hips: {}, ...under(0.2, 1.43, 0, hangs) };
  const swept = (pose: IPose): IPose => ({ ...pose, feet: [...(pose.feet ?? []), floorWay.raised(`${free}Foot`, limbs.legs({ x: -0.108 * o, y: 0.151, z: -0.452 }))] });
  const rising: IPose = { hips: limbs.legs({ y: -0.129, z: -0.387 }), chest: limbs.legs({ z: -0.237 }), ...under(0.2, 1.31, -0.24, hangs) };
  const WAY: readonly (readonly [string, IPose, number])[] = [
    ["ready", lies, 1.2], ["propped", propped, 1.6], ["bridged", bridged, 1.2], ["swept", swept(bridged), 0.7], ["knelt", knelt, 0.9], ["rose", rose, 1.4], ["rising", rising, 1.1], ["stepping", { ...rising, hips: limbs.legs({ x: 0.065 * o, y: -0.054, z: -0.065 }), chest: limbs.legs({ x: 0.065 * o, z: 0 }), ...under(0.24, 1.38, 0, hangs), feet: [floorWay.raised(`${free}Foot`, limbs.legs({ y: 0.172, z: -0.323 }))] }, 0.5], ["top", tops, 0.6],
    ["held", tops, 1], ["returns", { ...tops, hips: limbs.legs({ x: 0.065 * o, y: -0.054, z: -0.065 }), chest: limbs.legs({ x: 0.065 * o, z: 0 }), ...under(0.24, 1.38, 0, hangs), feet: [floorWay.raised(`${free}Foot`, limbs.legs({ y: 0.172, z: -0.323 }))] }, 0.8], ["behind", rising, 0.5], ["lowered", rose, 1.3], ["handed", knelt, 1.4], ["back", swept(bridged), 0.9], ["bridge", bridged, 0.6], ["sat", propped, 1.2], ["bottom", lies, 1.6], ["relax", lies, 0.6],
  ];
  const bears = (part: string, from: string, to: string, sets: string) => ({ ...floorWay.lain(part, { from, to, sets }) });
  const foot = (z: number, from: string, to: string | null, toesOnly: boolean) => (toesOnly ? [floorWay.tucked(free, limbs.leg(z), { from, to, sets: null })] : FOOT_PARTS.map((part) => footing(`${free}${part}`, limbs.legs({ z }), { from, to, sets: null })));
  return setCase(`loaded-turkish-get-up-${side}`, {
    positions: [...down.positions.map((position) => ({ ...position, hands: { ...position.hands, [side]: { ...(position.hands?.[side] ?? {}), fingers: FINGERS.gripped } } })), ...WAY.map(([name, pose, arrives]): IPosition => ({ ...pose, name, arrives }))],
    contacts: [
      // The hand with the weight does not bear the body on the way down.
      ...down.contacts.filter(({ b }) => !(b.type === "body" && b.frame === `${side}Palm`)), down.on(`${side}Heel`, null), down.on(`${side}ToePads`, null), down.on(`${free}Heel`, "bridged"), down.on(`${free}ToePads`, "bridged"),
      down.on("seat", "propped"), down.on("lowerBack", "ready"), down.on("upperBack", "ready"), down.on("headBack", "ready"),
      floorWay.palm(free, limbs.legs({ x: 0.484, z: -0.806 }), { from: "propped", to: "knelt", sets: "ready" }), floorWay.palm(free, limbs.legs({ x: 0.484, z: -0.806 }), { from: "handed", to: "sat", sets: "lowered" }),
      floorWay.knee(free, limbs.leg(-0.484), { from: "knelt", to: "rose", sets: "swept" }), floorWay.knee(free, limbs.leg(-0.484), { from: "lowered", to: "handed", sets: "behind" }), ...foot(-0.946, "knelt", "rising", true), ...foot(-0.946, "behind", "handed", true),
      ...foot(0, "top", "held", false), ...foot(0, "bridge", null, false), bears("seat", "sat", "relax", "bridge"), ...["lowerBack", "upperBack", "headBack"].map((part) => bears(part, "bottom", "relax", "sat")),
    ],
    balanced: [...down.balanced, { bodies: ["a", side], from: "rose", to: "rising" }, { bodies: ["a", side], from: "top", to: "held" }],
    beside: () => [weight.dumbbell(side, 8)],
    also: [
      weight.inHand(side), ...["ready", "propped", "bridged", "knelt", "rose", "top", "lowered", "handed", "sat", "bottom"].flatMap((when) => [seen.leans(`${side}UpperArm`, `${side}Hand`, AXES.up, `set/${when}`, { most: 15 }), seen.bent(`${side}LowerArm`, `set/${when}`, -2, 22)]),
      seen.moved("hips", "set/propped", "set/bridged", { least: limbs.leg(0.13) }, AXES.up), seen.moved("hips", "set/knelt", "set/top", { least: limbs.leg(0.323) }, AXES.up), seen.moved("hips", "set/top", "set/bottom", { least: limbs.leg(-1.29), most: limbs.leg(-0.646) }, AXES.up),
      ...["rose", "top", "lowered"].map((when) => seen.leans("hips", "neck", AXES.up, `set/${when}`, { most: 15 })), ...["rose", "lowered"].map((when) => seen.bent(`${side}LowerLeg`, `set/${when}`, 70, 110)),
      ...SIDES.map((leg) => seen.bent(`${leg}LowerLeg`, "set/top", -5, 15)), ...["ready", "bottom"].map((when) => seen.past("head", "hips", AXES.up, `set/${when}`, { least: limbs.leg(-0.129), most: limbs.leg(0.129) })), seen.moved(`${side}Sole`, "set/ready", ["set/ready", "set/bottom"], { most: limbs.leg(0.032) }),
    ],
  });
}

function ballAt(y: sized.ILength, z: sized.ILength): IAutoMovieMotionPlacing {
  return { frame: onPart("ball", "grip"), in: { type: "world" }, place: { x: 0, y, z }, spread: { distance: 0.04, angle: 30 } };
}

const CUPPED = onSides({ fingers: FINGERS.cupped });

/** Metres from the middle of the ball to its surface, and ahead to where it lies. */
const RADIUS: number = 0.115;
const AWAY: number = 0.34;
