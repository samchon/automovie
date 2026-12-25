import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { SANITARY_BANDS } from "../../../internal/plumbing-fixtures/SANITARY_BANDS";
import { SANITARY_COLORS } from "../../../internal/plumbing-fixtures/SANITARY_COLORS";
import { SANITARY_UNITS } from "../../../internal/plumbing-fixtures/SANITARY_UNITS";
import { createSanitaryArchetype } from "../../../internal/plumbing-fixtures/createSanitaryArchetype";
import { AutoMovieArchetypeBathtub } from "./AutoMovieArchetypeBathtub";
import { AutoMovieArchetypeKitchenSink } from "./AutoMovieArchetypeKitchenSink";
import { AutoMovieArchetypeShower } from "./AutoMovieArchetypeShower";
import { AutoMovieArchetypeToilet } from "./AutoMovieArchetypeToilet";
import { AutoMovieArchetypeWashbasin } from "./AutoMovieArchetypeWashbasin";

/** The plumbed fixtures of a home, each by its kind: washbasin, kitchen sink, toilet, bath and shower. */
export namespace AutoMovieArchetypeSanitary {
  /**
   * Read a saved sanitary recipe and call the corresponding fixed producer.
   *
   * @param params The saved kind and its recorded model, dimensions or
   *   identifier.
   * @param seed The seed used by the selected producer under the original draw
   *   key.
   * @returns The selected fixture declaration.
   */
  export function create(
    params: AutoMovieArchetypeSanitary.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSanitary.Affordance,
    AutoMovieArchetypeSanitary.Dimension
  > {
    return createSanitaryArchetype(params, seed);
  }

  /**
   * The kinds of plumbing fixture, each built by its own producer:
   *
   * - `washbasin`: a wall-mounted washbasin with a mixer tap,
   *   `AutoMovieArchetypeWashbasin`.
   * - `kitchenSink`: a bowl in a worktop on its cabinet with a mixer tap,
   *   `AutoMovieArchetypeKitchenSink`.
   * - `toilet`: a close-coupled toilet, `AutoMovieArchetypeToilet`.
   * - `bathtub`: a recessed bath, `AutoMovieArchetypeBathtub`.
   * - `shower`: a transfer shower with a wall seat, `AutoMovieArchetypeShower`.
   */
  export type Kind = "washbasin" | "kitchenSink" | "toilet" | "bathtub" | "shower";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    washbasin: true,
    kitchenSink: true,
    toilet: true,
    bathtub: true,
    shower: true,
  });

  /**
   * The affordance ids, by kind:
   *
   * - Washbasin and kitchen sink: `edge` (ledge, the top's front edge), `bowl` (surface over the
   *   basin), `tap` (knob, the mixer's lever turned), `lift` (hinge, the lever
   *   lifted, riding `tap`), `mouth` (socket, the mixer's mouth facing down);
   * - Toilet: `seat` (seat, facing `+Z`), `lid` (hinge, lowering the lid from
   *   open), `ring` (hinge, lifting the seat ring), `flush` (hinge, the tank's
   *   lever), `flushGrip` (bar, where a hand takes that lever);
   * - Bathtub: `edge` (ledge, the apron's top edge), `top` (surface, the apron's
   *   top face), `bottom` (surface, the well's floor), `seat` (seat, on the
   *   well's floor against its `-X` end, facing `+X`), `backrest` (surface,
   *   that end wall's inner face up to the rim);
   * - Shower: `top` (surface, the floor), `threshold` (ledge, the front edge),
   *   `entry` (aperture, the opening, its `+Z` into the stall), `seat` (seat,
   *   facing `-X`), `control` (knob, the valve), `spray` (socket, the shower
   *   head's face, facing down).
   */
  export type Affordance =
    | "edge"
    | "bowl"
    | "tap"
    | "lift"
    | "mouth"
    | "seat"
    | "lid"
    | "ring"
    | "flush"
    | "flushGrip"
    | "bottom"
    | "threshold"
    | "entry"
    | "control"
    | "spray"
    | "backrest"
    | "top";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `rim`: a basin's, a worktop's or a bath's top front edge above the floor.
   * - `basinDepth`: a basin block's depth under its rim.
   * - `width`, `depth`, `length`: the fixture along `X`, out from the wall along
   *   `Z`, and a toilet's bowl front or a bath's length.
   * - `bowlWidth`, `bowlDepth`: a basin's opening.
   * - `deck`: the middle of the deck behind that centred opening, out from the
   *   basin's back, where the mixer stands. It follows from the two depths.
   * - `floorThickness`: a basin's bottom, and the whole sheet of a kitchen sink's
   *   bowl.
   * - `worktop`, `panel`, `knee`: the thickness of a kitchen sink's worktop and of its
   *   cabinet's panels, and how far the worktop reaches over the cabinet's front.
   * - `tapHeight`, `tapReach`, `tapOutlet`, `tapDiameter`, `spoutDiameter`,
   *   `leverWidth`, `leverHeight`, `leverDepth`: a basin mixer's, as
   *   `AutoMovieArchetypeTap`'s `height`, `reach`, `outlet`, `diameter` and the
   *   same names.
   * - `leverTurn`, `leverLift`: that lever's turn to either side and its lift,
   *   degrees.
   * - `seat`: a toilet's or a shower seat's top above the floor.
   * - `seatDepth`: a toilet seat's from its hinge line to its front; a shower
   *   seat's out from its wall.
   * - `seatThickness`, `seatGap`: a shower seat's, and what it leaves to the
   *   entry.
   * - `ring`, `lid`: a toilet seat ring's thickness and its lid's.
   * - `openingWidth`, `openingDepth`: the ring's opening, which is the bowl's.
   * - `floorWidth`, `floorDepth`: the bowl's floor inside.
   * - `footWidth`, `footDepth`: a toilet's foot on the floor.
   * - `wallGap`: a toilet's back out from the wall.
   * - `tankWidth`, `tankDepth`, `tankTop`: a toilet tank's.
   * - `wellLength`, `wellWidth`, `waterDepth`: a bath well's floor and its depth
   *   of water to the overflow.
   * - `wellDepth`: a bath's rim to the well's floor, with the freeboard over the
   *   overflow, or a toilet bowl's under its ring.
   * - `interior`, `wall`, `wallHeight`, `threshold`: a shower's inside, square,
   *   its walls' thickness and height and its front step.
   * - `control`: a shower valve's height above the floor.
   * - `valveRadius`, `valveProjection`, `valveTurn`: that valve's handle and its
   *   turn, degrees.
   * - `sprayHeight`, `sprayReach`: the shower head's face above the floor and its
   *   middle out from its wall.
   * - `headRadius`, `headThickness`, `armRadius`: that head and its arm.
   * - `drainRadius`, `drainRise`: the drain's cover and its height on the floor.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "rim"
    | "basinDepth"
    | "width"
    | "depth"
    | "length"
    | "bowlWidth"
    | "bowlDepth"
    | "deck"
    | "floorThickness"
    | "worktop"
    | "panel"
    | "knee"
    | "tapHeight"
    | "tapReach"
    | "tapOutlet"
    | "tapDiameter"
    | "spoutDiameter"
    | "leverWidth"
    | "leverHeight"
    | "leverDepth"
    | "leverTurn"
    | "leverLift"
    | "seat"
    | "seatDepth"
    | "seatThickness"
    | "seatGap"
    | "ring"
    | "lid"
    | "openingWidth"
    | "openingDepth"
    | "floorWidth"
    | "floorDepth"
    | "footWidth"
    | "footDepth"
    | "wallGap"
    | "tankWidth"
    | "tankDepth"
    | "tankTop"
    | "wellLength"
    | "wellWidth"
    | "waterDepth"
    | "wellDepth"
    | "interior"
    | "wall"
    | "wallHeight"
    | "threshold"
    | "control"
    | "valveRadius"
    | "valveProjection"
    | "valveTurn"
    | "sprayHeight"
    | "sprayReach"
    | "headRadius"
    | "headThickness"
    | "armRadius"
    | "drainRadius"
    | "drainRise"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SANITARY_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `body`: the basin, the toilet with its tank, the bath, and the shower's
   *   tray and walls.
   * - `bowl`, `worktop`, `cabinet`: a kitchen sink's bowl, its worktop and the cabinet
   *   under it.
   * - `fittings`: a basin's mixer, and a shower's valve, head, arm and drain.
   * - `lever`: the mixer's lever.
   * - `ring`, `lid`, `flush`: a toilet's seat ring, its lid and its flush lever.
   * - `seat`: a shower's wall seat.
   */
  export type Colored =
    | "body"
    | "bowl"
    | "worktop"
    | "cabinet"
    | "fittings"
    | "lever"
    | "ring"
    | "lid"
    | "flush"
    | "seat";

  /** The authored colors of a fixture whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SANITARY_COLORS;

  /** The parameters: the kind, and that kind's own. */
  export type IParams =
    | ({ kind: "washbasin" } & AutoMovieArchetypeWashbasin.IParams)
    | ({ kind: "kitchenSink" } & AutoMovieArchetypeKitchenSink.IParams)
    | ({ kind: "bathtub" } & AutoMovieArchetypeBathtub.IParams)
    | ({ kind: "shower" } & AutoMovieArchetypeShower.IParams)
    | ({ kind: "toilet" } & AutoMovieArchetypeToilet.IParams);

  /** The published figures and ranges, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = SANITARY_BANDS;

  /** The fixed producer of each saved kind. */
  export const PRODUCERS = {
    washbasin: AutoMovieArchetypeWashbasin.create,
    kitchenSink: AutoMovieArchetypeKitchenSink.create,
    toilet: AutoMovieArchetypeToilet.create,
    bathtub: AutoMovieArchetypeBathtub.create,
    shower: AutoMovieArchetypeShower.create,
  } as const satisfies Readonly<
    Record<Kind, (
      ...args: never[]
    ) => IAutoMovieModelDeclaration>
  >;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
