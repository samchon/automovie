import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { BORE_CONE } from "./BORE_CONE";

/** The mouldings of a cast tube at shares of its length, by how far each stands proud of its taper. */
const MOULDINGS: readonly (readonly [at: number, proud: number])[] = [
  [0, 0.94],
  [0.006, 1.03],
  [0.032, 1.03],
  [0.04, 0.99],
  [0.05, 1],
  [0.28, 1],
  [0.285, 1.025],
  [0.3, 1.025],
  [0.305, 1],
  [0.32, 0.975],
  [0.52, 0.975],
  [0.525, 1],
  [0.54, 1],
  [0.545, 0.96],
  [0.84, 0.94],
  [0.844, 0.975],
  [0.852, 0.975],
  [0.856, 0.94],
  [0.9, 0.95],
  [0.94, 1],
  [0.97, 1.07],
  [0.985, 1.08],
  [0.992, 1.04],
  [1, 1.03],
];

/** Turn a gun's tube along local Y from the breech at zero, with its rings and the swell of its muzzle. */
export function drawGunTube<D extends string>(
  { span, length, breech, muzzle, bore, bottom }: IGunTube<D>,
): IDetailForm.Form<D> {
  const wall = {
    samples: MOULDINGS,
    span: span ?? ([0, 1] as const),
    length,
    radii: [breech, muzzle],
  } as const;
  if (bottom === undefined)
    return {
      ...AutoMovieArchetypeSketch.revolve<D>([wall, { x: bore, y: length }, { x: bore, y: 0 }]),
      closed: true,
    };
  // A cut at the trunnions meets the chase at bore radius. Only the muzzle has a bevel.
  const lip = span === undefined
    ? [
        { x: scaled(1.08, bore), y: length },
        { x: bore, y: difference(length, scaled(0.08, bore)) },
      ]
    : [{ x: bore, y: length }];
  return AutoMovieArchetypeSketch.revolve<D>([
    { x: 0, y: 0 },
    wall,
    ...lip,
    { x: bore, y: sum(bottom, scaled(BORE_CONE, scaled(2, bore))) },
    { x: 0, y: bottom },
  ]);
}

/** The tube of a gun, whole or from one of its places along the tube to another. */
interface IGunTube<D extends string> {
  /** Shares of the whole length between which this piece lies. */
  readonly span?: readonly [from: IDetailForm.Length<D>, to: IDetailForm.Length<D>];

  /** Length of the piece and its outside radii at both of its ends. */
  readonly length: IDetailForm.Length<D>;
  readonly breech: IDetailForm.Length<D>;
  readonly muzzle: IDetailForm.Length<D>;

  /** Radius of the bore, and the solid metal below it. A piece without a bottom is open at both ends. */
  readonly bore: IDetailForm.Length<D>;
  readonly bottom?: IDetailForm.Length<D>;
}
