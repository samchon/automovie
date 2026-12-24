import type { AutoMovieHumanSide, IAutoMovieInstantReference, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { FINGERS } from "./FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { ballAct } from "./ballAct";
import { bodySeen as seen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { inHand } from "./inHand";
import { metBy } from "./metBy";
import { propAct } from "./propAct";
import { strideWay } from "./strideWay";

/**
 * A ball is thrown overarm, underarm, with a toss, round a windmill, with a step and from the
 * chest, and caught with one hand, with two and near the ground.
 *
 * Places are metres for the average man, chosen inside the reach of the arms.
 */
export function throwCases(): readonly IStagedCase[] {
  return [
    styled("overarm", 6, "right"), styled("overarm", 6, "left"), styled("underarm", 4, "right"), styled("toss", 2.5, "left"),
    windmill("right"), windmill("left"), alone("throw-object-underarm", "underarm", "right", 0.3), alone("throw-own-swing", "overarm", "right", 0.65),
    strided("right", 0.5), strided("left", 0.5), pushed(), caughtInOne(), fielded(), paired("throw-catch-paired", ["left", "right"]),
    paired("catch-one-hand", ["right"]), paired("catch-two-palms", ["left", "right"]),
  ];
}

/** Where a throw turns and lets go, for a right hand. */
interface IStyle extends Pick<ballAct.IThrow, "release" | "back" | "delivery"> {
  /** From the middle of the ball to the palm at the release. */
  readonly lies: IAutoMovieVector3;

  /** Seconds in which the ball flies to the partner. */
  readonly flies: number;
  readonly chest?: readonly [back: number, release: number];
}

const STYLES = {
  overarm: { release: { x: -0.25, y: 1.85, z: 0.42 }, back: { x: -0.1, y: -0.15, z: -0.72 }, delivery: 0.25, lies: { x: 0, y: -0.3, z: -1 }, flies: 0.7, chest: [-40, 10] },
  underarm: { release: { x: -0.22, y: 1.08, z: 0.38 }, back: { x: 0, y: -0.05, z: -0.68 }, delivery: 0.3, lies: { x: 0, y: -0.6, z: -0.8 }, flies: 0.62, chest: [-20, 5] },
  toss: { release: { x: -0.2, y: 1.2, z: 0.45 }, back: { x: 0, y: -0.35, z: -0.18 }, delivery: 0.28, lies: { x: 0, y: -1, z: 0 }, flies: 0.55 },
} as const satisfies Record<string, IStyle>;

/** One man throws to another one, who takes the ball with both hands before the chest. */
function styled(style: keyof typeof STYLES, distance: number, side: AutoMovieHumanSide): IStagedCase {
  return companyCase(`throw-${style}${side === "left" ? "-left" : ""}`, {
    seconds: 3.4, persons: [{ id: "a" }, partner(distance)], things: () => [ballAct.ball("handball")],
    does: () => [
      ...ballAct.throws({ kind: "handball", ...thrown(style, side), leaves: { target: worldAt({ x: 0, y: CHEST, z: distance - TAKES }), arrives: STYLES[style].flies }, preparation: 0.7 }),
      ...ballAct.catches({ from: at("throw/turn"), kind: "handball", hands: BOTH, arrives: at("throw/arrival"), gives: { x: 0, y: 1.2, z: 0.28 } }),
      ...swung(style, side),
    ],
  });
}

/** The ball goes round the shoulder: ahead, over the head, behind and past the hips, with a step of the other foot. */
function windmill(side: AutoMovieHumanSide): IStagedCase {
  const out: number = outOf(side);
  const palm = onPart("a", `${side}Palm`);
  const passed = ({ x, y, z }: IAutoMovieVector3, arrives: number) => propAct.comes(palm, bodyWish.spot("a", { x: x * out, y, z }), arrives);
  const lies: IAutoMovieVector3 = { x: 0, y: -0.2, z: -1 };
  // The fingers point down behind the ball as it leaves.
  const held = { a: shifted(onPart("ball", "grip"), undefined, bodyWish.turnTo(lies, { x: 0, y: -1, z: 0 })), b: ballAct.grip({ side, lies }, { radius: BALL }).b };
  return companyCase(`throw-object-windmill${side === "left" ? "-left" : ""}`, {
    seconds: 3.6, persons: [{ id: "a", moves: true }], things: () => [ballAct.ball("handball")],
    does: () => [
      strideWay({ side: side === "left" ? "right" : "left", to: { z: 0.62 }, loads: 0.55, swings: 0.45 }), inHand.holds("ball", held, at("throw/release")), propAct.shapes("fingers hold", STAGE_START, side, FINGERS.rounded, 0.2, at("throw/release")),
      propAct.passes("circles", at("goes/still"), [passed({ x: 0.2, y: 1.4, z: 0.55 }, 0.5), passed({ x: 0.22, y: 1.98, z: 0.1 }, 0.3)]),
      ...ballAct.throws({
        from: at("circles/arrival1"), kind: "handball", held: true, hands: [{ side, lies }], release: { x: 0.24 * out, y: 0.86, z: 0.3 }, back: { x: 0.05 * out, y: 0.5, z: -0.75 }, leaves: { speed: aimedUp(6, 20) },
        preparation: 0.16, delivery: 0.2, returns: 0.42,
      }),
      seen.past(palm, onPart("a", `${side}UpperArm`), seen.AHEAD, "circles/arrival0", { least: 0.4 }), seen.past(palm, onPart("a", `${side}UpperArm`), seen.UP, "circles/arrival1", { least: 0.42 }),
      seen.past(palm, onPart("a", `${side}UpperArm`), seen.AHEAD, "throw/turn", { most: -0.35 }), seen.past(palm, onPart("a", `${side}UpperArm`), seen.UP, "throw/release", { most: -0.4 }),
      ...rises("throw", 20), metBy(["ball"], ["ground"], BOUNCES),
    ],
  });
}

/** A throw to nobody, that leaves twenty degrees over the level. */
function alone(name: string, style: "overarm" | "underarm", side: AutoMovieHumanSide, delivery: number): IStagedCase {
  return companyCase(name, {
    // The longer the arm comes, the slower the ball.
    seconds: 3, things: () => [ballAct.ball("handball")],
    does: () => [
      ...ballAct.throws({ kind: "handball", ...thrown(style, side), leaves: { speed: aimedUp(1.5 / delivery, 20) }, preparation: 0.7, delivery }), ...swung(style, side), ...rises("throw", 20), metBy(["ball"], ["ground"], BOUNCES),
    ],
  });
}

/** The other foot steps ahead, and the arm comes when it stands. */
function strided(side: AutoMovieHumanSide, stride: number): IStagedCase {
  const { release, back, ...way } = thrown("overarm", side);
  const foot = side === "left" ? "right" : "left";
  return companyCase(`throw-stride${side === "left" ? "-left" : ""}`, {
    seconds: 3.4, persons: [{ id: "a", moves: true }], things: () => [ballAct.ball("handball")],
    does: () => [
      strideWay({ side: foot, to: { z: stride } }),
      ...ballAct.throws({
        kind: "handball", ...way, release: { ...release, y: release.y - 0.04, z: release.z + 0.32 }, back, leaves: { speed: { x: 0, y: 1.2, z: 7.9 } }, preparation: at("goes/plants"), delivery: 0.24, returns: 0.35,
      }),
      ...swung("overarm", side), { ...after("soon", at("throw/release"), 0.05), location: here() }, seen.moved(onPart("ball", "grip"), "throw/release", "soon", { least: 0.38, most: 0.42 }),
      seen.past(`${foot}Sole`, `${side}Sole`, seen.AHEAD, "goes/plants", { least: stride - 0.03, most: stride + 0.03 }), metBy(["ball"], ["ground"], BOUNCES),
    ],
  });
}

/** One hand pushes the ball away from the shoulder. */
function pushed(): IStagedCase {
  return companyCase("throw-pass", {
    seconds: 2.4, things: () => [ballAct.ball("handball")],
    does: () => [
      ...ballAct.throws({
        kind: "handball", hands: [{ side: "right", lies: { x: 0, y: 0, z: -1 } }], release: { x: -0.2, y: 1.43, z: 0.52 }, back: { x: 0, y: -0.02, z: -0.34 }, leaves: { speed: { x: 0, y: 1, z: 5 } }, preparation: 0.6, delivery: 0.2, finish: 0.3, chest: [-15, 5],
      }),
      { ...after("soon", at("throw/release"), 0.1), location: here() }, seen.moved(onPart("ball", "grip"), "throw/release", "soon", { least: 0.47, most: 0.53 }, seen.AHEAD), metBy(["ball"], ["ground"], BOUNCES),
    ],
  });
}

/** The right hand alone takes a toss beside the body. The left one stays away. */
function caughtInOne(): IStagedCase {
  const distance = 2.5;
  return companyCase("throw-catch-one-hand", {
    seconds: 3.2, persons: [{ id: "a" }, partner(distance)], things: () => [ballAct.ball("handball")],
    does: () => [
      // The right side of whoever faces back lies on the left of the thrower.
      ...ballAct.throws({ kind: "handball", ...thrown("toss", "right"), leaves: { target: worldAt({ x: 0.2, y: CHEST, z: distance - TAKES }), arrives: STYLES.toss.flies }, preparation: 0.7 }),
      ...ballAct.catches({ from: at("throw/turn"), kind: "handball", hands: [{ side: "right", lies: FRONT }], arrives: at("throw/arrival"), gives: { x: -0.2, y: 1.2, z: 0.26 } }),
      seen.apart(onPart("ball", "grip"), onPart("b", "leftPalm"), "catch/end", { least: 0.2 }),
    ],
  });
}

/** A ball comes low, and the left hand takes it from bent knees, holds it and comes up. */
function fielded(): IStagedCase {
  const contact = at("catch/contact");
  const wish = (id: string, part: string | undefined, place: Partial<IAutoMovieVector3>, from: IAutoMovieInstantReference = STAGE_START, when: IAutoMovieInstantReference = contact): IAutoMovieStagingStatement =>
    bodyWish.goes(id, "b", part, { at: when, from }, place);
  return companyCase("throw-field-grounder", {
    seconds: 4.2, persons: [{ id: "a" }, partner(2.6)], things: () => [ballAct.ball("tennis")],
    does: () => [
      ...ballAct.throws({
        kind: "tennis", hands: [{ side: "right", lies: { x: 0, y: 0.3, z: -1 } }], release: { x: -0.22, y: 1.3, z: 0.42 }, back: { x: -0.02, y: 0.1, z: -0.45 }, leaves: { target: worldAt({ x: -0.2, y: 0.32, z: 2.05 }), arrives: 0.32 }, preparation: 0.7, delivery: 0.22,
      }),
      ...ballAct.catches({ from: at(STAGE_START.id, 0.3), kind: "tennis", hands: [{ side: "left", lies: { x: 0, y: -0.7, z: -0.7 }, shape: "rounded" }], arrives: at("throw/arrival"), gives: { x: 0.18, y: 0.4, z: 0.42 }, yields: 0.3 }),
      // The hips go down and back, the trunk comes over the knees, and all of it stays so for a while.
      wish("b sinks", undefined, { x: 0, y: 0.62, z: -0.2 }), wish("b leans", "chest", { z: 0.08 }), { ...after("kept", at("catch/end"), 0.5), location: here() },
      wish("b stays low", undefined, { x: 0, y: 0.62, z: -0.2 }, contact, at("kept")), { ...after("up", at("kept"), 0.7), location: here() }, wish("b comes up", undefined, { x: 0, y: bodyWish.HIPS, z: 0 }, at("kept"), at("up")),
      ...["catch/contact", "kept"].map((when) => seen.moved(onPart("b"), STAGE_START.id, when, { least: -0.36, most: -0.25 }, seen.UP)),
    ],
  });
}

/** Both hands push the ball from the chest, and the partner takes it with one hand or with two. */
function paired(name: string, takes: readonly AutoMovieHumanSide[]): IStagedCase {
  const distance = 2.5;
  const aside: number = takes.length === 1 ? 0.15 : 0;
  const [first, ...others] = takes.length === 1 ? [{ side: "right" as const, lies: FRONT }] : BOTH;
  return companyCase(name, {
    seconds: 3, persons: [{ id: "a" }, partner(distance)], things: () => [ballAct.ball("handball")],
    does: () => [
      ...ballAct.throws({
        kind: "handball", hands: PUSHES, release: { x: 0, y: 1.32, z: 0.45 }, back: { x: 0, y: -0.04, z: -0.24 }, leaves: { target: worldAt({ x: aside, y: 1.2, z: 2.05 }), arrives: 0.42 }, preparation: 0.6, delivery: 0.2, finish: 0.3,
      }),
      ...ballAct.catches({ from: at("throw/turn"), kind: "handball", hands: [first!, ...others], arrives: at("throw/arrival"), gives: { x: -aside, y: 1.15, z: 0.28 } }),
      ...(takes.length === 1 ? [seen.apart(onPart("ball", "grip"), onPart("b", "leftPalm"), "catch/end", { least: 0.18 })] : []),
    ],
  });
}

/** The numbers of a style for one hand. */
function thrown(style: keyof typeof STYLES, side: AutoMovieHumanSide): Pick<ballAct.IThrow, "hands" | "release" | "back" | "delivery" | "chest"> {
  const { release, back, delivery, lies, chest }: IStyle = STYLES[style];
  const mirrored = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({ x: side === "left" ? -x : x, y, z });
  const [winds, comes] = (chest ?? [0, 0]).map((degrees) => (side === "left" ? -degrees : degrees)) as [number, number];
  return { hands: [{ side, lies: mirrored(lies) }], release: mirrored(release), back: mirrored(back), delivery, ...(chest === undefined ? {} : { chest: [winds, comes] }) };
}

/** The palm goes from behind the shoulder to before it, over it or under it. */
function swung(style: keyof typeof STYLES, side: AutoMovieHumanSide): readonly IAutoMovieStagingStatement[] {
  const [palm, shoulder] = [`${side}Palm`, `${side}UpperArm`];
  const past = (along: IAutoMovieVector3, when: string, within: { readonly least?: number; readonly most?: number }) => seen.past(palm, shoulder, along, when, within);
  switch (style) {
    case "overarm": return [past(seen.AHEAD, "throw/turn", { most: -0.12 }), past(seen.UP, "throw/turn", { least: 0.1 }), past(seen.AHEAD, "throw/release", { least: 0.2 }), past(seen.UP, "throw/release", { least: 0.2 }), seen.moved(palm, "throw/release", "throw/finish", { least: 0.03 }, seen.AHEAD)];
    case "underarm": return [past(seen.AHEAD, "throw/turn", { most: -0.17 }), past(seen.UP, "throw/turn", { most: -0.23 }), past(seen.AHEAD, "throw/release", { least: 0.17 }), past(seen.UP, "throw/release", { most: -0.28 })];
    case "toss": return [past(seen.AHEAD, "throw/release", { least: 0.3 }), past(seen.UP, "throw/release", { least: -0.42, most: 0 })];
  }
}

/** The ball leaves as many degrees over the level as asked. */
function rises(id: string, degrees: number): readonly IAutoMovieStagingStatement[] {
  const middle = onPart("ball", "grip");
  const moment = `${id} soon`;
  const [fast, falls] = [Math.tan((degrees * Math.PI) / 180), 0.02];
  return [
    { ...after(moment, at(`${id}/release`), 0.05), location: here() }, seen.moved(middle, `${id}/release`, moment, { least: 0.1 }, seen.AHEAD),
    seen.moved(middle, `${id}/release`, moment, { least: 0.1 * fast - falls }, seen.UP),
  ];
}

function aimedUp(speed: number, degrees: number): IAutoMovieVector3 {
  const angle: number = (degrees * Math.PI) / 180;
  return { x: 0, y: speed * Math.sin(angle), z: speed * Math.cos(angle) };
}

function partner(distance: number): companyCase.IPerson {
  return { id: "b", at: { x: 0, y: 0, z: distance }, facing: 180 };
}

function outOf(side: AutoMovieHumanSide): number {
  return side === "left" ? 1 : -1;
}

/** Metres over the ground at which a ball is met, before the chest by so much. */
const CHEST: number = 1.28;
const TAKES: number = 0.42;
const BALL: number = ballAct.RADIUS.handball;

const BOUNCES = { type: "solid" } as const;

/** Both palms at the sides of the ball, a little on the far side of it, and one palm behind it. */
const BOTH: readonly [ballAct.IHand, ballAct.IHand] = [{ side: "left", lies: { x: 1, y: -0.1, z: -0.5 } }, { side: "right", lies: { x: -1, y: -0.1, z: -0.5 } }];
const PUSHES: readonly [ballAct.IHand, ballAct.IHand] = [{ side: "left", lies: { x: 0.9, y: 0, z: -0.7 } }, { side: "right", lies: { x: -0.9, y: 0, z: -0.7 } }];
const FRONT: IAutoMovieVector3 = { x: 0, y: -0.2, z: -1 };
