import { AutoMovieGeometryMath as M, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import type { IHumanTrunk } from "./IHumanTrunk";

type Point = AutoMovieVector3Tuple;

/**
 * Read the left half of the trunk once from the chest to the side of the neck, where the arms join it. The trunk is its own reflection, so
 * this one reading serves both arms and every step that lays them on it.
 *
 * @returns Nothing for a trunk without a chest or a neck.
 */
export function readHumanShoulderWall({ tube, form }: Pick<IHumanTrunk, "tube" | "form">): readHumanShoulderWall.IWall | undefined {
  const chest: number | undefined = form.stations.find(({ section }) => section === "chest")?.place;
  const neck: number | undefined = form.stations.find(({ level, also }) => level === "sideNeck" || also === "sideNeck")?.place;
  if (chest === undefined || neck === undefined || neck <= chest) return undefined;
  const count: number = Math.ceil((neck - chest) / PLACE) + 1;
  // One row below the chest closes the cut at its own height.
  const places: number[] = Array.from({ length: count + 1 }, (_, i) => chest + (neck - chest) * (i - 1) / (count - 1));
  const frames = places.map((place) => tube.frame(place));
  const bust = Math.max(chest, form.breast?.place ?? chest);
  return {
    chest,
    ...(form.shoulder && { shoulder: form.shoulder }),
    bust: (bust === chest ? frames[1]! : tube.frame(bust)).origin[1],
    columns: TURNS.map((turn) => places.map((place, i) => readHumanShoulderWall.at(tube, frames[i]!, place, turn))),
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
    const direction = Number.isInteger(turn) ? HUMAN_TAPE_DIRECTIONS[Math.abs(turn)] : undefined;
    const out = direction
      ? V.combine([[direction.cos, side], [turn < 0 || Object.is(turn, -0) ? -direction.sin : direction.sin, front]])
      : V.combine([[M.cos(turn * Math.PI / 180), side], [M.sin(turn * Math.PI / 180), front]]);
    const skin = tube.at(place, turn);
    const height = tube.bust?.(place, turn) ?? 0;
    return { skin, out, ribs: height === 0 ? skin : V.sub(skin, V.scale(out, height)) };
  }
}

/** Directions of the trunk's left half, in degrees, as its sketches have them. */
const TURNS: readonly number[] = Array.from({ length: 37 }, (_, i) => 5 * i - 90);
/** Own: way between two readings of the trunk, in bones, about that between two sketches. */
const PLACE: number = 0.04;
