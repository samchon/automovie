import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBearing as Bearing,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { bodySurface } from "./bodySurface";
import type { ICouple } from "./ICouple";
import type { ICoupleHand } from "./ICoupleHand";
import type { IPosedBody } from "./IPosedBody";
import { posedArm } from "./posedArm";

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Read which hand of a coupling goes where.
 *
 * A bearer takes the grip that its key describes. Where that one lies beyond its
 * arm as the body comes to rest, it takes the first of the nearer grips that its
 * arm reaches, and a nearer entry of null lets the hand go.
 *
 * @param shown The bodies as they are when the borne one comes to rest.
 */
export function readCoupleHands(
  couple: ICouple, row: Reader.IAction, shown: (performer: string) => IPosedBody | null,
): ICoupleHand[] | string {
  const hands: ICoupleHand[] = [];
  const { borne, bearers } = couple;
  function reaches(performer: string, side: AutoMovieHumanSide, region: AutoMovieHumanoidRegion): boolean {
    const body: IPosedBody | null = shown(performer);
    const other: IPosedBody | null = shown(borne);
    const arm = body && posedArm(body, side);
    const on: Frame | null = other && bodySurface(other, region);
    return !!arm && !!on && V.distance(arm.shoulder, on.position) <= arm.length;
  }
  for (const { performer, key, row: own } of bearers) for (const [i, side] of SIDES.entries()) {
    const hold: Bearing.ICoupleHold | null = key.holds[i]!;
    if (!hold) continue;
    const { grips } = hold;
    const shape = hold.shape ?? "flat";
    const fingers = hold.fingers ?? null;
    if (grips.type === "borne") {
      const choices: readonly (AutoMovieHumanoidRegion | null)[] = [grips.region, ...(key.nearer ?? []).map((near) => near[i]!)];
      const near = choices.find((region) => region === null || reaches(performer, side, region));
      const region: AutoMovieHumanoidRegion | null = near === undefined ? grips.region : near;
      if (region) hands.push({ row: own, side, owner: borne, region, fingers, shape, wrist: null });
      continue;
    }
    const other = grips.type === "own" ? bearers.find((bearer) => bearer.performer === performer)
      : bearers.find(({ role }) => role === grips.role);
    if (!other || (grips.type === "bearer" && other.performer === performer))
      return "A hand holds a bearer that the coupling does not have.";
    hands.push(grips.at === undefined
      ? { row: own, side, owner: other.performer, region: grips.region, fingers, shape, wrist: null }
      : { row: own, side, owner: borne, region: grips.at, fingers, shape, wrist: { row: other.row, region: grips.region } });
  }
  for (const [i, side] of SIDES.entries()) {
    const holder = bearers.filter(({ key }) => key.clings[i]);
    if (holder.length > 1) return "One hand of the borne body clings to both bearers.";
    for (const { performer, key } of holder)
      hands.push({ row, side, owner: performer, region: key.clings[i]!, fingers: null, shape: "flat", wrist: null });
  }
  return hands;
}
