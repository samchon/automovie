import type { IAutoMovieRigMass, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";

import { turnedBy } from "../../../internal/statement/turnedBy";
import { STAGE_LOCATION } from "../../../internal/test/staging/STAGE_LOCATION";

/**
 * A block of soft matter that lies free, such as dough: hands and tools press it, and beyond a strain it keeps its new shape.
 *
 * Its sites lie on points of its upper side, whose `+Y` looks up while it is unpressed.
 */
export function softBlock({ id, at, width, height, depth, density, stiffness, contraction, damping, yields, sites }: softBlock.IBlock): IAutoMovieStagingBody {
  const [across, up, along] = CELLS;
  const pointAt = (x: number, y: number, z: number): number => (z * (up + 1) + y) * (across + 1) + x;
  const rest: Float64Array = Float64Array.from(counted(along + 1).flatMap((z) => counted(up + 1).flatMap((y) => counted(across + 1).flatMap((x) => [
    (x / across - 0.5) * width, (y / up) * height, (z / along - 0.5) * depth,
  ]))));
  // Six tetrahedra round the diagonal of each cell, one for each order in which its three sides are walked.
  const tetrahedra: Uint32Array = Uint32Array.from(counted(along).flatMap((z) => counted(up).flatMap((y) => counted(across).flatMap((x) => WALKS.flatMap((corners) =>
    corners.map(([i, j, k]) => pointAt(x + i, y + j, z + k)))))));
  return {
    id, location: STAGE_LOCATION, start: { in: { type: "world" }, place: { position: at, rotation: turnedBy("y", 0) } },
    rig: {
      type: "rig", id, location: STAGE_LOCATION, links: [{ id: "root", mass: WEIGHTLESS, solids: [] }], materials: [{ id: "soft", friction: 0.5 }],
      sites: Object.entries(sites).map(([site, [x, z]]) => ({
        id: site, material: "soft", on: { type: "loose", id: `${id} matter`, points: [{ index: pointAt(x, up, z), weight: 1 }] }, surface: { type: "point" },
      })),
      loose: [{ type: "volume", id: `${id} matter`, material: "soft", fixed: [], rest, tetrahedra, density, stiffness, contraction, damping, yields }],
    },
  };
}
export namespace softBlock {
  /** A block, and how it gives. */
  export interface IBlock {
    readonly id: string;

    /** The middle of its underside. */
    readonly at: IAutoMovieVector3;

    /** Metres along `X`, up and along `Z`. */
    readonly width: number;
    readonly height: number;
    readonly depth: number;

    /** Kilograms per cubic metre. */
    readonly density: number;

    /** Young's modulus, pascals, and Poisson's ratio. */
    readonly stiffness: number;
    readonly contraction: number;

    /** Share of a speed that it loses in a second by itself. */
    readonly damping: number;

    /** Strain beyond which it keeps part of its new shape. */
    readonly yields: number;

    /** Sites by their ids: quarters of its width from `-X` and of its depth from `-Z`. */
    readonly sites: Readonly<Record<string, readonly [across: number, along: number]>>;
  }
}

function counted(length: number): readonly number[] {
  return Array.from({ length }, (_, index) => index);
}

type ICorner = readonly [number, number, number];

/** Cells across, up and along. */
const CELLS = [4, 2, 4] as const;
/** Each has its four corners in the order of a positive volume. */
const WALKS: readonly (readonly [ICorner, ICorner, ICorner, ICorner])[] = [
  [[0, 0, 0], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [[0, 0, 0], [0, 1, 0], [0, 1, 1], [1, 1, 1]], [[0, 0, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1]],
  [[0, 0, 0], [1, 1, 0], [0, 1, 0], [1, 1, 1]], [[0, 0, 0], [0, 1, 1], [0, 0, 1], [1, 1, 1]], [[0, 0, 0], [1, 0, 1], [1, 0, 0], [1, 1, 1]],
];
const NOTHING: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const WEIGHTLESS: IAutoMovieRigMass = { mass: 0, centre: NOTHING, moments: NOTHING, products: NOTHING };
