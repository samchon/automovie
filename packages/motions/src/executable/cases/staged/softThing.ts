import type { IAutoMovieFrameReference, IAutoMovieRig, IAutoMovieRigLooseMatter, IAutoMovieRigSite, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";

import { STAGE_LOCATION } from "../../../internal/test/staging/STAGE_LOCATION";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { softMatter } from "./softMatter";
import { WEIGHTLESS } from "./WEIGHTLESS";

/** Cloth and cord that bend, for hands that move their matter. How it bends is what these cases show, so it is simulated. */
export namespace softThing {
  /** A cloth and its size. */
  export interface ICloth {
    readonly id: string;

    /** Metres along its two sides. */
    readonly width: number;
    readonly length: number;

    /** What it is made of. */
    readonly matter: softMatter.Cloth;
  }

  /** A cloth that lies flat and free, with its middle at a place. */
  export interface ILaid extends ICloth {
    readonly at: IAutoMovieVector3;

    /** Frame in whose axes it lies there. The world when absent. */
    readonly in?: IAutoMovieFrameReference;

    /** Further sites by their ids: eighths of its width from the right and of its length from the near side. */
    readonly sites?: Readonly<Record<string, readonly [across: number, along: number]>>;

    /** A cloth that is stretched in a rim, such as the bed of a trampoline: its border stays where it is. */
    readonly rimmed?: boolean;

    /**
     * Where a point of it begins, metres from its middle, when it does not begin flat, such as a belt that is worn. It is
     * asked with the metres across the cloth from the right and along it from the near side.
     */
    readonly begins?: (across: number, along: number) => IAutoMovieVector3;
  }

  /** Its sites are `nearLeft`, `nearRight`, `farLeft`, `farRight` and those that are stated. */
  export function cloth({ at, in: from = WORLD, sites = {}, rimmed = false, begins, ...size }: ILaid): IAutoMovieStagingBody {
    const { width, length } = size;
    const flat = woven(size, (x, z) => ({ x: x - width / 2, y: 0, z: z - length / 2 }));
    const lies: ISheet = begins === undefined ? flat : { ...flat, begin: woven(size, begins).rest };
    const sheet: ISheet = rimmed ? { ...lies, fixed: [{ link: ROOT, points: BORDER }] } : lies;
    const laid: IAutoMovieStagingBody = free(size, from, at, [sheet], [
      spot("nearLeft", size, corner(1, 0)), spot("nearRight", size, corner(0, 0)), spot("farLeft", size, corner(1, 1)), spot("farRight", size, corner(0, 1)),
      ...Object.entries(sites).map(([id, [across, along]]) => spot(id, size, pointOf(across, along))),
    ]);
    return rimmed ? { ...laid, fixed: true } : laid;
  }

  /**
   * A thing with a cloth that is sewn to it along one side, such as a flag on its staff. The further sites are `top hoist` and
   * `top fly`, the upper corners at the thing and away from it.
   *
   * @param body What carries it, with one link.
   * @param from Place on that link of the lower corner at the thing. The cloth goes up by its width and to the left by its length.
   */
  export function sewn(body: IAutoMovieStagingBody, from: IAutoMovieVector3, size: ICloth): IAutoMovieStagingBody {
    const rig: IAutoMovieRig = rigOf(body);
    const panel = woven(size, (across, along) => ({ x: from.x + along, y: from.y + across, z: from.z }));
    return {
      ...body, simulates: [panel.id], rig: {
        ...rig, materials: [...(rig.materials ?? []), surfaceOf(size)], sites: [...(rig.sites ?? []), spot("top hoist", size, corner(1, 0)), spot("top fly", size, corner(1, 1))],
        loose: [{ ...panel, fixed: [{ link: rig.links[0]!.id, points: Uint32Array.from({ length: CELLS + 1 }, (_, column) => column) }] }],
      },
    };
  }

  /** One ring of a tube, across which the tube runs. */
  export interface IRing {
    /** Its middle. */
    readonly at: IAutoMovieVector3;

    /** Metres from side to side, and square to that. */
    readonly breadth: number;
    readonly depth: number;

    /** Degrees by which it lies down ahead. At 0 it stands upright and the tube runs along `+Z` there, at 90 it lies level. */
    readonly leans: number;
  }

  /** A knitted tube, such as a sock or a sleeve, in the shape that it has without strain. */
  export interface ITube extends Pick<ICloth, "id" | "matter"> {
    /**
     * Its rings from one end to the other, evenly over its length. An end whose last ring is small is shut.
     *
     * @minItems 2
     */
    readonly rings: readonly IRing[];

    /** Frame in whose axes the rings are stated. The world when absent. */
    readonly in?: IAutoMovieFrameReference;
  }

  /** A free tube. Its sites `left` and `right` are the sides of the first ring. */
  export function tube({ rings, in: from = WORLD, ...size }: ITube): IAutoMovieStagingBody {
    const points: readonly IAutoMovieVector3[] = Array.from({ length: (CELLS + 1) * CELLS }, (_, point) => onRing(rings, Math.floor(point / CELLS) / CELLS, (2 * Math.PI * (point % CELLS)) / CELLS));
    const squares: readonly (readonly [a: number, b: number])[] = Array.from({ length: CELLS ** 2 }, (_, cell) => [cell, cell - (cell % CELLS) + ((cell + 1) % CELLS)]);
    const knitted: ISheet = {
      ...sheetOf(size), rest: placesOf(points), triangles: Uint32Array.from(squares.flatMap(([a, b]) => [a, a + CELLS, b, b, a + CELLS, b + CELLS])),
    };
    return free(size, from, ORIGIN, [knitted], [spot("left", size, 0), spot("right", size, CELLS / 2)]);
  }

  /** A cord, and the points of it that have a name. */
  export interface ICord {
    readonly id: string;

    /** Where it begins and where it ends while it lies straight. */
    readonly from: IAutoMovieVector3;
    readonly to: IAutoMovieVector3;

    /** What it is made of, with its thickness. */
    readonly matter: softMatter.Cord;

    /** Shares of its length at which it has sites, by their ids. Each one lies on a point where it is a multiple of a twentieth. */
    readonly sites: Readonly<Record<string, number>>;

    /**
     * Places through which it runs at the begin when it does not begin straight, by shares of its length from 0 to 1, such as
     * a belt that lies over somebody.
     *
     * @minItems 2
     */
    readonly begins?: readonly (readonly [share: number, place: IAutoMovieVector3])[];
  }

  /** A free cord. Its places are those of a frame, the world when absent. */
  export function cord({ in: from = WORLD, ...size }: ICord & { readonly in?: IAutoMovieFrameReference }): IAutoMovieStagingBody {
    return free(size, from, ORIGIN, [spun(size, [])], sitesOf(size));
  }

  /** A thing with a cord that is made fast to it at a share of the length. The places of the cord are those of the thing. */
  export function tied(body: IAutoMovieStagingBody, size: ICord, share: number): IAutoMovieStagingBody {
    const rig: IAutoMovieRig = rigOf(body);
    const line = spun(size, [{ link: rig.links[0]!.id, points: Uint32Array.of(pointAt(share)) }]);
    return {
      ...body, simulates: [line.id], rig: {
        ...rig, materials: [...(rig.materials ?? []), surfaceOf(size)], sites: [...(rig.sites ?? []), ...sitesOf(size)],
        loose: [line],
      },
    };
  }
}

type ISheet = Extract<NonNullable<IAutoMovieRig["loose"]>[number], { type: "sheet" }>;
type ICord = Extract<NonNullable<IAutoMovieRig["loose"]>[number], { type: "cord" }>;

/** A soft thing by its name and what it is made of. */
interface INamed {
  readonly id: string;
  readonly matter: softMatter.Cloth | softMatter.Cord;
}

/** A point of a tube at a share of its length and an angle from its left side over its upper one. */
function onRing(rings: readonly softThing.IRing[], share: number, angle: number): IAutoMovieVector3 {
  const place: number = share * (rings.length - 1);
  const index: number = Math.min(Math.floor(place), rings.length - 2);
  const [near, far, rest] = [rings[index]!, rings[index + 1]!, place - index];
  const between = (read: (ring: softThing.IRing) => number): number => read(near) + (read(far) - read(near)) * rest;
  const lean: number = (between(({ leans }) => leans) * Math.PI) / 180;
  const up: number = (between(({ depth }) => depth) / 2) * Math.sin(angle);
  return {
    x: between(({ at }) => at.x) + (between(({ breadth }) => breadth) / 2) * Math.cos(angle),
    y: between(({ at }) => at.y) + up * Math.cos(lean), z: between(({ at }) => at.z) + up * Math.sin(lean),
  };
}

/** A cloth of even squares, each of two triangles. */
function woven({ width, length, ...size }: softThing.ICloth, place: (across: number, along: number) => IAutoMovieVector3): ISheet {
  const points: readonly IAutoMovieVector3[] = Array.from({ length: (CELLS + 1) ** 2 }, (_, point) =>
    place((width * (point % (CELLS + 1))) / CELLS, (length * Math.floor(point / (CELLS + 1))) / CELLS));
  const squares: readonly (readonly [number, number])[] = Array.from({ length: CELLS ** 2 }, (_, cell) => [cell % CELLS, Math.floor(cell / CELLS)]);
  return {
    ...sheetOf(size), rest: placesOf(points),
    triangles: Uint32Array.from(squares.flatMap(([column, row]) => {
      const [a, b, c, d] = [pointOf(column, row), pointOf(column + 1, row), pointOf(column, row + 1), pointOf(column + 1, row + 1)];
      return [a, c, b, b, c, d];
    })),
  };
}

/** A sheet by its matter. Threads that run both ways are sheared about half as hard as they are stretched. */
function sheetOf({ id, matter }: Pick<softThing.ICloth, "id" | "matter">): Omit<ISheet, "rest" | "triangles"> {
  const { density, bulk, bend, stretch, damping }: softMatter.ICloth = softMatter.CLOTHS[matter];
  return { type: "sheet", id: `${id} cloth`, material: matter, fixed: [], thickness: density / bulk, density, stretch, shear: stretch === null ? null : stretch / 2, bend, damping };
}

function spun({ id, from, to, matter, begins }: softThing.ICord, fixed: IAutoMovieRigLooseMatter["fixed"]): ICord {
  const { radius, density, bend, damping }: softMatter.ICord = softMatter.CORDS[matter];
  const along = (places: NonNullable<softThing.ICord["begins"]>): Float64Array => placesOf(Array.from({ length: PIECES + 1 }, (_, point) => passed(places, point / PIECES)));
  return {
    type: "cord", id: `${id} cord`, material: matter, closed: false, fixed, radius, density, stretch: null, bend, twist: 0, damping,
    rest: along([[0, from], [1, to]]), ...(begins === undefined ? {} : { begin: along(begins) }),
  };
}

/** The place at a share of a way through places. */
function passed(places: NonNullable<softThing.ICord["begins"]>, share: number): IAutoMovieVector3 {
  const next: number = Math.max(1, places.findIndex(([until]) => until >= share));
  const [[begins, a], [ends, b]] = [places[next - 1]!, places[next]!];
  const rest: number = (share - begins) / (ends - begins);
  return { x: a.x + (b.x - a.x) * rest, y: a.y + (b.y - a.y) * rest, z: a.z + (b.z - a.z) * rest };
}

/** A body of loose matter alone. The link in whose frame it lies weighs nothing. */
function free({ id, matter }: INamed, from: IAutoMovieFrameReference, at: IAutoMovieVector3, loose: NonNullable<IAutoMovieRig["loose"]>, sites: readonly IAutoMovieRigSite[]): IAutoMovieStagingBody {
  return {
    id, location: STAGE_LOCATION, start: { in: from, place: { position: at, rotation: turnedBy("y", 0) } }, simulates: loose.map((one) => one.id),
    rig: { type: "rig", id, location: STAGE_LOCATION, links: [{ id: ROOT, mass: WEIGHTLESS, solids: [] }], sites, materials: [surfaceOf({ id, matter })], loose },
  };
}

/** The material of a rig with the name of the matter. */
function surfaceOf({ matter }: INamed): { readonly id: string; readonly friction: number } {
  return { id: matter, friction: { ...softMatter.CLOTHS, ...softMatter.CORDS }[matter].friction };
}

function rigOf({ id, rig }: IAutoMovieStagingBody): IAutoMovieRig {
  if (rig.type !== "rig") throw new Error(`"${id}" names a declaration and has no rig of its own`);
  return rig;
}

function sitesOf({ id, matter, sites }: softThing.ICord): readonly IAutoMovieRigSite[] {
  return Object.entries(sites).map(([site, share]) => ({ id: site, material: matter, surface: { type: "point" }, on: { type: "loose", id: `${id} cord`, points: [{ index: pointAt(share), weight: 1 }] } }));
}

/** A site on one point of a cloth. Its `+Y` looks up while the cloth lies flat. */
function spot(id: string, cloth: INamed, index: number): IAutoMovieRigSite {
  return { id, material: cloth.matter, on: { type: "loose", id: `${cloth.id} cloth`, points: [{ index, weight: 1 }] }, surface: { type: "point" } };
}

/** The point at a corner: 0 or 1 across and 0 or 1 along. */
function corner(across: number, along: number): number {
  return pointOf(across * CELLS, along * CELLS);
}

function pointOf(column: number, row: number): number {
  return row * (CELLS + 1) + column;
}

function pointAt(share: number): number {
  return Math.round(share * PIECES);
}

function placesOf(points: readonly IAutoMovieVector3[]): Float64Array {
  return Float64Array.from(points.flatMap(({ x, y, z }) => [x, y, z]));
}

/** Squares along each side of a cloth, and pieces of a cord. */
const [CELLS, PIECES] = [8, 20] as const;
const ROOT: string = "root";
const BORDER: Uint32Array = Uint32Array.from(Array.from({ length: (CELLS + 1) ** 2 }, (_, point) => point).filter((point) => [point % (CELLS + 1), Math.floor(point / (CELLS + 1))].some((place) => place === 0 || place === CELLS)));
const WORLD: IAutoMovieFrameReference = { type: "world" };
