import { AutoMovieArchetypePlyoBox } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieStagingStatement } from "@automovie/interface";

import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/test/staging/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { airWay } from "./airWay";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { legSeen } from "./legSeen";
import { limbs } from "./limbs";

/**
 * Jumps off both feet: on the spot, to a mark, out of a deep dip, with and without the arms, onto
 * a box, onto one foot, into a deep landing, and with a whole turn about the upright or to the side.
 *
 * All heights, marks, degrees and seconds are chosen.
 *
 * @todo A fall under a canopy waits for cloth that fills with air and pulls at its lines.
 */
export function aerialCases(): readonly IStagedCase[] {
  return [
    jumps("jump-up", {}, seen.moved("hips", "goes/still", "goes/stood", { least: -0.05, most: 0.05 }, AXES.ahead)), jumps("jump-to-spot", { ahead: SPOT }, seen.moved("hips", "goes/still", "goes/stood", { least: SPOT - 0.05, most: SPOT + 0.05 }, AXES.ahead)), deep(),
    jumps("jump-arms", {}, ...SIDES.map((side) => seen.past(`${side}Palm`, "sternum", AXES.up, "goes/takeoff", { least: 0 }))),
    twists(), wheels(), ...SIDES.map(lands), sinks(), boards(),
  ];
}

const SIDES: readonly [AutoMovieHumanSide, AutoMovieHumanSide] = ["left", "right"];

/** Metres by which the weight rises, and ahead to the mark. */
const APEX: number = 0.3;
const SPOT: number = 0.6;

function jumps(name: string, flight: Partial<airWay.IFlight>, ...also: readonly IAutoMovieStagingStatement[]): IStagedCase {
  const whole: airWay.IFlight = { apex: APEX, ...flight };
  return companyCase(`aerial-${name}`, { seconds: airWay.lasts(whole), persons: [{ id: "a", moves: true }], does: () => [...airWay.goes(whole), ...also] });
}

/** Both knees bend far, and the arms hang all the time. */
function deep(): IStagedCase {
  return jumps("jump-deep-crouch", { dips: 0.39, sinks: 0.6, arms: null },
    ...SIDES.flatMap((side) => [legSeen.bent(side, "goes/low", 90, 130), seen.past("sternum", `${side}Palm`, AXES.up, "goes/takeoff", { least: 0 })]));
}

/** Once round to the left with a straight body and the arms at the chest. */
function twists(): IStagedCase {
  return jumps("salto-twist", {
    apex: 0.42, arms: [[-20, 20], [60, 60], [25, 125], [30, 40]], turns: { axis: AXES.up, count: 1, shape: { "leftUpperLeg.flexion": 2, "rightUpperLeg.flexion": 2 } },
  },
  // The left shoulder goes back first, and a half turn later the right one is on the left.
  airWay.sees("the left shoulder is behind", 0.25, { type: "distance", from: onPart("a", "leftShoulderTop"), to: onPart("a", "rightShoulderTop"), along: AXES.ahead }, { least: 0.05 }),
  airWay.sees("the body looks back", 0.5, { type: "distance", from: onPart("a", "leftShoulderTop"), to: onPart("a", "rightShoulderTop"), along: AXES.left }, { least: 0.05 }),
  airWay.sees("the head stays over the hips", 0.5, { type: "distance", from: onPart("a"), to: onPart("a", "crown"), along: AXES.up }, { least: limbs.leg(0.65) }));
}

/** Once round to the left about the way it looks, with drawn-up legs. */
function wheels(): IStagedCase {
  return jumps("salto-side", { apex: 0.6, gives: 0.3, arms: [[-35, 10], [150, 10], [70, 60], [50, 20]], turns: { axis: AXES.ahead, count: -1, shape: { "leftUpperLeg.flexion": 100, "rightUpperLeg.flexion": 100, "leftLowerLeg.flexion": 110, "rightLowerLeg.flexion": 110 } } },
    airWay.sees("the head goes to the left", 0.25, { type: "distance", from: onPart("a"), to: onPart("a", "crown"), along: AXES.left }, { least: limbs.leg(0.22) }),
    airWay.sees("the head is below", 0.5, { type: "distance", from: onPart("a"), to: onPart("a", "crown"), along: AXES.down }, { least: limbs.leg(0.22) }),
    ...SIDES.map((side) => legSeen.bent(side, "goes/closed", 95, 125)));
}

/** One foot bears the landing, and the other one stays up. */
function lands(side: AutoMovieHumanSide): IStagedCase {
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  return jumps(`land-${side}-foot`, { feet: [side], gives: 0.17 },
    // The heel comes down after the ball of the foot.
    seen.past(`${side}Heel`, onPart("ground", "top"), AXES.up, "goes/land", { least: 0.01 }), seen.past(`${side}Heel`, onPart("ground", "top"), AXES.up, "goes/stood", { least: -0.01, most: 0.01 }),
    seen.past(`${other}Sole`, onPart("ground", "top"), AXES.up, ["goes/land", "goes/stood"], { least: 0.03 }));
}

/** The hips go far down on both feet and come up again. */
function sinks(): IStagedCase {
  return jumps("land-deep", { gives: 0.37, settles: 1.4 }, seen.moved("hips", "goes/land", "goes/absorbed", { least: limbs.leg(0.22) }, AXES.down), ...SIDES.map((side) => legSeen.bent(side, "goes/absorbed", 80, 115)));
}

/** Up onto a box, where both feet stay. */
function boards(): IStagedCase {
  const [box, surface] = [0.3, onPart("box", "surface")] as const;
  const flight: airWay.IFlight = { apex: box + 0.2, ahead: SPOT, up: box, on: (side) => shifted(surface, { x: limbs.stance(side === "left" ? 0.5 : -0.5) }) };
  return companyCase("aerial-land-on-box", {
    seconds: airWay.lasts(flight), persons: [{ id: "a", moves: true }],
    things: () => [placeModel({ declaration: AutoMovieArchetypePlyoBox.create({ location: here(), id: "box", kind: "wood", height: box, width: 0.7, depth: 0.55, mass: 19 }), at: { x: 0, y: 0, z: SPOT + 0.04 }, fixed: true })],
    does: () => [...airWay.goes(flight), ...SIDES.map((side) => seen.past(`${side}Sole`, surface, AXES.up, ["goes/land", "goes/stood"], { least: -0.01, most: 0.01 }))],
  });
}
