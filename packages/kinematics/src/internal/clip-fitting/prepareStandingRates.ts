import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IFrameRates } from "../least-work/IFrameRates";
import { curveVariation } from "../least-work/curveVariation";
import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import type { IClipFrame } from "./IClipFrame";
import type { IClipKeys } from "./IClipKeys";
import type { IClipTouch } from "./IClipTouch";
import type { IPlayedRates } from "./IPlayedRates";
import { STILL_RATES } from "./STILL_RATES";
import { joinRates } from "./joinRates";
import { prepareClipRows } from "./prepareClipRows";
import { preparePlayedRates } from "./preparePlayedRates";

/**
 * Prepare to bound how fast the touching site of a rig moves in the world between two samples, with the time between
 * these as the unit.
 *
 * The root and all joints above the site are cubics there, so the product rule gives the rates of the site. Its attitude in
 * its link is fixed and changes none of them.
 *
 * @returns The rates in the gap behind a sample, or `null` where nothing bounds even the first one.
 */
export function prepareStandingRates(
  rig: IAutoMovieResolvedRig,
  frames: readonly IClipFrame[],
  { poses, rates }: Pick<IClipKeys, "poses" | "rates">,
  leaders: readonly ILedCoordinate[],
): (touch: IClipTouch, index: number) => IFrameRates | null {
  const rows: ReturnType<typeof prepareClipRows> = prepareClipRows(frames, poses, rates);
  const ratePlayed: ReturnType<typeof preparePlayedRates> = preparePlayedRates(rig, leaders);
  let current: number = -1;
  let played: IPlayedRates;
  const links = new Map<number, IFrameRates>();
  const see = (link: number): IFrameRates => {
    const known: IFrameRates | undefined = links.get(link);
    if (known !== undefined) return known;
    const path: number[] = [];
    let at = link;
    while (at > 0 && !links.has(at)) {
      path.push(at);
      at = rig.links[at]!.parent;
    }
    let seen = links.get(at);
    if (!seen) {
      seen = { place: curveVariation({ coefficients: played.coefficients.subarray(0, 12), seconds: 1 }, false), turn: played.rootTurn };
      links.set(0, seen);
    }
    while (path.length > 0) {
      const next = path.pop()!;
      seen = joinRates(seen, played.joint(next, seen.turn[1] !== 0));
      links.set(next, seen);
    }
    return seen;
  };
  return ({ link, frame }, index) => {
    if (index !== current) {
      current = index;
      links.clear();
      played = ratePlayed(rows.sample(index), rows.sample(index + 1), frames[index + 1]!.time - frames[index]!.time);
    }
    const site: IFrameRates = joinRates(see(link), {
      place: Float64Array.of(AutoMovieGeometryVector3.length(frame.position), 0, 0, 0, 0),
      turn: STILL_RATES.turn,
    });
    return site.place[1] === Infinity || site.turn[1] === Infinity ? null : site;
  };
}
