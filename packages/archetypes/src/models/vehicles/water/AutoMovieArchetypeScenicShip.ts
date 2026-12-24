import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
} from "@automovie/interface";

import type { IShipForm } from "../../../internal/watercraft-geometry/IShipForm";
import { SCENIC_SHIP_KINDS } from "../../../internal/watercraft-geometry/SCENIC_SHIP_KINDS";
import { SCENIC_SHIP_REFERENCE } from "../../../internal/watercraft-geometry/SCENIC_SHIP_REFERENCE";
import { SCENIC_SHIP_COLORS } from "../../../internal/watercraft-geometry/SCENIC_SHIP_COLORS";
import { createScenicShipArchetype } from "../../../internal/watercraft-geometry/createScenicShipArchetype";

/** Public operations for Auto Movie Archetype Scenic Ship. */
export namespace AutoMovieArchetypeScenicShip {
  /**
   * A fictional ship for people on deck. The root sits at the still-water line,
   * with the bow toward +Z, port toward +X and +Y up. The deck, helm and boarding
   * frames lie on the deck top.
   *
   * - `oared`: benches along both sides, each rower behind an oar in its own lock,
   *   and a steering oar over the starboard quarter with a tiller inboard.
   * - `squareSail`: masts with yards. A sail hangs from each yard, flat or as
   *   deep as the wind has filled it; with a measured `sheet` it is limp and held
   *   along its yard and at its two lower corners.
   * - `wheelhouse`: a house with a glazed front, open aft, about the helm.
   *
   * The last two steer by a wheel on a pedestal that turns the rudder.
   *
   * The hull floats at its stated draft: its form under the water displaces the
   * ship's mass. An author who states the mass gets the bottom's width that
   * carries it; without one the mass follows from the form.
   *
   * The hull is one solid up to the deck, so there is nothing below deck, and its
   * form is ruled between five stations. Shrouds, stays, sheets and engines are
   * left out.
   *
   * @param params Source location, kind, scene id, and the hull's length, beam,
   *   draft and freeboard; any further size in place of the kind's authored one.
   * @param seed Optional seed forwarded to the model draw.
   * @returns The scenic ship model declaration.
   */
  export function create(
    params: AutoMovieArchetypeScenicShip.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeScenicShip.Affordance,
    AutoMovieArchetypeScenicShip.Dimension
  > {
    return createScenicShipArchetype(params, seed);
  }

  /**
   * The ship's profile:
   *
   * - `oared`: an oared ship with exposed rowing benches.
   * - `squareSail`: a square-rigged ship's deck.
   * - `wheelhouse`: a powered workboat with a wheelhouse forward.
   */
  export type Kind = "oared" | "squareSail" | "wheelhouse";

  /** Kind choices in historical sequence. */
  export const KINDS: readonly Kind[] = SCENIC_SHIP_KINDS;

  /**
   * The authored size of every dimension that its author leaves open and no
   * greater size gives, by kind.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = SCENIC_SHIP_REFERENCE;

  /**
   * The ship's sizes, metres, but for masses in kilograms, densities in kilograms
   * per cubic metre and turns in degrees.
   *
   * The hull of every kind:
   *
   * - `length`, `beam`, `draft` and `freeboard`: over all, at the widest, below
   *   still water, and from the water to the deck.
   * - `mass`: of the whole ship, and `water`: the density of what it floats in.
   * - `straight`: the length along which the deck keeps its full beam.
   * - `sternWidth` and `stemWidth`: the deck's width at the stern and the stem.
   * - `waterline`, `quarterBeam` and `runWidth`: the hull's width at the water
   *   amidships, at the ends of `straight` and at the stern.
   * - `keelWidth`: the bottom's width amidships.
   *
   * The deck of every kind:
   *
   * - `walkway`: the passage's width, and `gate`: the boarding gap's length.
   * - `railHeight` and `railRadius`: the rail's middle over the deck and its and
   *   its posts' radius. `postSpacing`: the most from post to post.
   * - `helmAt`: the helmsman's place, ahead of the middle, negative astern;
   *   `helmAhead`: from it to the pedestal or the steering oar; `helmHeight`: the
   *   wheel's hub or the tiller over the deck.
   * - `rudderLength`, `rudderThickness`, `rudderStock` and `rudderTurn`: the
   *   blade fore and aft and through, its stock's radius and its turn either way.
   *
   * A steering wheel: `helmWheel` over its rim, `wheelTurn` from rest either way,
   * and `pedestalWidth` and `pedestalDepth`.
   *
   * An `oared` ship: `tiller` and `tillerDiameter`; `benchFirst` from the middle
   * to the nearest benches and `benchPitch` on to the next; `benchHeight`,
   * `benchWidth`, `benchDepth` and `benchBoard`; `lock`, an oar's pivot over the
   * deck, and `lockAft`, from the bench's edge back to it; and the oar's own sizes
   * as `AutoMovieArchetypeBoat` names them.
   *
   * A `squareSail` ship: `mastRadius`, `yardRadius`, `yardLength` of the lowest
   * yard, `sailFoot`, the lowest sail's edge over the deck, `canvas`, the cloth's
   * thickness, and `sailBelly`, how far the wind has filled each sail ahead of
   * its yard.
   *
   * A `wheelhouse` ship: `houseWidth`, `houseLength`, `houseHeight` inside,
   * `houseSill`, `houseWall`, `housePane` and `houseRoof`.
   */
  export type Dimension =
    | "length"
    | "beam"
    | "draft"
    | "freeboard"
    | "mass"
    | "water"
    | "straight"
    | "sternWidth"
    | "stemWidth"
    | "waterline"
    | "quarterBeam"
    | "runWidth"
    | "keelWidth"
    | "walkway"
    | "gate"
    | "railHeight"
    | "railRadius"
    | "postSpacing"
    | "helmAt"
    | "helmAhead"
    | "helmHeight"
    | "helmWheel"
    | "wheelTurn"
    | "pedestalWidth"
    | "pedestalDepth"
    | "rudderLength"
    | "rudderThickness"
    | "rudderStock"
    | "rudderTurn"
    | "tiller"
    | "tillerDiameter"
    | "benchFirst"
    | "benchPitch"
    | "benchHeight"
    | "benchWidth"
    | "benchDepth"
    | "benchBoard"
    | "lock"
    | "lockAft"
    | "oarLength"
    | "oarInboard"
    | "loom"
    | "gripLength"
    | "gripDiameter"
    | "bladeLength"
    | "bladeWidth"
    | "bladeThickness"
    | "bladeClear"
    | "oarSweep"
    | "mastRadius"
    | "yardRadius"
    | "yardLength"
    | "sailFoot"
    | "canvas"
    | "sailBelly"
    | "houseWidth"
    | "houseLength"
    | "houseHeight"
    | "houseSill"
    | "houseWall"
    | "housePane"
    | "houseRoof";

  /** A side of the ship: port is `+X`. */
  export type Side = "port" | "starboard";

  /**
   * The affordance ids. The bow points along `+Z`, port is `+X`, and each deck
   * surface lies at the `freeboard` height with `+Y` up:
   *
   * - `top`: the passage, `walkway` wide and `straight` long, where crew walk
   *   fore and aft: along the port rail, or on the oared profile down the middle
   *   between the benches.
   * - `boarding`: the entry through the port rail amidships, a surface as long as
   *   the clear gap and `walkway` across, crossed inward to board.
   * - `aftDeck`: the clear work area on the centreline aft of the middle, 38% of
   *   the `beam` wide and 7% of the `length` long.
   * - `helm`: the helmsman's standing area, 0.85 m wide and 0.75 m long, behind
   *   the wheel or, on the oared profile, at the tiller's end.
   * - `helmWheel`: the steering wheel, a joint one turns by its rim. Toward port
   *   it turns the ship to port.
   * - `rudder`: the rudder's joint. It follows the wheel, or the helmsman's hand
   *   on `tiller`, the handle inboard of the steering oar.
   * - `rower-<side>-<n>`: on the oared profile, the benches from aft to fore, each
   *   a seat facing aft. With it `oar-<side>-<n>` is the oar's handle,
   *   `oarTip-<side>-<n>` the end of its blade, and `oarSweep-`, `oarDip-` and
   *   `oarFeather-<side>-<n>` its joints.
   * - `head-<mast>-<yard>`, `clewPort-<mast>-<yard>` and
   *   `clewStarboard-<mast>-<yard>`: where a sail is fast to its yard, and its two
   *   lower corners.
   */
  export type Affordance =
    | "top"
    | "boarding"
    | "aftDeck"
    | "helm"
    | "helmWheel"
    | "rudder"
    | "tiller"
    | `${"rower" | "oar" | "oarTip" | "oarSweep" | "oarDip" | "oarFeather"}-${Side}-${number}`
    | `${"head" | "clewPort" | "clewStarboard"}-${number}-${number}`;

  /** One mast of a `squareSail` ship. */
  export interface IMast {
    /** Its place ahead of the ship's middle, metres; negative astern. */
    at: number;

    /**
     * Its height over the deck, metres.
     *
     * @exclusiveMinimum 0
     */
    height: number;

    /**
     * How many yards cross it, each with a sail.
     *
     * @type uint32
     */
    yards: number;
  }

  /** The sizes that every author states. */
  export type ChiefDimension = "length" | "beam" | "draft" | "freeboard";

  /**
   * What a ship has: the lines and the matter of its hull, its helm, its oars and its
   * sails. Each kind is one of them, and the parts and sizes of a ship follow from it.
   */
  export type IForm = IShipForm;

  /** The parameters of a ship of a named kind, or of the author's own form. */
  export type IParams = INamedParams | IOwnParams;

  /**
   * The parts that have a color of their own:
   *
   * - `hull`: the hull over the water; brown of wood and blue of steel when absent.
   * - `bottom`: the hull under the water.
   * - `rail`: the rails and their posts.
   * - `helm`: the wood of the wheel, its pedestal, the rudder and a steering oar.
   * - `metal`: the helm's iron.
   * - `spars`, `sails`: the masts with their yards, and the canvas.
   * - `house`, `window`: the wheelhouse and its glass.
   * - `benches`, `supports`: the rowers' benches and what carries them.
   * - `oar`, `blade`, `oarlock`: each oar's wood, its blade and its lock.
   */
  export type Colored =
    | "hull"
    | "bottom"
    | "rail"
    | "helm"
    | "metal"
    | "spars"
    | "sails"
    | "house"
    | "window"
    | "benches"
    | "supports"
    | "oar"
    | "blade"
    | "oarlock";

  /** The authored colors of a ship whose author states none. */
  export const COLORS: Readonly<Record<Exclude<Colored, "hull">, string>> =
    SCENIC_SHIP_COLORS;

  /** A ship of a named kind. */
  export interface INamedParams extends ISharedParams {
    /** Which kind. */
    kind: Kind;
  }

  /**
   * A ship of no named kind, such as a longship with oars, a sail and a steering oar, or
   * a workboat whose house stands under a mast.
   */
  export interface IOwnParams extends ISharedParams {
    /** Selects the author's own form. */
    kind: "own";

    /** What the ship has. */
    form: IForm;

    /** What it is called; `ship` when absent. */
    name?: string;
  }

  /** The hull's four chief sizes, and any other in place of the ship's own. */
  export interface ISharedParams
    extends
      Partial<Record<Exclude<Dimension, ChiefDimension | "keelWidth">, number>>,
      Record<ChiefDimension, number> {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /**
     * How many benches an `oared` ship has along each side, the aft half of them
     * astern of the boarding gap.
     *
     * @type uint32
     * @minimum 1
     * @default 4
     */
    benches?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * The masts of a `squareSail` ship from aft to fore. Three with two yards
     * each when absent, placed by the ship's length and as tall as its beam asks.
     */
    masts?: readonly IMast[];

    /**
     * The sails' cloth as someone measured it. A sail without one keeps the shape
     * that `sailBelly` states.
     */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** The model's scene id. */
    id?: string;
  }
}
