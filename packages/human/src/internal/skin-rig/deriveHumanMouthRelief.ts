import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanToothPlacement,
  IAutoMovieSkinFloor,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanMouthWall } from "./readHumanMouthWall";

/**
 * Sample one jaw's teeth, lip and, over the upper jaw, palate as the relief of a
 * plane.
 *
 * Each corner holds the greatest height within half a step of it, so an edge
 * thinner than a step keeps its height. The palate is level across the mouth and
 * runs straight between the ridge behind the upper incisors and the sections of
 * the mouth's lining, whose roof the drawn lining follows.
 *
 * A place where the tongue rests is open: each cell that holds a resting point
 * comes down to that point. The points rest against the teeth, and a sampled
 * wall would otherwise reach over them.
 *
 * A jaw without teeth has its lip and its palate alone.
 *
 * @param input The mouth, the jaw, the plane's height in millimetres, the
 *   tongue's points at rest in metres, and the placement of a world point and of
 *   a world direction in the frame of the floor.
 */
export function deriveHumanMouthRelief(input: {
  readonly mouth: Parameters<typeof readHumanMouthWall>[0] & Pick<IAutoMovieHumanOralAnatomy, "cavity" | "ridge">;
  readonly jaw: IAutoMovieHumanToothPlacement["jaw"];
  readonly plane: number;
  readonly resting: readonly AutoMovieVector3Tuple[];
  readonly place: (point: AutoMovieVector3Tuple) => IAutoMovieVector3;
  readonly turn: (direction: AutoMovieVector3Tuple) => IAutoMovieVector3;
}): IAutoMovieSkinFloor.IRelief {
  const { mouth, jaw, plane, resting, place, turn } = input;
  const side: 1 | -1 = jaw === "lower" ? 1 : -1;
  const wall: ReturnType<typeof readHumanMouthWall> = readHumanMouthWall(
    mouth,
    jaw,
  );
  const teeth: readonly IAutoMovieHumanToothPlacement[] = mouth.teeth.filter(
    (tooth) => tooth.jaw === jaw,
  );
  const necks: number = teeth.length === 0
    ? mouth.ridge[0]
    : Math.max(...teeth.map(({ neck }) => neck[0]));
  const roof: readonly (readonly [x: number, y: number])[] = [
    mouth.ridge,
    ...mouth.cavity.map(({ x, y, up }) => [x, y + up] as const),
  ];
  const front: number = Math.max(
    mouth.front,
    ...(mouth.vermilion?.[jaw] ?? []).map(([x]) => x),
  );

  function height(x: number, z: number): number {
    const stands: number = wall(x, z) ?? plane;
    const covers: number = jaw === "upper" && x <= necks
      ? readRoof(roof, x)
      : plane;
    return Math.max(0, side * (stands - plane), side * (covers - plane));
  }

  const back: number = jaw === "upper" || teeth.length === 0
    ? Math.min(...mouth.cavity.map(({ x }) => x))
    : Math.min(...teeth.map(({ neck, crown }) => neck[0] - crown.width)) - 2 * STEP;
  const half: number = Math.max(mouth.width, ...teeth.map(({ neck, crown }) => Math.abs(neck[2]) + crown.depth)) +
    2 * STEP;
  const columns: number = Math.ceil((front - back) / STEP) + 3;
  const rows: number = 2 * Math.ceil(half / STEP) + 1;
  // Rows follow the normal crossed with +X: to the person's left over the floor.
  const start: number = (side * (rows - 1) * STEP) / 2;
  const heights: number[] = [];
  for (let r = 0; r < rows; ++r)
    for (let c = 0; c < columns; ++c) {
      let most: number = 0;
      for (let i = -SAMPLES; i <= SAMPLES; ++i)
        for (let k = -SAMPLES; k <= SAMPLES; ++k)
          most = Math.max(most, height(
            back + (c + i / (2 * SAMPLES)) * STEP, start - side * (r + k / (2 * SAMPLES)) * STEP,
          ));
      heights.push(most / 1000);
    }
  for (const [x, y, z] of resting) {
    const c: number = Math.floor((1000 * x - back) / STEP);
    const r: number = Math.floor((side * (start - 1000 * z)) / STEP);
    if (c < 0 || r < 0 || c > columns - 2 || r > rows - 2) continue;
    const room: number = Math.max(0, side * (y - plane / 1000));
    for (const at of [0, 1, columns, columns + 1])
      heights[columns * r +
        c +
        at] =
        Math.min(heights[columns * r + c + at]!, room);
  }
  return {
    corner: place([back / 1000, plane / 1000, start / 1000]),
    along: turn([1, 0, 0]),
    step: STEP / 1000,
    columns,
    heights,
  };
}

/** Height of the roof at a forward place. Its ends hold beyond them. */
function readRoof(
  roof: readonly (readonly [x: number, y: number])[],
  x: number,
): number {
  let k: number = 0;
  while (k + 2 < roof.length && roof[k + 1]![0] > x) ++k;
  const [ahead, behind] = [roof[k]!, roof[k + 1]!];
  const t: number = Math.max(
    0,
    Math.min(1, (ahead[0] - x) / (ahead[0] - behind[0])),
  );
  return ahead[1] + t * (behind[1] - ahead[1]);
}

/** Distance between two corners, millimetres. */
const STEP: number = 1.5;

/** Samples from a corner to half a step on either side. */
const SAMPLES: number = 3;
