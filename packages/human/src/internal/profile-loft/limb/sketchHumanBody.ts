import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { HUMAN_HEAD_REACH } from "./HUMAN_HEAD_REACH";
import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import type { HumanLimbTape } from "./HumanLimbTape";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { leanHumanLimb, sinkHumanLimb, yieldHumanTrunk } from "./joinHumanLimb";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";

type ISketch = AutoMovieGeometryLoftAssembly.ISketch;

/** Finest cell of the body's skin in millimetres. */
const DETAIL: number = 5.6;

/** Two sketches lie this far apart at most, in millimetres. The narrowest muscle spans two steps. */
const STEP: number = 13;
/** Places at which the distance to the next sketch is looked for, in bones. */
const SEARCH: number = 0.01;

/** Points of half a sketch of the trunk, from the back to the front. */
const HALF: number = 37;

/** The point that closes an end lies this share of the end's radius beyond it. */
const DOME: number = 0.35;

/** Skins are looked for this many times as far apart as they may lie to be one, where their bell has fallen to 0.2 %. */
const LOOK: number = 2.5;
const ROUNDS: number = 24;

/** The front axis of the trunk and of every limb starts straight ahead. */
const AHEAD: AutoMovieVector3Tuple = [0, 0, 1];

/**
 * Draw the trunk, an arm and a leg of one person from the girths, and join them
 * and the head.
 *
 * A limb and the trunk are one skin in the band between them. It passes from
 * the trunk's skin to the limb's, so neither a groove nor an edge shows. Past
 * the band each of the two dives under the other.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward. `leftShoulder` is the clavicle's joint with the breastbone.
 * @param tables Parts that stand on the person already. The arm goes on into the `hand` and the leg into the `foot`.
 * @returns The three parts, and the head with its root on the trunk's skin.
 */
export function sketchHumanBody(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, body: Pick<IAutoMovieHumanBodyMeasures, HumanLimbTape>,
  tables: Readonly<Record<"head" | "hand" | "foot", ISketch>>,
): Readonly<Record<"trunk" | "arm" | "leg" | "head", ISketch>> {
  const at = (names: readonly string[]): AutoMovieVector3Tuple[] => names.map((name) => {
    const joint: AutoMovieVector3Tuple | undefined = joints[name];
    if (!joint) throw new RangeError(`Missing joint: ${name}`);
    return joint;
  });
  const trunk: IHumanLimbTube = prepareHumanLimbTube(HUMAN_TRUNK_FORM, at(["hips", "spine", "chest", "neck", "atlas"]), AHEAD, body);
  const arm: IHumanLimbTube = prepareHumanLimbTube(HUMAN_ARM_FORM,
    at(["leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand"]), AHEAD, body);
  const leg: IHumanLimbTube = prepareHumanLimbTube(HUMAN_LEG_FORM, at(["leftUpperLeg", "leftLowerLeg", "leftFoot"]), AHEAD, body);
  return {
    trunk: drawTrunk(trunk, [arm, leg]), arm: drawLimb(arm, trunk, tables.hand), leg: drawLimb(leg, trunk, tables.foot),
    head: seatHead(tables.head, trunk, body.neckCircumference / (2 * Math.PI)),
  };
}

function drawTrunk(trunk: IHumanLimbTube, limbs: readonly IHumanLimbTube[]): ISketch {
  const turns: number[] = Array.from({ length: HALF }, (_, i) => -90 + 180 * i / (HALF - 1));
  const rows: AutoMovieVector3Tuple[][] = placesOf(trunk, turns).map((place) => {
    const half: AutoMovieVector3Tuple[] = turns.map((turn, i) => {
      const bare: AutoMovieVector3Tuple = trunk.at(place, turn);
      const { out } = trunk.bearing(bare, place);
      let point: AutoMovieVector3Tuple = bare;
      for (const limb of limbs) {
        const beside: number | null = limb.placeOf(point);
        if (beside === null) continue;
        const { direction, out: way } = limb.bearing(point, beside);
        point = V.add(point, V.scale(way, yieldHumanTrunk(limb, beside, direction, limb.over(point, beside), V.dot(way, out))));
      }
      const [x, y, z] = V.add(point, V.scale(out, -sinkHumanLimb(trunk, place, turn)));
      return [i === 0 || i === HALF - 1 ? 0 : x, y, z];
    });
    return [...half, ...half.slice(1, -1).reverse().map(([x, y, z]): AutoMovieVector3Tuple => [-x, y, z])];
  });
  return { detail: DETAIL, rows, start: dome(rows[0]!, rows[1]!), end: dome(rows.at(-1)!, rows.at(-2)!) };
}

function drawLimb(limb: IHumanLimbTube, trunk: IHumanLimbTube, { rows: rest, corners, end }: ISketch): ISketch {
  // The points go on in the directions of the first sketch of the hand or the foot.
  const turns: number[] = rest[0]!.map((point) => limb.bearing(point, limb.placeOf(point) ?? limb.reach.to).direction);
  const rows: AutoMovieVector3Tuple[][] = placesOf(limb, turns).map((place) => turns.map((turn) => {
    const bare: AutoMovieVector3Tuple = limb.at(place, turn);
    const { out } = limb.bearing(bare, place);
    const beside: number | null = trunk.placeOf(bare);
    const gap: number | null = beside === null ? null : gapTo(trunk, bare, out, LOOK * limb.reach.near * limb.girdle);
    const lean: number = gap === null ? 0 : leanHumanLimb(limb, place, gap, V.dot(out, trunk.bearing(bare, beside!).out));
    return V.add(bare, V.scale(out, lean - sinkHumanLimb(limb, place, turn)));
  }));
  return { detail: DETAIL, rows: [...rows, ...rest], corners, start: dome(rows[0]!, rows[1]!), end };
}

/** The head's root passes into the trunk's skin. Places count along the trunk. */
function seatHead(head: ISketch, trunk: IHumanLimbTube, girdle: number): ISketch {
  const seat: Pick<IHumanLimbTube, "reach" | "girdle"> = { reach: HUMAN_HEAD_REACH, girdle };
  return { ...head, rows: head.rows.map((row) => row.map((point) => {
    const place: number | null = trunk.placeOf(point);
    if (place === null || place >= HUMAN_HEAD_REACH.to) return point;
    const { direction, out } = trunk.bearing(point, place);
    return V.add(point, V.scale(out, leanHumanLimb(seat, place, -trunk.over(point, place), 1) - sinkHumanLimb(seat, place, direction)));
  })) };
}

/** Places of the sketches along a limb, as far apart as the skin allows. */
function placesOf({ reach: { from, to }, at }: IHumanLimbTube, turns: readonly number[]): number[] {
  const places: number[] = [from];
  let last: AutoMovieVector3Tuple[] = turns.map((turn) => at(from, turn));
  for (let step: number = 1; from + step * SEARCH < to; ++step) {
    const place: number = from + step * SEARCH;
    const row: AutoMovieVector3Tuple[] = turns.map((turn) => at(place, turn));
    if (row.every((point, i) => V.norm(V.sub(point, last[i]!)) < STEP)) continue;
    places.push(place);
    last = row;
  }
  return places;
}

/** Way from a point to the skin of a tube, or null if it is farther than `reach`. */
function gapTo(tube: IHumanLimbTube, point: AutoMovieVector3Tuple, way: AutoMovieVector3Tuple, reach: number): number | null {
  const over = (step: number): number | null => {
    const at: AutoMovieVector3Tuple = V.add(point, V.scale(way, step));
    const place: number | null = tube.placeOf(at);
    return place === null ? null : tube.over(at, place);
  };
  const start: number | null = over(0);
  if (start === null || start === 0) return start;
  let [low, high]: [number, number] = [0, -Math.sign(start) * reach];
  const far: number | null = over(high);
  if (far === null || far * start > 0) return null;
  let [below, above]: [number, number] = [start, far];
  let held: number = 0;
  for (let round: number = 0; round < ROUNDS; ++round) {
    const step: number = low + (high - low) * below / (below - above);
    const now: number | null = over(step);
    if (now === null) return null;
    if (Math.abs(now) < 1e-4) return step;
    if (now * start > 0) {
      [low, below] = [step, now];
      if (held > 0) above /= 2;
      held = 1;
    } else {
      [high, above] = [step, now];
      if (held < 0) below /= 2;
      held = -1;
    }
  }
  return (low + high) / 2;
}

/** Point that closes the end of a loft beyond its last row. */
function dome(row: readonly AutoMovieVector3Tuple[], before: readonly AutoMovieVector3Tuple[]): AutoMovieVector3Tuple {
  const mean = (points: readonly AutoMovieVector3Tuple[]): AutoMovieVector3Tuple =>
    V.scale(points.reduce((sum, point) => V.add(sum, point), [0, 0, 0]), 1 / points.length);
  const middle: AutoMovieVector3Tuple = mean(row);
  const size: number = row.reduce((sum, point) => sum + V.norm(V.sub(point, middle)), 0) / row.length;
  return V.add(middle, V.scale(V.unit(V.sub(middle, mean(before))) ?? [0, 0, 0], DOME * size));
}
