import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";

type Turned = readonly (readonly [radius: number, height: number])[];

/** A ringed collar and a drain, from their middles in radii of the tube. */
const FERRULE: Turned = [
  [1.035, -0.8],
  [1.15, -0.685],
  [1.15, -0.32],
  [1.058, -0.224],
  [1.058, 0.224],
  [1.15, 0.32],
  [1.15, 0.685],
  [1.035, 0.8],
];
const NIPPLE: Turned = [
  [0.45, -0.45],
  [0.45, -0.225],
  [0.315, -0.135],
  [0.315, 0.36],
  [0.248, 0.45],
];

/** A quarter turn from `+Z` to `+X` at every 22.5 degrees, in radii of the bend. */
const QUARTER: Turned = [
  [0, 0],
  [0.07612, 0.382683],
  [1 - Math.SQRT1_2, Math.SQRT1_2],
  [0.617317, 0.92388],
  [1, 1],
];

const FORWARD = { x: 0, y: 0, z: 1 } as const;
const BACKWARD = { x: 0, y: 0, z: -1 } as const;
const ACROSS = { x: 1, y: 0, z: 0 } as const;

/**
 * The bend of a tube from its own origin along `+Z` and round toward `+X`, as `bentTube`
 * declares it, with a ferrule where each straight run enters.
 */
export function drawBow<D extends string>(bow: {
  id: string;
  radius: IDetailForm.Length<D>;
  tube: IDetailForm.Length<D>;
  /** Whether it comes back beside itself, else it ends across. */
  half: boolean;
  ferrules?: boolean;
  /** Whether a lever closes a nipple that lets the water out, near its far end. */
  drain?: boolean;
}): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, D> {
  const { id, radius, tube, half, ferrules, drain } = bow;
  // Each straight run enters the bend a little way.
  const entry = scaled<D>(0.25, tube);
  const straight = (
    x: IDetailForm.Length<D>,
    z: IDetailForm.Length<D>,
    toward: IAutoMovieVector3,
  ) =>
    Sketch.tube<D>({
      start: { x, y: 0, z },
      runs: [{ toward, length: entry }],
      radius: tube,
    }).bodies;
  // The wide tube fits the circle itself, but not a curve through fewer of its points.
  const turn: Turned = half
    ? [
        ...QUARTER,
        ...QUARTER.slice(0, -1).reverse().map(([out, up]) => [2 - out, up] as const),
      ]
    : QUARTER;
  const bend = Sketch.sweep<D>({
    correspondence: "parameter",
    spine: {
      points: turn.map(([out, up]) => ({
        x: scaled(out, radius),
        y: 0,
        z: scaled(up, radius),
      })),
      normal: { x: 0, y: 1, z: 0 },
      tangents: { start: FORWARD, end: half ? BACKWARD : ACROSS },
    },
    stations: [
      {
        at: 0,
        section: {
          type: "superellipse",
          right: tube,
          left: tube,
          up: tube,
          down: tube,
          exponents: {
            upperRight: 2,
            upperLeft: 2,
            lowerLeft: 2,
            lowerRight: 2,
          },
        },
      },
    ],
  });
  const turned = (meridian: Turned) =>
    Sketch.revolve<D>(
      meridian.map(([across, along]) => ({
        x: scaled(across, tube),
        y: scaled(along, tube),
      })),
    );
  const ferrule = turned(FERRULE);
  const low = (out: number): IDetailForm.Length<D> => sum(
    scaled(1.95, radius),
    scaled(out, tube),
  );
  return {
    part: id,
    form: Sketch.group<D>([
      { form: bend },
      ...straight(0, scaled(-1, entry), FORWARD),
      ...(half ? straight(scaled(2, radius), 0, BACKWARD) : straight(radius, radius, ACROSS)),
      ...(ferrules ? [{ form: ferrule, turn: { x: 90 } }] : []),
      ...(ferrules && half ? [{ form: ferrule, offset: { x: scaled(2, radius) }, turn: { x: 90 } }] : []),
      ...(drain
        ? [
            {
              form: turned(NIPPLE),
              offset: { x: low(1.3), z: scaled(0.3, radius) },
              turn: { z: -90 },
            },
            {
              form: Sketch.bevel<D>({
                width: scaled(0.2, tube), height: scaled(0.7, tube), depth: scaled(0.8, radius), inset: scaled(0.04, tube),
              }),
              offset: { x: low(1.85), z: scaled(0.3, radius) },
            },
          ]
        : []),
    ]),
  };
}
