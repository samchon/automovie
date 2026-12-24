import type { IAutoMovieInstantReference } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { FINGERS } from "./FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { propAct } from "./propAct";
import { tableAt } from "./tableAt";

/**
 * A palm that wipes a counter in circles, on a patch before the shoulder and on one that lies too
 * far for an upright body.
 *
 * All places and seconds are chosen. Whoever reaches too far leans, since nothing keeps the trunk
 * upright. The case that kept it so and was refused is played the same way, and its findings say
 * how far the hand is off.
 */
export function wipeCases(): readonly IStagedCase[] {
  return [wipes("surface-wipe-counter", 0.4), wipes("surface-wipe-leans", 0.6)];
}

function wipes(name: string, z: number): IStagedCase {
  const [count, radius, speed, eighths] = [3, 0.08, 0.4, 8];
  const each: number = (2 * Math.PI * radius) / speed / eighths;
  const around = Array.from({ length: count * eighths }, (_, index): propAct.IPoint => {
    const turned: number = ((index + 1) * 2 * Math.PI) / eighths;
    return [radius * Math.sin(turned), -radius * Math.cos(turned), each];
  });
  const patch = worldAt({ x: -0.15, y: COUNTER, z });
  return companyCase(name, {
    seconds: 0.3 + 0.5 + count * eighths * each + 0.8, boxes: [tableAt({ x: 0, y: COUNTER, z: 0.55 }, { x: 0.6, z: 0.3 })],
    does: () => [
      propAct.shapes("lies", BEGIN, "right", FINGERS.flat, 0.4, at("wipes/end")),
      propAct.slides({ id: "wipes", from: BEGIN, on: patch, end: onPart("a", "rightPalm"), arrives: 0.5, tilt: 12, points: [[0, -radius], around[0]!, ...around.slice(1)] }),
      propAct.home(at("wipes/end"), "right", 0.5),
      seen.apart("rightPalm", patch, ["wipes/contact", "wipes/end"], { least: radius - 0.01, most: radius + 0.01 }),
      ...(z > 0.5 ? [seen.past("sternum", onPart("a"), seen.AHEAD, ["wipes/contact", "wipes/end"], { least: 0.1 })] : []),
    ],
  });
}

const COUNTER: number = 0.87;
const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
