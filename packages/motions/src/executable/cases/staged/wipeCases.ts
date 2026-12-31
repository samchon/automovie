import { AutoMovieGeometryMath } from "@automovie/geometry";

import { at } from "../../../internal/statement/at";
import { OPEN_TURNS } from "../../../internal/statement/OPEN_TURNS";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import { ON_FACE } from "./ON_FACE";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { limbs } from "./limbs";
import { propAct } from "./propAct";
import { tableAt } from "./tableAt";

/**
 * A palm that wipes a counter in circles, on a patch before the shoulder, on one that lies too far
 * for an upright body, and on one beyond the arm of a body that is kept upright.
 *
 * All places and seconds are chosen. Whoever reaches too far leans, unless the chest is to stay
 * where it was. Then the hand goes as far as the arm does, and the findings say how far it is off.
 */
export function wipeCases(): readonly IStagedCase[] {
  return [wipes("surface-wipe-counter", 0.7), wipes("surface-wipe-leans", 1.04), wipes("surface-wipe-refuses-beyond-the-arm", 1.3, true),
    edgeWipe("surface-wipe-narrow", 0.2), edgeWipe("surface-wipe-wide", 0.4)];
}

/** A work arm wipes the whole width of a replaceable table top, from left to right. */
function edgeWipe(name: string, width: number): IStagedCase {
  const half = { x: width / 2, y: 0.3, z: 0.2 };
  return {
    name,
    stage: () => ({
      seconds: 2.5,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN }),
        placeBox({ id: "table", half, mass: null, at: { x: 0, y: half.y, z: 0.65 } }),
      ],
      statements: [AutoMovieMotionContact.slide({
        id: "wipes", from: STAGE_START, a: onPart("table", "top"), b: onPart("arm", "tip"),
        arrives: 1, lasts: 1, stance: UNSTATED, hold: { ...OPEN_TURNS, ...ON_FACE },
        way: {
          points: [{ place: { x: -half.x, y: 0, z: 0 } }, { place: { x: half.x, y: 0, z: 0 } }],
          attitude: { type: "free" }, pace: { type: "eased" },
        },
      })],
    }),
  };
}

/** The middle of the patch is so many arms ahead of the person. */
function wipes(name: string, ahead: number, upright: boolean = false): IStagedCase {
  const [count, radius, speed, eighths] = [3, 0.08, 0.4, 8];
  const each: number = (2 * Math.PI * radius) / speed / eighths;
  const around = Array.from({ length: count * eighths }, (_, index): propAct.IPoint => {
    const turned: number = ((index + 1) * 2 * Math.PI) / eighths;
    return [radius * AutoMovieGeometryMath.sin(turned), -radius * AutoMovieGeometryMath.cos(turned), each];
  });
  const [patch, chest] = [shifted(worldAt({ x: 0, y: COUNTER, z: 0 }), limbs.arms({ x: -0.26, z: ahead })), onPart("a", "chest")];
  return companyCase(name, {
    seconds: 0.3 + 0.5 + count * eighths * each + 0.8, tables: [tableAt({ x: 0, y: COUNTER, z: 0.55 }, { x: 0.6, z: 0.3, kind: "counter" })],
    does: () => [
      propAct.shapes("lies", BEGIN, "right", FINGERS.flat, 0.4, at("wipes/end")),
      propAct.slides({ id: "wipes", from: BEGIN, on: patch, end: onPart("a", "rightPalm"), arrives: 0.5, tilt: 12, points: [[0, -radius], around[0]!, ...around.slice(1)] }),
      propAct.home(at("wipes/end"), "right", 0.5),
      ...(upright ? [
        propAct.keeps("stays upright", STAGE_START, propAct.comes(chest, held(chest, STAGE_START), 0.1, propAct.within(5))), bodySeen.apart("rightPalm", "rightUpperArm", ["wipes/contact", "wipes/end"], { least: limbs.arm(0.9) }),
      ] : [bodySeen.apart("rightPalm", patch, ["wipes/contact", "wipes/end"], { least: radius - 0.01, most: radius + 0.01 })]),
      ...(ahead > 1 && !upright ? [bodySeen.past("sternum", onPart("a"), AXES.ahead, ["wipes/contact", "wipes/end"], { least: limbs.leg(0.11) })] : []),
    ],
  });
}

const COUNTER: number = 0.87;
