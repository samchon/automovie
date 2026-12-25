import type { IAutoMovieStagingBody, IAutoMovieStagingChangeShape, IAutoMovieStagingInterval, IAutoMovieVector3 } from "@automovie/interface";

import { turnedBy } from "../../../internal/statement/turnedBy";
import { here } from "../../../internal/test/here";
import { STAGE_LOCATION } from "../../../internal/test/staging/STAGE_LOCATION";

/**
 * A block of soft matter that lies where it is put, such as dough, and goes from one stated shape to the next.
 * Nothing simulates it: what presses it is led to the height that its shape has there.
 *
 * Its sites lie on points of its upper side, whose `+Y` looks up while it is unpressed.
 */
export function softBlock({ id, at, form, density, stiffness, contraction, sites }: softBlock.IBlock): IAutoMovieStagingBody {
  const [across, up, along] = CELLS;
  // Six tetrahedra round the diagonal of each cell, one for each order in which its three sides are walked.
  const tetrahedra: Uint32Array = Uint32Array.from(counted(along).flatMap((z) => counted(up).flatMap((y) => counted(across).flatMap((x) => WALKS.flatMap((corners) =>
    corners.map(([i, j, k]) => pointAt(x + i, y + j, z + k)))))));
  const matter: string = matterOf(id);
  return {
    id, location: STAGE_LOCATION, start: { in: { type: "world" }, place: { position: at, rotation: turnedBy("y", 0) } },
    rig: {
      type: "rig", id, location: STAGE_LOCATION, links: [{ id: ROOT, mass: null, solids: [] }], materials: [{ id: "soft", friction: 0.5 }],
      sites: Object.entries(sites).map(([site, [x, z]]) => ({
        id: site, material: "soft", on: { type: "loose", id: matter, points: [{ index: pointAt(x, up, z), weight: 1 }] }, surface: { type: "point" },
      })),
      // The middle of its underside alone stays in its place, so that every side may go apart.
      loose: [{
        type: "volume", id: matter, material: "soft", fixed: [{ link: ROOT, points: Uint32Array.of(pointAt(across / 2, 0, along / 2)) }],
        rest: placesOf(form), tetrahedra, density, stiffness, contraction, lag: AT_ONCE,
      }],
    },
  };
}
export namespace softBlock {
  /** A block, and what it is of. */
  export interface IBlock {
    readonly id: string;

    /** The middle of its underside. */
    readonly at: IAutoMovieVector3;

    /** The shape that it begins with. */
    readonly form: IForm;

    /** Kilograms per cubic metre. */
    readonly density: number;

    /** Young's modulus, pascals, and Poisson's ratio. */
    readonly stiffness: number;
    readonly contraction: number;

    /** Sites by their ids: quarters of its width from `-X` and of its depth from `-Z`. */
    readonly sites: Readonly<Record<string, readonly [across: number, along: number]>>;
  }

  /** One of its shapes. */
  export interface IForm {
    /** Metres along `X` and along `Z`. */
    readonly width: number;
    readonly depth: number;

    /** Metres up, everywhere or by the share of its depth from its middle, which goes from -0.5 to 0.5 in quarters. */
    readonly height: number | ((along: number) => number);
  }

  /** The block goes evenly to another shape and keeps it. */
  export function forms(id: string, block: string, during: IAutoMovieStagingInterval, form: IForm): IAutoMovieStagingChangeShape {
    return { type: "shape", id, location: here(), during, body: block, loose: matterOf(block), rest: placesOf(form) };
  }
}

/** The places of all points of a shape. */
function placesOf({ width, height, depth }: softBlock.IForm): Float64Array {
  const [across, up, along] = CELLS;
  return Float64Array.from(counted(along + 1).flatMap((z) => {
    const share: number = z / along - 0.5;
    const high: number = typeof height === "number" ? height : height(share);
    return counted(up + 1).flatMap((y) => counted(across + 1).flatMap((x) => [(x / across - 0.5) * width, (y / up) * high, share * depth]));
  }));
}

function pointAt(x: number, y: number, z: number): number {
  const [across, up] = CELLS;
  return (z * (up + 1) + y) * (across + 1) + x;
}

function matterOf(id: string): string {
  return `${id} matter`;
}

function counted(length: number): readonly number[] {
  return Array.from({ length }, (_, index) => index);
}

type ICorner = readonly [number, number, number];

const ROOT = "root";
/** Seconds by which it comes behind its stated shape: hardly any. */
const AT_ONCE = 0.02;
/** Cells across, up and along. */
const CELLS = [4, 2, 4] as const;
/** Each has its four corners in the order of a positive volume. */
const WALKS: readonly (readonly [ICorner, ICorner, ICorner, ICorner])[] = [
  [[0, 0, 0], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [[0, 0, 0], [0, 1, 0], [0, 1, 1], [1, 1, 1]], [[0, 0, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1]],
  [[0, 0, 0], [1, 1, 0], [0, 1, 0], [1, 1, 1]], [[0, 0, 0], [0, 1, 1], [0, 0, 1], [1, 1, 1]], [[0, 0, 0], [1, 0, 1], [1, 0, 0], [1, 1, 1]],
];
