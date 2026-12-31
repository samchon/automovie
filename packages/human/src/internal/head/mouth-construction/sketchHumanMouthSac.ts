import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanOralCavitySection,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import { findHumanArchTurns } from "./findHumanArchTurns";
import { foldHumanArch } from "./foldHumanArch";
import { humanCrownReach } from "./humanCrownReach";
import { humanMouthCell } from "./humanMouthCell";

/**
 * Draw the lining of the mouth round a person's own teeth, gums and tongue, in
 * millimetres.
 *
 * Its wall stands outside the gums all along the arches, so the lips and the cheeks
 * lie on the teeth. Both sides have one form (`foldHumanArch`). Outwards as well as
 * where it turns above and below, it keeps one mucosa from the upper gum and half of
 * one from the lower, as the vestibule does (`humanMouthCreate`). Between the arches the roof and the floor are those of the
 * oral cavity (`humanOralCavity`).
 *
 * The sketches run forward from the root of the tongue through the
 * transverse sections as far as the canine. Beyond it they follow the
 * wall, whose edges are rounded with the height of the attached gum.
 *
 * ESTIMATE. The outlines between these places are straight lines with rounded
 * corners. Bounds: the gums and the tongue lie inside, the skin outside.
 *
 * @param mouth The teeth and the cavity behind them.
 * @param accuracy Greatest distance between the mesh and the lining, millimetres.
 */
export function sketchHumanMouthSac(
  { teeth, cavity, pharynx }: Pick<IAutoMovieHumanOralAnatomy, "teeth" | "cavity" | "pharynx">,
  accuracy: number,
): AutoMovieGeometryLoftAssembly.ISketch {
  const [upperRow, lowerRow] = [
    foldHumanArch(teeth, "upper"),
    foldHumanArch(teeth, "lower"),
  ];
  const [upperTurns, lowerTurns] = [
    findHumanArchTurns(upperRow),
    findHumanArchTurns(lowerRow),
  ];
  const [upper, lower]: [IStation[], IStation[]] = [
    upperRow.map(readStation),
    lowerRow.map(readStation),
  ];
  const [incisor, below]: [IStation, IStation] = [upper[0]!, lower[0]!];

  // A sketch across the mouth is one half, from the middle of the roof round the
  // wall to the middle of the floor.
  const across = (
    top: Omit<IStation, "edge">,
    bottom: Omit<IStation, "edge">,
    roof: number,
    floor: number,
  ): AutoMovieVector2Tuple[] => drawHalf(
    [
      [0, roof],
      [top.inner / 2, roof],
      [top.middle, top.gum],
      [top.wall, top.fornix],
    ],
    [
      [bottom.wall, bottom.fornix],
      [bottom.middle, bottom.gum],
      [bottom.inner, floor],
      [0, floor],
    ],
  );
  const reflect = (left: AutoMovieVector3Tuple[]): AutoMovieVector3Tuple[] => [
    ...left,
    ...left.slice(1, -1).reverse().map(([x, y, z]): AutoMovieVector3Tuple => [x, y, -z]),
  ];
  const ring = (
    half: readonly AutoMovieVector2Tuple[], depth: (
      side: number,
      height: number,
    ) => number,
  ): AutoMovieVector3Tuple[] => {
    const left: AutoMovieVector3Tuple[] = half.map(([side, height]) => [
      depth(side, height),
      height,
      -side,
    ]);
    return reflect(left);
  };

  // Each transverse section recedes at the sides in proportion to the
  // square of the distance from the midline, in units of its half width.
  const root = cavity.at(-1)!;
  const forward = (
    section: IAutoMovieHumanOralCavitySection,
    side: number,
  ): number => {
    const share = side / section.width;
    return section.x - section.sweep * share * share;
  };
  const roof = root.y + root.up;
  const floor = root.y - root.down;
  const rows: AutoMovieVector3Tuple[][] = [
    ring(
      drawHalf(
        [
          [0, roof],
          [root.width, roof],
        ],
        [
          [root.width, floor],
          [0, floor],
        ],
        Infinity,
        root.y,
      ),
      (side) => forward(root, side),
    ),
  ];
  // Carry every section through the canine. Returning to a premolar
  // wall after the last transverse cut would fold the cheek back.
  for (let i = cavity.length - 2; i >= 0; --i) {
    const section = cavity[i]!;
    const { x, y, up, down, width } = section;
    const top = readArch(upper, x);
    const bottom = readArch(lower, x);
    rows.push(
      ring(
        across(
          { ...top, wall: Math.max(top.wall, width) },
          { ...bottom, wall: Math.max(bottom.wall, width) },
          y + up,
          y - down,
        ),
        (side) => forward(section, side),
      ),
    );
  }

  const [top, bottom]: [IStation, IStation] = [
    upper[upperTurns.corner]!,
    lower[lowerTurns.corner]!,
  ];

  // From the lingual side of the incisors forward the sketches follow the wall.
  // The upper crowns hang in front of the lower ones, so the wall transitions
  // C1-smoothly across the incisal edge before turning to the lower arch.
  // Below the lower necks it goes back with the gum, whose half thickness runs
  // out there. It keeps before the cut at the canine, so the front never folds
  // over that cut: less than 9 / 16 of the room before it is taken.
  const cut: number = upperRow[upperTurns.corner]!.neck[0];
  const recess: number = FORNIX_RECESS * HUMAN_MOUTH_PRIOR_MUCOSA;
  const thins: number = below.neck - FULL_GUM * HUMAN_MOUTH_PRIOR_GINGIVA;
  const wall = (side: number, height: number): number => {
    const crown: number = AutoMovieGeometryUnitStepOperations.smoothstep(Math.max(
      0,
      Math.min(
        1,
        (incisor.neck - height) / (incisor.neck - incisor.edge.height),
      ),
    ));
    const share: number = AutoMovieGeometryUnitStepOperations.smoothstep(Math.max(
      0,
      Math.min(1, (height - below.neck) / (incisor.edge.height - below.neck)),
    ));
    const fornixDrop: number = AutoMovieGeometryUnitStepOperations.smoothstep(Math.max(
      0,
      Math.min(1, (thins - height) / (thins - below.fornix)),
    ));
    const outer: number = (1 -
      crown) * readWall(upper, side, (at) => at.x) +
      crown * readWall(upper, side, (
      at,
    ) => at.edge.x);
    const gum: number = readWall(lower, side, (at) => at.x);
    const back: number = recess * fornixDrop *
      AutoMovieGeometryUnitStepOperations.smoothstep(Math.max(0, Math.min(1, (gum - cut) / (2 * recess))));
    return (1 - share) * (gum - back) + share * outer;
  };
  const front: AutoMovieVector2Tuple[] = drawHalf(
    [
      [0, incisor.fornix],
      [top.wall, top.fornix],
    ],
    [
      [bottom.wall, bottom.fornix],
      [0, below.fornix],
    ],
  );
  const centre: number = (incisor.fornix + below.fornix) / 2;
  const reach: number = Math.max(...front.map(([side]) => side));
  const rise: number = incisor.fornix - centre;
  const radius: number = HUMAN_MOUTH_PRIOR_GINGIVA;
  const inset = (angle: number): AutoMovieVector2Tuple => [
    radius * (1 - AutoMovieGeometryMath.cos(angle)),
    radius * (1 - AutoMovieGeometryMath.sin(angle)),
  ];
  // The canine cut already owns the outer wall. On the first front
  // row advance half an angular step there, easing quadratically back
  // to the full depth of the turn at the midline. Keep each meridian's
  // original share as it rounds the gum, then close the anterior cap
  // with strictly monotonic, non-coplanar forward stations into `end`.
  const turns: readonly (readonly [distance: number, back: number, uniform: boolean] | undefined)[] = [
    undefined,
    [...inset(Math.PI / 4), false],
    [radius, CAP_STEP * radius, false],
    [(rise + radius) / 2, -CAP_STEP * radius, true],
  ];
  for (const turn of turns) {
    const left: AutoMovieVector3Tuple[] = front.map(([side, height]): AutoMovieVector3Tuple => {
      const share: number = side / reach;
      const square: number = share * share;
      const [distance, back, uniform]: readonly [number, number, boolean] =
        turn ?? [...inset(Math.PI / 8 * square), false];
      const z: number = side * (1 - distance / bottom.wall);
      const y: number = centre + (height - centre) * (1 - distance / rise);
      return [wall(z, y) - back * (uniform ? 1 : 1 - square), y, -z];
    });
    rows.push(reflect(left));
  }
  // Anchor the closing pole strictly ahead of every point on the last anterior
  // cap ring so proclined incisors or overjet never invert the cap into a cavity.
  let capFront: number = wall(0, centre);
  for (const [x] of rows.at(-1)!)
    if (x > capFront) capFront = x;
  // At the front the lining rolls around the attached gum, a tighter
  // bend than the molar arch. For a permitted sag h on radius R the
  // squared chord is 4 (R² - (R - h)²) = 8 h (R - h / 2).
  const bend: number = Math.min(radius, upper.at(-1)!.wall);
  const sag: number = Math.min(accuracy, bend);
  return {
    detail: humanMouthCell(bend - sag / 2, sag),
    start: [pharynx[0], pharynx[1], 0],
    end: [capFront + CAP_END * radius, centre, 0],
    rows,
  };
}

/** The lining beside one tooth of a row. Lengths across the mouth are distances from the midline. */
interface IStation {
  /** Place forward of the wall outside the gum, and of the tooth's neck in height. */
  readonly x: number;
  readonly neck: number;
  /** Outer wall, middle of the tooth and lingual face of the gum. */
  readonly wall: number;
  readonly middle: number;
  readonly inner: number;
  /** Heights at which the attached gum ends and the wall turns. */
  readonly gum: number;
  readonly fornix: number;
  /** Wall outside the crown's edge or cusps. */
  readonly edge: { readonly x: number; readonly height: number };
}

function readStation(
  { jaw, neck, axis, out, crown }: IAutoMovieHumanToothPlacement,
): IStation {
  const height: number = humanCrownReach(crown);
  const half: number = (crown.depth + HUMAN_MOUTH_PRIOR_MUCOSA) / 2;
  const [away, turn]: [number, number] = jaw === "upper"
    ? [1, HUMAN_MOUTH_PRIOR_MUCOSA]
    : [-1, HUMAN_MOUTH_PRIOR_MUCOSA / 2];
  const reach: number = half + turn;
  return {
    x: neck[0] + reach * out[0],
    neck: neck[1],
    wall: neck[2] + reach * out[2],
    middle: neck[2],
    inner: neck[2] - half * out[2],
    gum: neck[1] + away * HUMAN_MOUTH_PRIOR_GINGIVA,
    fornix: neck[1] + away * (HUMAN_MOUTH_PRIOR_GINGIVA + turn),
    // The gum ends at the neck, so the wall lies nearer by its thickness over the crown's edge.
    edge: {
      x: neck[0] + (reach - HUMAN_MOUTH_PRIOR_MUCOSA / 2) * out[0] + height * axis[0],
      height: neck[1] + height * axis[1],
    },
  };
}

/** The lining beside an arch at a place forward. Past its last tooth the arch runs on straight. */
function readArch(
  arch: readonly IStation[],
  x: number,
): Omit<IStation, "edge"> {
  let k: number = 0;
  while (k + 2 < arch.length && arch[k + 1]!.x > x) ++k;
  const [a, b]: [IStation, IStation] = [arch[k]!, arch[k + 1]!];
  const share: number = Math.max(0, Math.min(1, (a.x - x) / (a.x - b.x)));
  const mix = (name: Exclude<keyof IStation, "edge">): number => (1 -
    share) * a[name] +
    share * b[name];
  return {
    x,
    neck: mix("neck"),
    wall: mix("wall"),
    middle: mix("middle"),
    inner: mix("inner"),
    gum: mix("gum"),
    fornix: mix("fornix"),
  };
}

/** A place forward along the wall at a distance from the midline. Between the central incisors it runs straight across. */
function readWall(
  arch: readonly IStation[],
  side: number,
  forward: (station: IStation) => number,
): number {
  if (side <= arch[0]!.wall) return forward(arch[0]!);
  let k: number = 0;
  while (k + 2 < arch.length && arch[k + 1]!.wall < side) ++k;
  const [a, b]: [IStation, IStation] = [arch[k]!, arch[k + 1]!];
  return forward(a) +
    (forward(b) -
    forward(a)) * (side -
    a.wall) / (b.wall -
    a.wall);
}

/**
 * Round the corners of a half outline and place an equal number of points on its
 * upper and lower part. The two parts meet in the middle of the wall.
 */
function drawHalf(
  above: readonly AutoMovieVector2Tuple[], below: readonly AutoMovieVector2Tuple[],
  radius: number = HUMAN_MOUTH_PRIOR_GINGIVA,
  centre?: number,
): AutoMovieVector2Tuple[] {
  const [a, b]: [AutoMovieVector2Tuple, AutoMovieVector2Tuple] = [
    above.at(-1)!,
    below[0]!,
  ];
  const middle: AutoMovieVector2Tuple = [
    (a[0] + b[0]) / 2,
    centre ?? (a[1] + b[1]) / 2,
  ];
  return [
    ...spread(round([...above, middle], radius)),
    ...spread(round([middle, ...below], radius)).slice(1),
  ];
}

/** Replace every corner by the parabola that leaves both its lines at one distance. */
function round(
  line: readonly AutoMovieVector2Tuple[],
  radius: number,
): AutoMovieVector2Tuple[] {
  const out: AutoMovieVector2Tuple[] = [line[0]!];
  for (let i = 1; i + 1 < line.length; ++i) {
    const at: AutoMovieVector2Tuple = line[i]!;
    const [from, to]: AutoMovieVector2Tuple[] = [line[i - 1]!, line[i + 1]!].map(
      (next): AutoMovieVector2Tuple => {
        const length: number = AutoMovieGeometryMath.hypot(
          next[0] - at[0],
          next[1] - at[1],
        );
        const share: number = Math.min(radius / length, 0.5);
        return [
          at[0] + share * (next[0] - at[0]),
          at[1] + share * (next[1] - at[1]),
        ];
      },
    );
    for (let k = 0; k <= POINTS; ++k) {
      const t: number = k / POINTS;
      const mix = (axis: 0 | 1): number =>
        (1 - t) * (1 - t) * from![axis] +
          2 * t * (1 -
          t) * at[axis] +
          t * t * to![axis];
      out.push([mix(0), mix(1)]);
    }
  }
  out.push(line.at(-1)!);
  return out;
}

/** Points at equal lengths along a line, its two ends among them. */
function spread(
  line: readonly AutoMovieVector2Tuple[],
): AutoMovieVector2Tuple[] {
  const lengths: number[] = [0];
  for (let i = 1; i < line.length; ++i)
    lengths.push(lengths[i - 1]! + AutoMovieGeometryMath.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]));
  let k: number = 0;
  return Array.from({ length: POINTS + 1 }, (_, i): AutoMovieVector2Tuple => {
    if (i === POINTS) return line.at(-1)!;
    const at: number = i / POINTS * lengths.at(-1)!;
    while (lengths[k + 1]! <= at) ++k;
    const share: number = (at - lengths[k]!) / (lengths[k + 1]! - lengths[k]!);
    const [a, b]: [AutoMovieVector2Tuple, AutoMovieVector2Tuple] = [
      line[k]!,
      line[k + 1]!,
    ];
    return [a[0] + share * (b[0] - a[0]), a[1] + share * (b[1] - a[1])];
  });
}

/** Own: intervals on the upper and on the lower part of a half sketch. */
const POINTS: number = 8;

/**
 * Way by which the lining goes back under the lower gum's whole thickness down to the fornix, in mucosas.
 *
 * ESTIMATE: the bone behind the fold over the chin is hollow, and the vestibule follows it. Bounds: 0, where the lining stands as far
 * ahead at the fornix as at the necks, and 1.3, where it would cut the incisors' gum of `sketchHumanGum` nine tenths of the gum's way down.
 */
const FORNIX_RECESS: number = 1;

/** Derived: share of the gum's way down over which `sketchHumanGum` draws it at its whole thickness. */
const FULL_GUM: number = 0.4;

/**
 * Anterior cap axial offsets as shares of `HUMAN_MOUTH_PRIOR_GINGIVA` (~0.32 mm per station, ~0.8 mm pole).
 * ESTIMATE: ensures strictly monotonic, non-coplanar closing stations so the loft never spawns zero-volume
 * cavities across deciduous and permanent dentitions.
 */
const CAP_STEP: number = 0.08;
const CAP_END: number = 0.2;
