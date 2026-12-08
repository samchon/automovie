import { AutoMovieEngineLoftPoint } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1Nails,
  IAutoMovieHumanNail,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieViewLoft,
} from "@automovie/interface";

import { humanConicLoftCreate } from "../../conic/conic-loft/humanConicLoftCreate";
import { humanNailCreate } from "../nail/humanNailCreate";
import { HUMAN_F1_NAILS_CHORD_MM } from "./HUMAN_F1_NAILS_CHORD_MM";
import { HUMAN_F1_NAILS_ROWS } from "./HUMAN_F1_NAILS_ROWS";
import { humanF1NailsNames } from "./humanF1NailsNames";

/**
 * One digit's nail from its placed family and the frames at the pose.
 *
 * @param family The digit's family at the pose, without its bed.
 * @param frames Every segment's frame at the pose.
 */
export function humanF1NailsCreate(family: IAutoMovieHumanConicLoft.IFamily, frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>): IAutoMovieHumanF1Nails.IMade {
  const row: IAutoMovieHumanF1Nails.IRow | undefined = HUMAN_F1_NAILS_ROWS.find(
    (r: IAutoMovieHumanF1Nails.IRow): boolean => r.digit === family.name,
  );
  if (row === undefined) throw new Error("f1 has no nail row for " + family.name);
  const frame: IAutoMovieHumanSegmentFrame | undefined = frames.get(
    row.segment,
  );
  if (frame === undefined) throw new Error("f1 has no segment " + row.segment);
  function flip(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return [-a[0], -a[1], -a[2]];
  }
  const segment: IAutoMovieHumanNail.IFrame = row.hand
    ? {
        origin: frame.origin,
        distal: flip(frame.axes[1]),
        dorsal: flip(frame.axes[0]),
      }
    : { origin: frame.origin, distal: frame.axes[0], dorsal: frame.axes[1] };
  const from: number = family.knots[0]!;
  const to: number = family.knots.at(-1)!;
  const end: number = family.tips?.[1]?.tip ?? to;
  // The skin from a little before the last joint to the tip, read once on a net `SKIN.station` mm by `2 pi / SKIN.phases` rad and
  // bilinear between its points: the law asks for some hundred thousand points, and on a digit, whose skin turns on radii of 5 mm
  // and more, a chord that long stands `SKIN.station^2 / (8 * 5)`, 2 micrometres, off the skin.
  const centres: AutoMovieVector3Tuple[] = family.centres;
  let joint: number = 0;
  for (let k: number = 0; k + 2 < centres.length; ++k) joint += Math.hypot(centres[k + 1]![0] - centres[k]![0], centres[k + 1]![1] - centres[k]![1], centres[k + 1]![2] - centres[k]![2]);
  const first: number = Math.max(from, joint - SKIN.before);
  const count: number = Math.ceil(to - first) + 1;
  const loft: IAutoMovieViewLoft.IResult = humanConicLoftCreate(
    family,
    Array.from(
      { length: count },
      (_: unknown, i: number): number => first + ((to - first) * i) / (count - 1),
    ),
  );
  if (loft.chain === null) throw new Error("f1's " + family.name + " does not loft for its nail");
  const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> = loft.chain;
  const { plate, bed }: { plate: string; bed: string } = humanF1NailsNames(
    family.name,
  );

  const rows: number = Math.ceil((end - first) / SKIN.station) + 1;
  const pitch: number = (end - first) / (rows - 1);
  const net: AutoMovieVector3Tuple[][] = Array.from(
    { length: rows },
    (_, i) => {
      const station = i === rows - 1 ? end : first + pitch * i;
      const at = AutoMovieEngineLoftPoint.sampler(chain, station);
      return Array.from({ length: SKIN.phases }, (_, j) =>
        at((2 * Math.PI * j) / SKIN.phases),
      );
    },
  );
  function point(station: number, phase: number): AutoMovieVector3Tuple {
    const a: number = Math.max(
      0,
      Math.min(rows - 1, (station - first) / pitch),
    );
    const i: number = Math.min(rows - 2, Math.floor(a));
    const turn: number = phase / (2 * Math.PI);
    const b: number = (turn - Math.floor(turn)) * SKIN.phases;
    const j: number = Math.floor(b) % SKIN.phases;
    const [s, t]: [number, number] = [a - i, b - Math.floor(b)];
    const [p, q, r, w]: AutoMovieVector3Tuple[] = [
      net[i]![j]!,
      net[i]![(j + 1) % SKIN.phases]!,
      net[i + 1]![j]!,
      net[i + 1]![(j + 1) % SKIN.phases]!,
    ];
    const blend = (k: 0 | 1 | 2): number =>
      (1 - s) * ((1 - t) * p![k] + t * q![k]) + s * ((1 - t) * r![k] + t * w![k]);
    return [blend(0), blend(1), blend(2)];
  }
  return {
    row,
    nail: humanNailCreate(
      plate,
      bed,
      segment,
      { point, first, tip: end },
      row.proportions,
      3 * HUMAN_F1_NAILS_CHORD_MM,
      TURN,
    ),
  };
}

/**
 * The net a digit's skin is read on for its nail: its station step, mm, its phases round, and how far before the last joint it starts, mm.
 */
const SKIN: ISkin = { station: 0.25, phases: 360, before: 3 };

/**
 * How far a digit's nail may turn about its long axis from its distal segment's frame, rad: the spread of the prior the skin's
 * levelling is weighed against (`AutoMovieHumanNail.create`).
 *
 * A nail's roll is the distal bone's, and the skin tells it only as far as the digit's back is flat across. No normal axial
 * rotation by ray was found published. This is the root mean square of seven nail tilts against their segments' frames read on
 * one person, f1's reference: 10 degrees on the index finger, 6 on the thumb, 16.5 on the little finger, 8 on the third toe, 1.8
 * on the ring finger, 1.4 on the middle finger and 2 on the big toe, which is 8.3 degrees. It is an estimate from one person, this
 * hand's little finger among the seven. It is a spread only: no digit's own tilt places that digit's nail. A digit whose back is
 * round keeps its segment's frame, which is known to miss by the digit's own axial turn until the frames carry it.
 */
const TURN: number = 0.145;

interface ISkin {
  station: number;
  phases: number;
  before: number;
}
