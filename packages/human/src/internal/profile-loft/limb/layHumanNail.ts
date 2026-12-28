import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import { HUMAN_NAIL_BLUNT } from "./HUMAN_NAIL_BLUNT";
import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanNail } from "./IHumanNail";

/** From this share of its length on the plate leaves the banks, which are gone after the second share. */
const FREE = { from: 0.62, over: 0.22 } as const;
/** The chord of the plate meets its breadth to this many millimetres, a tenth of what the skin is drawn to. */
const CHORD: number = 0.01;
/** The end of the plate meets the cosine of its angle to this much, which is a tenth of a millimetre on a tip that turns by 45 degrees over 7. */
const END: number = 0.01;
/** Most steps of either search. Both take some four. */
const SEARCHES: number = 12;
/**
 * The plate ends at the latest where the skin of the tip has turned away from it
 * by this angle, 45 degrees: there the pulp begins. ESTIMATE.
 */
const TURN: number = Math.SQRT1_2;
/** Steps over which the slope of the skin is read: in bones and in degrees. */
const STEP = { place: 0.004, turn: 1 } as const;

/**
 * Lay the outline of a nail on the back of a digit. Before the free edge the
 * tip closes round, so distances there are measured over the skin and not along
 * the bone.
 */
export function layHumanNail(
  { nail: { from, to, breadth }, joints, skin: { stations } }: IHumanDigitForm,
  tube: Pick<IHumanLimbTube, "at" | "frame" | "reach">,
): IHumanNail {
  const first: number = joints.length - 1 + from;
  const seat: number = stations.at(-1)!.place;
  const { side }: IHumanRigFrame = tube.frame(seat);
  const back: AutoMovieVector3Tuple = tube.at(seat, 90);
  function aside(turn: number): number {
    return V.dot(V.sub(tube.at(seat, turn), back), side);
  }
  const diameter: number = aside(0) - aside(180);
  const wide: number = breadth * diameter / 2;
  // Without a span there is no chord. A plate as broad as the digit reaches a quarter of a turn to either side.
  const chord = (half: number): number => (half === 0
    ? 0
    : half === 90 ? diameter / 2 : (aside(90 - half) - aside(90 + half)) / 2);
  const span: number = AutoMovieGeometryIllinois.root((half) => chord(half) - wide, 0, 90, CHORD, SEARCHES) ??
    90;
  const out: IHumanNail["out"] = (place, direction) => {
    const end: number = Math.min(tube.reach.to, place + STEP.place);
    const along: AutoMovieVector3Tuple = V.sub(
      tube.at(end, direction),
      tube.at(end - 2 * STEP.place, direction),
    );
    const round: AutoMovieVector3Tuple = V.sub(
      tube.at(place, direction + STEP.turn),
      tube.at(place, direction - STEP.turn),
    );
    // Every section turns the same way round the bone, so the order of the two states the outside. The way from the bone cannot, because at a tip the bone runs close to the skin.
    return V.unit(V.cross(along, round)) ?? tube.frame(place).front;
  };
  const last: number = endHumanNail(first, joints.length - 1 + to, (place) =>
    out(place, 90),
  );
  const placeAt = (share: number): number => first + share * (last - first);
  const edge: AutoMovieVector3Tuple = tube.at(last, 90);
  // All turns in a row beyond the free edge use the same dorsal chord.
  let previous: number | undefined;
  let distance: number = 1;
  const far = (share: number): number => {
    if (!(share > 1)) return Math.abs(2 * share - 1);
    const place = Math.min(tube.reach.to, placeAt(share));
    if (place !== previous) {
      distance = 1 + V.norm(V.sub(tube.at(place, 90), edge)) / wide;
      previous = place;
    }
    return distance;
  };
  return {
    wide,
    span,
    far,
    placeAt,
    distance: (share, x) => {
      const power: number = share < 0.5
        ? HUMAN_NAIL_BLUNT.root
        : HUMAN_NAIL_BLUNT.edge;
      return AutoMovieGeometryMath.pow(
        AutoMovieGeometryMath.pow(far(share), power) + AutoMovieGeometryMath.pow(Math.abs(x), power),
        1 / power,
      );
    },
    free: (share) => U.smoothstepBetween(0, 1, (share - FREE.from) / FREE.over),
    out,
  };
}

/** Last place of the plate: the one that the form states, or an earlier one where the skin has turned away from the middle of the plate. */
function endHumanNail(
  first: number,
  stated: number,
  out: (place: number) => AutoMovieVector3Tuple,
): number {
  const plate: AutoMovieVector3Tuple = out((first + stated) / 2);
  const last: number = V.dot(out(stated), plate) - TURN;
  if (last >= 0) return stated;
  // The middle faces its own way, and the skin at the stated end is known.
  return AutoMovieGeometryIllinois.root(
    (share) =>
      share === 0 ? 1 - TURN : share === 1 ? last : V.dot(out((first + stated) / 2 + share * (stated - first) / 2), plate) - TURN,
    0,
    1,
    END,
    SEARCHES,
  )! * (stated - first) / 2 + (first + stated) / 2;
}
