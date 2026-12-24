import type { IAutoMovieFrameReference, IAutoMovieRig, IAutoMovieRigLooseMatter, IAutoMovieRigMass, IAutoMovieRigSite, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";

import { STAGE_LOCATION } from "../../../internal/test/staging/STAGE_LOCATION";
import { turnedBy } from "../../../internal/statement/turnedBy";

/** Cloth and cord that bend, for hands that move their matter. */
export namespace softThing {
  /** A cloth and its size. */
  export interface ICloth {
    readonly id: string;

    /** Metres along its two sides. */
    readonly width: number;
    readonly length: number;

    /** Kilograms per square metre. */
    readonly density: number;

    /** Resistance of its weave to bending, newton metres. */
    readonly bend: number;
  }

  /** A cloth that lies flat and free, with its middle at a place. */
  export interface ILaid extends ICloth {
    readonly at: IAutoMovieVector3;

    /** Frame in whose axes it lies there. The world when absent. */
    readonly in?: IAutoMovieFrameReference;

    /** Further sites by their ids: eighths of its width from the right and of its length from the near side. */
    readonly sites?: Readonly<Record<string, readonly [across: number, along: number]>>;

    /** A cloth that is stretched in a rim, such as the bed of a trampoline: its border stays where it is. */
    readonly rim?: IRim;

    /**
     * Where a point of it begins, metres from its middle, when it does not begin flat, such as a belt that is worn. It is
     * asked with the metres across the cloth from the right and along it from the near side.
     */
    readonly begins?: (across: number, along: number) => IAutoMovieVector3;
  }

  /** How far a cloth in a rim gives. */
  export interface IRim {
    /** Newtons per metre of its width for each unit of strain. */
    readonly stretch: number;
  }

  /** Its sites are `nearLeft`, `nearRight`, `farLeft`, `farRight` and those that are stated. */
  export function cloth({ at, in: from = WORLD, sites = {}, rim, begins, ...size }: ILaid): IAutoMovieStagingBody {
    const { width, length } = size;
    const flat = woven(size, (x, z) => ({ x: x - width / 2, y: 0, z: z - length / 2 }));
    const lies: ISheet = begins === undefined ? flat : { ...flat, begin: woven(size, begins).rest };
    // Cloth of threads that run both ways is sheared about half as hard as it is stretched.
    const sheet: ISheet = rim === undefined ? lies : { ...lies, stretch: rim.stretch, shear: rim.stretch / 2, fixed: [{ link: ROOT, points: BORDER }] };
    const laid: IAutoMovieStagingBody = free(size.id, from, at, [sheet], [
      spot("nearLeft", size.id, corner(1, 0)), spot("nearRight", size.id, corner(0, 0)), spot("farLeft", size.id, corner(1, 1)), spot("farRight", size.id, corner(0, 1)),
      ...Object.entries(sites).map(([id, [across, along]]) => spot(id, size.id, pointOf(across, along))),
    ]);
    return rim === undefined ? laid : { ...laid, fixed: true };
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
      ...body, rig: {
        ...rig, materials: [...(rig.materials ?? []), SOFT], sites: [...(rig.sites ?? []), spot("top hoist", size.id, corner(1, 0)), spot("top fly", size.id, corner(1, 1))],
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
  export interface ITube extends Pick<ICloth, "id" | "density" | "bend">, IRim {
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
  export function tube({ id, density, bend, stretch, rings, in: from = WORLD }: ITube): IAutoMovieStagingBody {
    const points: readonly IAutoMovieVector3[] = Array.from({ length: (CELLS + 1) * CELLS }, (_, point) => onRing(rings, Math.floor(point / CELLS) / CELLS, (2 * Math.PI * (point % CELLS)) / CELLS));
    const squares: readonly (readonly [a: number, b: number])[] = Array.from({ length: CELLS ** 2 }, (_, cell) => [cell, cell - (cell % CELLS) + ((cell + 1) % CELLS)]);
    const knitted: ISheet = {
      type: "sheet", id: `${id} cloth`, material: SOFT.id, fixed: [], rest: placesOf(points),
      triangles: Uint32Array.from(squares.flatMap(([a, b]) => [a, a + CELLS, b, b, a + CELLS, b + CELLS])),
      thickness: density / BULK, density, stretch, shear: stretch / 2, bend, damping: DAMPING,
    };
    return free(id, from, NOTHING, [knitted], [spot("left", id, 0), spot("right", id, CELLS / 2)]);
  }

  /** A cord, and the points of it that have a name. */
  export interface ICord {
    readonly id: string;

    /** Where it begins and where it ends while it lies straight. */
    readonly from: IAutoMovieVector3;
    readonly to: IAutoMovieVector3;
    readonly radius: number;

    /** Kilograms per metre. */
    readonly density: number;

    /** Resistance of the whole cord to bending, newton square metres. */
    readonly bend: number;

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
    return free(size.id, from, { x: 0, y: 0, z: 0 }, [spun(size, [])], sitesOf(size));
  }

  /** A thing with a cord that is made fast to it at a share of the length. The places of the cord are those of the thing. */
  export function tied(body: IAutoMovieStagingBody, size: ICord, share: number): IAutoMovieStagingBody {
    const rig: IAutoMovieRig = rigOf(body);
    return {
      ...body, rig: {
        ...rig, materials: [...(rig.materials ?? []), SOFT], sites: [...(rig.sites ?? []), ...sitesOf(size)],
        loose: [spun(size, [{ link: rig.links[0]!.id, points: Uint32Array.of(pointAt(share)) }])],
      },
    };
  }
}

type ISheet = Extract<NonNullable<IAutoMovieRig["loose"]>[number], { type: "sheet" }>;
type ICord = Extract<NonNullable<IAutoMovieRig["loose"]>[number], { type: "cord" }>;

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

/** A cloth of even squares, each of two triangles. A plain weave is not stretched along its threads and not sheared by its weight. */
function woven({ id, width, length, density, bend }: softThing.ICloth, place: (across: number, along: number) => IAutoMovieVector3): ISheet {
  const points: readonly IAutoMovieVector3[] = Array.from({ length: (CELLS + 1) ** 2 }, (_, point) =>
    place((width * (point % (CELLS + 1))) / CELLS, (length * Math.floor(point / (CELLS + 1))) / CELLS));
  const squares: readonly (readonly [number, number])[] = Array.from({ length: CELLS ** 2 }, (_, cell) => [cell % CELLS, Math.floor(cell / CELLS)]);
  return {
    type: "sheet", id: `${id} cloth`, material: SOFT.id, fixed: [], rest: placesOf(points),
    triangles: Uint32Array.from(squares.flatMap(([column, row]) => {
      const [a, b, c, d] = [pointOf(column, row), pointOf(column + 1, row), pointOf(column, row + 1), pointOf(column + 1, row + 1)];
      return [a, c, b, b, c, d];
    })),
    thickness: density / BULK, density, stretch: null, shear: null, bend, damping: DAMPING,
  };
}

function spun({ id, from, to, radius, density, bend, begins }: softThing.ICord, fixed: IAutoMovieRigLooseMatter["fixed"]): ICord {
  const along = (places: NonNullable<softThing.ICord["begins"]>): Float64Array => placesOf(Array.from({ length: PIECES + 1 }, (_, point) => passed(places, point / PIECES)));
  return {
    type: "cord", id: `${id} cord`, material: SOFT.id, closed: false, fixed, radius, density, stretch: null, bend, twist: 0, damping: DAMPING,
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
function free(id: string, from: IAutoMovieFrameReference, at: IAutoMovieVector3, loose: NonNullable<IAutoMovieRig["loose"]>, sites: readonly IAutoMovieRigSite[]): IAutoMovieStagingBody {
  return {
    id, location: STAGE_LOCATION, start: { in: from, place: { position: at, rotation: turnedBy("y", 0) } },
    rig: { type: "rig", id, location: STAGE_LOCATION, links: [{ id: ROOT, mass: WEIGHTLESS, solids: [] }], sites, materials: [SOFT], loose },
  };
}

function rigOf({ id, rig }: IAutoMovieStagingBody): IAutoMovieRig {
  if (rig.type !== "rig") throw new Error(`"${id}" names a declaration and has no rig of its own`);
  return rig;
}

function sitesOf({ id, sites }: softThing.ICord): readonly IAutoMovieRigSite[] {
  return Object.entries(sites).map(([site, share]) => ({ ...spot(site, id, pointAt(share)), on: { type: "loose", id: `${id} cord`, points: [{ index: pointAt(share), weight: 1 }] } }));
}

/** A site on one point of a cloth. Its `+Y` looks up while the cloth lies flat. */
function spot(id: string, cloth: string, index: number): IAutoMovieRigSite {
  return { id, material: SOFT.id, on: { type: "loose", id: `${cloth} cloth`, points: [{ index, weight: 1 }] }, surface: { type: "point" } };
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
/** Kilograms per cubic metre of cloth with the air in it. */
const BULK: number = 430;
/** Share of a speed that a soft weave loses in a second by itself. */
const DAMPING: number = 0.5;
const WORLD: IAutoMovieFrameReference = { type: "world" };
const SOFT = { id: "soft", friction: 0.5 } as const;
const NOTHING: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const WEIGHTLESS: IAutoMovieRigMass = { mass: 0, centre: NOTHING, moments: NOTHING, products: NOTHING };
