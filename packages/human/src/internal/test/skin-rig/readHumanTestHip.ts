import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { sliceHumanSkin } from "../../profile-loft/limb/sliceHumanSkin";
import type { IHumanTestBody } from "./IHumanTestBody";
import type { IHumanTestHip } from "./IHumanTestHip";
import { readHumanHip } from "./readHumanHip";

type Rows = readonly (readonly AutoMovieVector3Tuple[])[];

/** Degrees from the side to the front at which the outline from the thigh to the waist is followed. */
const LINES: readonly number[] = [-60, -30, 0, 30, 60];
/** Length of the outline on each side of a level over which its slope is taken, in millimetres. */
const SPAN: number = 10;
/** Levels of the course between the fold of the buttock and the waist. */
const COURSE: number = 20;

/** Read the hip of a body before its parts are joined, on the trunk and both thighs together. */
export function readHumanTestHip({ joints, body, sketches: { trunk, leg, "leg.right": other } }: IHumanTestBody): IHumanTestHip {
  const [torso, thigh]: [Rows, Rows] = [trunk!.rows, leg!.rows];
  const [parts, right]: [readonly Rows[], readonly Rows[]] = [[torso, thigh], [other?.rows ?? thigh]];
  const { glutealFurrowHeight: furrow, buttockHeight, waistHeight: waist } = body;
  /** How far a skin stands out from the middle of the hips in one direction. */
  const outAt = (own: readonly Rows[], level: number, line: number, mirror: boolean = false): number => {
    const turn: number = line * Math.PI / 180;
    const [x, z]: [number, number] = [AutoMovieGeometryMath.cos(turn), AutoMovieGeometryMath.sin(turn)];
    return Math.max(...sliceHumanSkin(level, mirror ? own.slice(1) : own, mirror ? [torso] : []).map((point) => point[0] * x + point[1] * z));
  };
  const alongAt = (level: number): number[] => sliceHumanSkin(level, parts, right).map(([, z]) => z);
  const levels: number[] = Array.from({ length: Math.floor(waist - furrow) }, (_, i) => furrow + i);
  const backs: number[] = levels.map((level) => Math.min(...alongAt(level)));
  // A sketch lies on the seat itself, so a wall behind the person touches that one level.
  const seat: number = levels[backs.indexOf(Math.min(...backs))]!;
  const low: number = (joints.leftUpperLeg![1] + joints.leftLowerLeg![1]) / 2;
  return {
    seat,
    sizes: readHumanHip(seat, parts, right),
    highHip: readHumanHip((buttockHeight + waist) / 2, parts, right)[0],
    turns: [parts, ...(other ? [[torso, other.rows]] : [])].flatMap((side, index) => LINES.map((line) => {
      const out: number[] = Array.from({ length: Math.floor(waist - low) + 1 }, (_, i) => outAt(side, low + i, line, index === 1));
      const turns: IHumanTestHip.ITurn[] = out.slice(SPAN, -SPAN).map((at, i) => ({ line: index ? 180 - line : line, level: low + SPAN + i, change: (out[i + 2 * SPAN]! - 2 * at + out[i]!) / SPAN }));
      return turns.reduce((far, one) => (Math.abs(one.change) > Math.abs(far.change) ? one : far));
    })),
    course: Array.from({ length: COURSE + 1 }, (_, i) => {
      const level: number = furrow + i * (waist - furrow) / COURSE;
      const along: number[] = alongAt(level);
      return {
        level, sizes: readHumanHip(level, parts, right), back: Math.min(...along), front: Math.max(...along),
        over: LINES.map((line) => outAt([thigh], level, line) - outAt([torso], level, line)),
      };
    }),
  };
}
