import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import type { IHumanTrunk } from "./IHumanTrunk";
import { humanTrunkTurns } from "./humanTrunkTurns";

type Point = AutoMovieVector3Tuple;

/**
 * Read the left half of the trunk once from the chest to the side of the neck, where the arms join it. The trunk is its own reflection, so
 * this one reading serves both arms and every step that lays them on it.
 *
 * @returns Nothing for a trunk without a chest or a neck.
 */
export function readHumanShoulderWall(
  { tube, form, bust: tape }: Pick<IHumanTrunk, "tube" | "form" | "bust">,
): readHumanShoulderWall.IWall | undefined {
  const chest: number | undefined = form.stations.find(({ section }) => section === "chest")?.place;
  const neck: number | undefined = form.stations.find(({ level, also }) => level === "sideNeck" || also === "sideNeck")?.place;
  if (chest === undefined || neck === undefined || neck <= chest) return undefined;
  // Keep the same tape bearings and shoulder landmarks as the trunk
  // operand. Interpolate only within one interval of its section law.
  const turns = humanTrunkTurns(tape, tube.mound);
  const knots = new Set<number>([neck]);
  for (const { place } of form.stations)
    if (place > chest && place < neck) knots.add(place);
  for (const place of [form.breast?.place, tape?.side.place, tube.reach?.level?.until, tube.reach?.level?.turned])
    if (place !== undefined && place > chest && place < neck) knots.add(place);
  // One row below the chest closes the cut at its own height.
  const places: number[] = [chest - (neck - chest) / Math.ceil((neck - chest) / PLACE), chest];
  for (const to of [...knots].sort((a, b) => a - b)) {
    const from = places.at(-1)!;
    const steps = Math.ceil((to - from) / PLACE);
    for (let i = 1; i < steps; ++i) places.push(from + (to - from) * i / steps);
    places.push(to);
  }
  const frames = places.map((place) => tube.frame(place));
  const bust = Math.max(chest, form.breast?.place ?? chest);
  const columns: readHumanShoulderWall.IPoint[][] = Array.from(
    { length: turns.length },
    () => new Array<readHumanShoulderWall.IPoint>(places.length),
  );
  // Prepare the fitted section once for all bearings of each row.
  for (let i: number = 0; i < places.length; ++i) {
    const place: number = places[i]!;
    const frame = frames[i]!;
    for (let t: number = 0; t < turns.length; ++t)
      columns[t]![i] = readHumanShoulderWall.at(tube, frame, place, turns[t]!);
  }
  return {
    chest,
    places,
    ...(form.shoulder && { shoulder: form.shoulder }),
    bust: (bust === chest ? frames[1]! : tube.frame(bust)).origin[1],
    columns,
  };
}

export namespace readHumanShoulderWall {
  export interface IPoint {
    readonly skin: Point;
    /** The skin without the breast, which lies on it. */
    readonly ribs: Point;
    /** Unit way out along which the section measures the skin. */
    readonly out: Point;
  }
  export interface IWall {
    /** Material stations of the support rows, including the chest guards. */
    readonly places?: readonly number[];
    /** The line of the standing shoulder from the acromion to the side of the neck. */
    readonly shoulder?: IHumanTrunk["form"]["shoulder"];
    /** Place of the chest, in bones. */
    readonly chest: number;
    /** Height of the tape over the bust. */
    readonly bust: number;
    /** Points upwards in each direction of the left half. */
    readonly columns: readonly (readonly IPoint[])[];
  }

  export function at(tube: Pick<IHumanTrunk["tube"], "at" | "bust">, { side, front }: ReturnType<IHumanTrunk["tube"]["frame"]>, place: number, turn: number): IPoint {
    let cosT: number;
    let sinT: number;
    if (Number.isInteger(turn)) {
      const abs: number = Math.abs(turn);
      const direction = HUMAN_TAPE_DIRECTIONS[abs];
      if (direction) {
        cosT = direction.cos;
        sinT = turn < 0 || Object.is(turn, -0) ? -direction.sin : direction.sin;
      } else {
        const rad: number = turn * Math.PI / 180;
        cosT = AutoMovieGeometryMath.cos(rad);
        sinT = AutoMovieGeometryMath.sin(rad);
      }
    } else {
      const rad: number = turn * Math.PI / 180;
      cosT = AutoMovieGeometryMath.cos(rad);
      sinT = AutoMovieGeometryMath.sin(rad);
    }
    const ox: number = cosT * side[0] + sinT * front[0];
    const oy: number = cosT * side[1] + sinT * front[1];
    const oz: number = cosT * side[2] + sinT * front[2];
    const out: Point = [ox === 0 ? 0 : ox, oy === 0 ? 0 : oy, oz === 0 ? 0 : oz];
    const skin = tube.at(place, turn);
    const height = tube.bust?.(place, turn) ?? 0;
    return {
      skin,
      out,
      ribs: height === 0 ? skin : [skin[0] - ox * height, skin[1] - oy * height, skin[2] - oz * height],
    };
  }
}

/** Own: way between two readings of the trunk, in bones, about that between two sketches. */
const PLACE: number = 0.04;
