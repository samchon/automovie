import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { MAGAZINE_BUILD } from "./MAGAZINE_BUILD";

type Dimension = AutoMovieArchetypeMagazine.Dimension;
type Drawing = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>;
type Length = IDetailForm.Length<Dimension>;

/** Grooves pressed in either side: where each begins and ends, shares of the half depth. */
const GROOVES = [
  [-0.62, -0.34],
  [-0.06, 0.22],
  [0.5, 0.72],
] as const;

/** Corners that a fold rounds: what is left of its radius toward either side. */
const FOLD = [
  [0, 1],
  [0.076, 0.617],
  [0.293, 0.293],
  [0.617, 0.076],
  [1, 0],
] as const;

/** The folded and grooved box of a magazine and the inert round on top of a full one. */
export function drawMagazine(
  params: AutoMovieArchetypeMagazine.IParams,
): readonly Drawing[] {
  const width = quantity<Dimension>("width");
  const wall = quantity<Dimension>("wall");
  const curve = quantity<Dimension>("curve");
  const plate = quantity<Dimension>("basePlate");
  const length = quantity<Dimension>("length");
  const half = {
    x: difference(scaled(0.5, width), quantity<Dimension>("flange")),
    z: scaled(0.5, difference(quantity<Dimension>("depth"), curve)),
  };
  const waist = scaled(0.5, length);
  const front = quantity<Dimension>("front");
  const brim = difference(difference(length, wall), front);
  /** The middle of the box at its foot, at its waist and at the end of its front wall. */
  const foot = scaled(0.5, curve);
  const upper = quantity<Dimension>("upperCurve");
  const bent = difference(upper, foot);
  const top = difference(
    {
      operator: "/",
      left: { operator: "*", left: front, right: upper },
      right: difference(difference(length, wall), waist),
    },
    foot,
  );
  /** The box seen from above, its grooves pressed in by a share of the wall. */
  const section = (at: Length, pressed: number) => {
    const { x, z } = half;
    const flank = (side: 1 | -1) => GROOVES.flatMap(([from, to]) => [
      [from, 0], [from + 0.05, pressed], [to - 0.05, pressed], [to, 0],
    ] as const).map(([along, depth]) => ({
      x: sum(at, scaled(-side * along, z)), y: scaled(side, difference(x, scaled(depth, wall))),
    }));
    const corner = (u: 1 | -1, v: 1 | -1, back: boolean) =>
      (back ? [...FOLD].reverse() : FOLD).map(([a, b]) => ({
        x: sum(at, scaled(u, difference(z, scaled(a, wall)))),
        y: scaled(v, difference(x, scaled(b, wall))),
      }));
    return {
      type: "polygon" as const,
      points: [
        ...corner(1, 1, false),
        ...flank(1),
        ...corner(-1, 1, true),
        ...corner(-1, -1, false),
        ...flank(-1),
        ...corner(1, -1, true),
      ],
    };
  };
  const inside = (at: Length) => {
    const x = difference(half.x, wall);
    const z = difference(half.z, wall);
    return {
      type: "polygon" as const,
      points: ([[1, 1], [-1, 1], [-1, -1], [1, -1]] as const).map(([u, v]) =>
        ({ x: sum(at, scaled(u, z)), y: scaled(v, x) })),
    };
  };
  const height = difference(brim, plate);
  const bend = quotient(difference(waist, plate), height);
  /** A share of the way between two heights, with the middle that the box has there. */
  const lower = (share: number, pressed: number) => {
    const at = sum(scaled(1 - share, foot), scaled(share, bent));
    return {
      at: scaled(share, bend),
      section: section(at, pressed),
      holes: [inside(at)],
    };
  };
  const over = (share: number, pressed: number) => {
    const at = sum(scaled(1 - share, bent), scaled(share, top));
    return {
      at: sum(scaled(1 - share, bend), share),
      section: section(at, pressed),
      holes: [inside(at)],
    };
  };
  const body: Drawing = {
    part: "body",
    form: Sketch.sweep<Dimension>({
      correspondence: "parameter",
      spine: {
        points: [
          { x: 0, y: plate, z: 0 },
          { x: 0, y: brim, z: 0 },
        ],
        normal: { x: 0, y: 0, z: 1 },
      },
      stations: [
        lower(0, 0),
        lower(0.1, 0),
        lower(0.14, 0.5),
        lower(1, 0.5),
        over(0.7, 0.5),
        over(0.76, 0),
        over(1, 0),
      ],
    }),
  };
  if (!params.loaded) return [body];
  const { nose: ogive } = { ...MAGAZINE_BUILD, ...params.build };
  const radius = scaled(0.5, quantity<Dimension>("roundDiameter"));
  const tip = scaled(0.5, quantity<Dimension>("tipDiameter"));
  const whole = quantity<Dimension>("roundLength");
  const nose = quantity<Dimension>("noseLength");
  const mouth = difference(whole, nose);
  const between = (closed: number) => sum(
    scaled(closed, tip),
    scaled(1 - closed, radius),
  );
  const { along, closed } = ogive;
  return [body, {
    part: "round",
    // A plain foot with a groove over it, the case up to its mouth and the pointed end.
    form: Sketch.revolve<Dimension>([
      { x: 0, y: 0 },
      { x: scaled(0.92, radius), y: 0 },
      { x: radius, y: scaled(0.08, radius) },
      { x: radius, y: scaled(0.24, radius) },
      { x: scaled(0.86, radius), y: scaled(0.32, radius) },
      { x: scaled(0.86, radius), y: scaled(0.5, radius) },
      { x: radius, y: scaled(0.7, radius) },
      { x: radius, y: scaled(0.97, mouth) },
      { x: radius, y: mouth },
      { x: between(0.06), y: mouth },
      { x: between(0.45 * closed), y: sum(mouth, scaled(0.5 * along, nose)) },
      { x: between(closed), y: sum(mouth, scaled(along, nose)) },
      { x: between(0.5 + 0.5 * closed), y: sum(mouth, scaled(0.5 + 0.5 * along, nose)) },
      { x: tip, y: difference(whole, scaled(0.2, tip)) },
      { x: scaled(0.7, tip), y: whole },
      { x: 0, y: whole },
    ]),
  }];
}
