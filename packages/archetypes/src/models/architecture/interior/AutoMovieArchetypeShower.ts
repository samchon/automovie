import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { declareShowerPart } from "../../../internal/part-templates/interior/declareShowerPart";
import { SANITARY_BANDS } from "../../../internal/plumbing-fixtures/SANITARY_BANDS";
import { SANITARY_COLORS } from "../../../internal/plumbing-fixtures/SANITARY_COLORS";
import { SANITARY_UNITS } from "../../../internal/plumbing-fixtures/SANITARY_UNITS";
import { SHOWER_BUILD } from "../../../internal/plumbing-fixtures/SHOWER_BUILD";
import type { SanitaryDimension } from "../../../internal/plumbing-fixtures/SanitaryDimension";
import { createShowerArchetype } from "../../../internal/plumbing-fixtures/createShowerArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypePourVessel } from "../../props/container/AutoMovieArchetypePourVessel";
import type { AutoMovieArchetypeMixer } from "./AutoMovieArchetypeMixer";

/** A shower stall with a low threshold, a wall seat, a valve and a shower head. */
export namespace AutoMovieArchetypeShower {
  /**
   * A front-entry transfer shower with a threshold, floor, wall seat and
   * opposite valve.
   *
   * The threshold, tray and seat retain their original support and the valve
   * retains its location on the opposite wall. The fixture is centred on X,
   * with its back at Z = 0 and its front towards +Z.
   *
   * With a `stream` stated, the channel `pouring`, a share of its flow and 0 at rest, lets
   * water out of the head, one even thread from each hole. It does not follow the valve by
   * itself.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed Resolves unspecified values.
   * @returns The fixture declaration.
   */
  export function create(
    params: AutoMovieArchetypeShower.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeShower.Affordance,
    SanitaryDimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createShowerArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.shower,
    );
  }

  /**
   * The affordance ids. The stall's back wall stands at `Z = 0`, and its open
   * front faces `+Z`:
   *
   * - `top`: the stall's floor at the `threshold` height, an unrotated surface
   *   frame at its middle, the `interior` square, where the bather stands.
   * - `threshold`: the tray's front edge at the entry, a ledge the interior's
   *   width long with `+Y` up and `+X` along it, stepped over on the way in.
   * - `entry`: the opening across the front from the tray's edge to the walls'
   *   top, an aperture the interior's width wide and the walls' height above
   *   the tray tall. Its `+Y` points up and its `+Z` into the stall.
   * - `seat`: the wall seat on the `+X` wall at the `seat` height, running from
   *   the back wall to `seatGap` short of the entry, `seatDepth` deep; it faces
   *   `-X`, its front edge at its frame, which sits at the seat's middle with
   *   `+Y` up. It does not fold.
   * - `control`: the valve on the `-X` wall across from the seat's middle, at the
   *   `control` height, a knob a hand grips in a power grip, its `+Y` out of
   *   the wall along `+X`. It turns 150 degrees from closed to full hot, a
   *   pressure-balance valve's turn (Newport Brass NWP-1-684).
   * - `spray`: the face of the head above the valve, a socket whose `+Y` points
   *   down where the water leaves.
   */
  export type Affordance =
    | "control"
    | "entry"
    | "seat"
    | "spray"
    | "threshold"
    | "top";

  /** The dimensions the accessibility standard gives a range or a size. */
  export type Published = "control" | "interior" | "seat" | "seatDepth";

  /**
   * The dimensions the author always states. The standard gives `threshold` and
   * `seatGap` only the most they may be.
   */
  export type Authored =
    | "armRadius"
    | "drainRadius"
    | "drainRise"
    | "headRadius"
    | "headThickness"
    | "mass"
    | "seatGap"
    | "seatThickness"
    | "sprayHeight"
    | "sprayReach"
    | "threshold"
    | "valveProjection"
    | "valveRadius"
    | "wall"
    | "wallHeight";

  /** The dimensions, metres, degrees and kilograms. */
  export type Dimension = Published | Authored | "valveTurn";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SANITARY_UNITS;

  /** The published figures and ranges of a transfer shower. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = SANITARY_BANDS.shower;

  /** What has a color of its own. */
  export type Colored = "body" | "fittings" | "seat";

  /** The authored colors where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    body: SANITARY_COLORS.body,
    fittings: SANITARY_COLORS.fittings,
    seat: SANITARY_COLORS.seat,
  };

  /** The water that leaves the head, all its holes together. */
  export interface IStream extends AutoMovieArchetypePourVessel.IStream {
    /** Its color, as `#rrggbb`. */
    color: string;
  }

  /** How the head is pierced. */
  export interface IBuild {
    /**
     * How many holes let the water out, at equal turns on a ring.
     *
     * @type uint32
     * @minimum 1
     */
    threads: number;

    /** Radius of that ring, of the head's. */
    ring: number;
  }

  /** The holes of a head whose author states none. */
  export const BUILD: Readonly<IBuild> = SHOWER_BUILD;

  /** The author's measures and an optional scene identifier. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Published, number>>,
      Record<Authored, number> {
    location?: IAutoMovieCompilerLocation;
    /**
     * `published`, when absent, is a stall that keeps the read standard.
     * `specimen` is one the author measured, who then states every dimension.
     */
    source?: "published" | "specimen";
    /** The valve's turn from closed to full hot, degrees; 150 when absent. */
    valveTurn?: number;
    /** The water that leaves the head. Absent, nothing pours. */
    stream?: IStream;

    /** How the head is pierced, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
  }

  /** Reference installation measurements in metres and kilograms. */
  export const REFERENCE = {
    threshold: 0.013,
    wallHeight: 2,
    wall: 0.05,
    seatThickness: 0.03,
    seatGap: 0.075,
    mass: 85,
    valveRadius: 0.03,
    valveProjection: 0.04,
    sprayHeight: 1.9,
    sprayReach: 0.15,
    headRadius: 0.06,
    headThickness: 0.03,
    armRadius: 0.01,
    drainRadius: 0.05,
    drainRise: 0.002,
  } as const;

  /** What a shower part is made to: any size over {@link REFERENCE} and {@link BANDS}. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Its mass, kilograms. */
    readonly mass?: number;

    /** The water of all holes together. Absent, nothing pours and there is no `pouring`. */
    readonly stream?: AutoMovieArchetypeMixer.IStream;

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a shower as a part whose controls, ports and sites carry the names of
   * {@link Affordance}, with the site `controlFace` on the valve. Its `base` port is on the floor
   * in the middle of its back edge.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareShowerPart(params);
  }
}
