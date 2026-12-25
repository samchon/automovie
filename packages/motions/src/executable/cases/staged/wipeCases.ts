import type { IAutoMovieInstantReference } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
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
  return [wipes("surface-wipe-counter", 0.7), wipes("surface-wipe-leans", 1.04), wipes("surface-wipe-refuses-beyond-the-arm", 1.3, true)];
}

/** The middle of the patch is so many arms ahead of the person. */
function wipes(name: string, ahead: number, upright: boolean = false): IStagedCase {
  const [count, radius, speed, eighths] = [3, 0.08, 0.4, 8];
  const each: number = (2 * Math.PI * radius) / speed / eighths;
  const around = Array.from({ length: count * eighths }, (_, index): propAct.IPoint => {
    const turned: number = ((index + 1) * 2 * Math.PI) / eighths;
    return [radius * Math.sin(turned), -radius * Math.cos(turned), each];
  });
  const [patch, chest] = [shifted(worldAt({ x: 0, y: COUNTER, z: 0 }), limbs.arms({ x: -0.26, z: ahead })), onPart("a", "chest")];
  return companyCase(name, {
    seconds: 0.3 + 0.5 + count * eighths * each + 0.8, tables: [tableAt({ x: 0, y: COUNTER, z: 0.55 }, { x: 0.6, z: 0.3, kind: "counter" })],
    // The palm neither touches the patch nor follows the circles.
    ...(upright ? { misses: ["wipes/way/touches", "wipes/way/way"] } : {}),
    does: () => [
      propAct.shapes("lies", BEGIN, "right", FINGERS.flat, 0.4, at("wipes/end")),
      propAct.slides({ id: "wipes", from: BEGIN, on: patch, end: onPart("a", "rightPalm"), arrives: 0.5, tilt: 12, points: [[0, -radius], around[0]!, ...around.slice(1)] }),
      propAct.home(at("wipes/end"), "right", 0.5),
      ...(upright ? [
        propAct.keeps("stays upright", STAGE_START, propAct.comes(chest, held(chest, STAGE_START), 0.1, propAct.within(5))), seen.apart("rightPalm", "rightUpperArm", ["wipes/contact", "wipes/end"], { least: limbs.arm(0.9) }),
      ] : [seen.apart("rightPalm", patch, ["wipes/contact", "wipes/end"], { least: radius - 0.01, most: radius + 0.01 })]),
      ...(ahead > 1 && !upright ? [seen.past("sternum", onPart("a"), AXES.ahead, ["wipes/contact", "wipes/end"], { least: limbs.leg(0.11) })] : []),
    ],
  });
}

const COUNTER: number = 0.87;
const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
