import type {
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { smaller } from "../authored-measures/smaller";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";

type Row<D extends string> = readonly IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, D>[];

/** Its standing line: shares of the way from one row to the next and of the width there. */
type Edge = readonly (readonly [up: number, inner: number, outer: number])[];

const LEG: Edge = [
  [0, 0.5, 1],
  [0.12, 0.52, 0.98],
  [0.3, 0.44, 0.8],
  [0.7, 0.3, 0.86],
  [1, 0.05, 1],
  [1.12, 0, 1],
];
const CROWN: Edge = [
  [0.1, 0, 0.98],
  [0.2, 0, 0.72],
  [0.32, 0, 0.74],
  [0.42, 0, 1.04],
  [0.55, 0, 1.06],
  [1, 0, 1],
];

/**
 * The bridge of a bowed instrument from the upright rows of its solid: two feet under an
 * arch, a waist cut in at both sides and the crown that carries the strings.
 */
export function drawBridge<D extends string>(
  rows: readonly Row<D>[],
): IDetailForm.Form<D> {
  // The corners of chamferedSection: the third lies farthest along X and the fifth along Y.
  const read = (row: Row<D>) => ({
    at: row[0]!.z,
    half: row[2]!.x,
    near: row[0]!.y,
    far: row[4]!.y,
  });
  const foot = read(rows[0]!);
  const waist = read(rows.length > 2 ? rows[1]! : rows[0]!);
  const crown = read(rows.at(-1)!);
  const wall = (
    from: typeof foot,
    to: typeof foot,
    edge: Edge,
    side: 1 | -1,
  ) => {
    const mix = (
      share: IDetailForm.Length<D>,
      a: IDetailForm.Length<D>,
      b: IDetailForm.Length<D>,
    ) =>
      sum(a, scaled(share, difference(b, a)));
    return AutoMovieArchetypeSketch.loft<D>(edge.map(([up, inner, outer]) => {
      const half = mix(smaller<D>(up, 1), from.half, to.half);
      const near = mix(smaller<D>(up, 1), from.near, to.near);
      const far = mix(smaller<D>(up, 1), from.far, to.far);
      const edges = [scaled(scaled<D>(side, inner), half), scaled(scaled<D>(side, outer), half)] as const;
      const [left, right] = side === 1 ? edges : [edges[1], edges[0]];
      return AutoMovieArchetypeSketch.section<D>(mix(up, from.at, to.at), [
        { point: [near, left], corner: true }, { point: [far, left], corner: true },
        { point: [far, right], corner: true }, { point: [near, right], corner: true },
      ]);
    }), {
      // The sections follow each other along `v x u`, which is Z.
      type: "straight", origin: { x: 0, y: 0, z: 0 }, u: { x: 0, y: 1, z: 0 }, v: { x: 1, y: 0, z: 0 },
    });
  };
  return AutoMovieArchetypeSketch.group<D>(
    ([1, -1] as const).flatMap((side) => [
      { form: wall(foot, waist, LEG, side) },
      { form: wall(waist, crown, CROWN, side) },
    ]),
  );
}
