import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentCarrierFitting,
  IAutoMovieEnvironmentOpeningFillModel,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IDeclareElevatorPartParams } from "../../../internal/architecture-parts/IDeclareElevatorPartParams";
import { declareElevatorPart } from "../../../internal/architecture-parts/declareElevatorPart";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { ELEVATOR_BANDS } from "../../../internal/passenger-conveyance/ELEVATOR_BANDS";
import { ELEVATOR_BUILD } from "../../../internal/passenger-conveyance/ELEVATOR_BUILD";
import { ELEVATOR_CARS } from "../../../internal/passenger-conveyance/ELEVATOR_CARS";
import { ELEVATOR_COLORS } from "../../../internal/passenger-conveyance/ELEVATOR_COLORS";
import { ELEVATOR_DOORS } from "../../../internal/passenger-conveyance/ELEVATOR_DOORS";
import { ELEVATOR_REFERENCE } from "../../../internal/passenger-conveyance/ELEVATOR_REFERENCE";
import { ELEVATOR_UNITS } from "../../../internal/passenger-conveyance/ELEVATOR_UNITS";
import { createElevatorArchetype } from "../../../internal/passenger-conveyance/createElevatorArchetype";
import { createElevatorLift } from "../../../internal/passenger-conveyance/createElevatorLift";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares the car of a passenger lift at a landing. */
export namespace AutoMovieArchetypeElevator {
  /**
   * A passenger lift's car at a landing: the least accessible car with a centred,
   * centre-opening door until its author states another plan. Its door may stand
   * `aside` of the middle and have other `leaves`, and the car a second door at its
   * `rear`.
   *
   * The car's floor is at the landing's level, `y = 0`, and the inside face of
   * its closed door lies in the plane `z = 0`, the car behind it toward `-Z`
   * and the landing toward `+Z`; a person enters walking `-Z`. The front
   * returns flank the door at the depth the regulation gives between the door's
   * face and the front return. Each door leaf slides out toward its own side until
   * the entrance is clear, behind the wall of the landing.
   *
   * A landing call station stands on that wall's landing face midway beside the
   * door on `+X`, at the drawn call height; `call` is its button. A `panel` adds
   * the riders' own buttons, one for each floor in a column on the inner face of
   * the front return on the same side.
   *
   * @param params The car's and the door's heights and any dimension the author
   *   fixes.
   * @param seed The seed that draws each height not given and every dimension
   *   with a published range.
   * @returns The car declaration for compiler.model.
   */
  export function create(
    params: AutoMovieArchetypeElevator.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeElevator.Affordance,
    AutoMovieArchetypeElevator.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createElevatorArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.conveyance,
    );
  }

  /**
   * What a lift place puts into its shaft and onto its landings, all out of one draw: the
   * car without a landing of its own, the doors of a landing before each of its entrances
   * and the call plate.
   *
   * The car stops at `front`, and with `rear` at `rear` as well. The leaves of a landing are
   * listed in the order of those of the car that stand before them.
   *
   * @param params The car's and the door's heights and any dimension the author fixes.
   * @param seed The seed that draws what the author leaves free.
   * @returns The declarations by their slots.
   */
  export function lift(
    params: Omit<AutoMovieArchetypeElevator.IParams, "id" | "detail">,
    seed?: number,
  ): AutoMovieArchetypeElevator.ILift {
    return createElevatorLift(params, seed);
  }

  /** The car, the landing doors and the call plate of one lift. */
  export interface ILift {
    /** The car. Its floor lies at the sill of a stop, and it runs by its `entrance`. */
    readonly car: IAutoMovieModelDeclaration<string, Dimension>;

    /** The ways out of the car, each with its leaves and the doors of a landing before it. */
    readonly entrances: Readonly<
      { front: ILiftEntrance } & Partial<Record<"rear", ILiftEntrance>>
    >;

    /** The call plate, its button at the drawn height. */
    readonly call: Omit<IAutoMovieEnvironmentCarrierFitting, "id">;
  }

  /** One way out of the car of a lift. */
  export interface ILiftEntrance {
    /** Site of the car through which one leaves it. */
    readonly site: "entrance" | "rearEntrance";

    /** The joints of the car's leaves there. */
    readonly joints: readonly (Leaf | RearLeaf)[];

    /** The doors of a landing before it, their joints in the same order. */
    readonly doors: IAutoMovieEnvironmentOpeningFillModel;
  }

  /**
   * The affordance ids:
   *
   * - `entrance`: the door's clear opening, an aperture in the plane of the
   *   door's inside face.
   * - `leftDoor`, `rightDoor`: the leaves that slide to `+X` and to `-X`, each as
   *   far as it clears the door. The next one behind the first one of a side is
   *   `leftDoor2` or `rightDoor2`, and so on.
   * - `rearEntrance`, `rearLeftDoor`, `rearRightDoor` and on, with `rear`: the same at
   *   the rear, on the same sides of `X`.
   * - `inside`: the car's floor, the surface the riders stand on.
   * - `call`: the landing call button, pressed along `-Z`.
   * - `floorButton1` and on, with a `panel` only: the riders' floor buttons,
   *   pressed along `+Z`, the lowest floor's first.
   */
  export type Affordance =
    | FloorButton
    | Leaf
    | RearLeaf
    | "entrance"
    | "rearEntrance"
    | "inside"
    | "call";

  /** The slider of a leaf, counted from 2 behind the first one that goes to its side. */
  export type Leaf = "leftDoor" | "rightDoor" | `leftDoor${number}` | `rightDoor${number}`;

  /** The slider of a leaf in the rear door. */
  export type RearLeaf = "rearLeftDoor" | "rearRightDoor" | `rearLeftDoor${number}` | `rearRightDoor${number}`;

  /** One leaf of a door. */
  export interface ILeaf {
    /**
     * Share of the door's clear width that it covers. Those of one door sum to 1.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    width: number;

    /** The side to which it slides: `left` is `+X`, `right` is `-X`. */
    to: "left" | "right";
  }

  /** A riders' floor button, counted from 1 at the lowest floor. */
  export type FloorButton = `floorButton${number}`;

  /** The riders' panel of floor buttons, metres. */
  export interface IPanel {
    /**
     * How many floors have a button.
     *
     * @type uint32
     * @minimum 1
     */
    floors: number;

    /**
     * Height of the lowest button's centre above the car's floor.
     *
     * @exclusiveMinimum 0
     */
    lowest: number;

    /**
     * Distance from one button's centre to the next one's above it.
     *
     * @exclusiveMinimum 0
     */
    pitch: number;

    /**
     * Side of each square button.
     *
     * @exclusiveMinimum 0
     */
    button: number;

    /**
     * How far a button goes in.
     *
     * @exclusiveMinimum 0
     */
    travel: number;
  }

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`: inside the car, side to side.
   * - `depth`: from the back wall to the door's inside face.
   * - `returnDepth`: from the back wall to the front return.
   * - `door`: the door's clear width.
   * - `height`: inside the car, its model's; `doorHeight`: the door's clear
   *   height, its model's.
   * - `callHeight`: the landing call button's centre above the floor.
   * - `frame`: width of the frame beside and above a landing door of a building's
   *   lift.
   * - `leafGap`: from a leaf to the landing's wall it slides behind.
   * - `stationWidth`, `stationHeight`, `stationDepth`: the landing call station's
   *   faceplate.
   * - `callButton`, `callTravel`: side of the square call button and how far it
   *   goes in.
   * - `buttonGap`: the space round every button in its hole.
   * - `panelPlate`, `panelMargin`: thickness of the riders' panel, and its plate on
   *   either side of the buttons.
   * - `mass`: the car, kilograms.
   */
  export type Dimension =
    | "width"
    | "depth"
    | "returnDepth"
    | "door"
    | "height"
    | "doorHeight"
    | "callHeight"
    | "frame"
    | "leafGap"
    | "stationWidth"
    | "stationHeight"
    | "stationDepth"
    | "callButton"
    | "callTravel"
    | "buttonGap"
    | "panelPlate"
    | "panelMargin"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    ELEVATOR_UNITS;

  /**
   * The car and door heights the KONE guide lists, millimetres: KONE MonoSpace
   * 4 DX Core and Pro / 300 and 500 DX planning guide: p. 2, car heights 2 100
   * and 2 200 mm (Core) and 2 100, 2 200, 2 300 and 2 400 mm (Pro); p. 9, door
   * heights 2 000, 2 100, 2 200 and 2 300 mm; centre-opening doors
   * (https://www.kone.co.uk/Images/KONE-MonoSpace-4-DX-Core-and-Pro-Planning-Guide-GBIR_tcm45-139450.pdf).
   */
  export type Height = keyof typeof ELEVATOR_DOORS | keyof typeof ELEVATOR_CARS;

  /**
   * The car heights inside the car, the MonoSpace 4 DX Pro's, metres, the least
   * first.
   */
  export const CARS: Readonly<
    Partial<Record<Height, Readonly<Partial<Record<Dimension, number>>>>>
  > = ELEVATOR_CARS;

  /** The door's clear heights, metres, the least first. */
  export const DOORS: Readonly<
    Partial<Record<Height, Readonly<Partial<Record<Dimension, number>>>>>
  > = ELEVATOR_DOORS;

  /**
   * The parameters: the heights, and any other dimension at the author's own
   * value. One left out keeps the published figure or is drawn from its published
   * range.
   */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions, Partial<
    Record<Exclude<Dimension, "height" | "doorHeight">, number>
  > {
    /** Position of the builder call. */
    readonly location?: IAutoMovieCompilerLocation;
    /** Wall, floor and roof thickness in metres. */
    readonly wall: number;
    /** Door panel thickness in metres. */
    readonly leaf: number;
    /** Empty car mass in kilograms. */
    readonly mass: number;
    /** The car's height inside, drawn from the seed when absent. */
    car?: Height;

    /**
     * The door's clear height, below the car's; drawn from the seed when
     * absent.
     */
    doorway?: Height;

    /**
     * The clear heights of a lift that is none of the maker's, metres, in place of
     * `car` and `doorway`: inside the car, and of the door below it.
     */
    heights?: {
      /** @exclusiveMinimum 0 */
      car: number;

      /** @exclusiveMinimum 0 */
      door: number;
    };

    /**
     * The leaves of the door from `-X` to `+X`; two halves that open from the middle
     * when absent. Leaves to one side stand one behind the other: two halves to the
     * `left` are a side-opening door, one whole leaf is a single sliding door.
     *
     * @minItems 1
     */
    leaves?: readonly ILeaf[];

    /** How far the door's middle stands from the car's toward `+X`, metres; 0 when absent. */
    aside?: number;

    /** Whether the car has the same door at its rear in place of a back wall. */
    rear?: boolean;

    /** The riders' floor buttons; none when absent. */
    panel?: IPanel;

    /** The model's id, unique in a scene; `elevator` when absent. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * What has a colour of its own:
   *
   * - `walls`: the car's walls, roof and front returns.
   * - `floor`: the car's floor.
   * - `doors`: the leaves, and the frame of a landing door.
   * - `landing`: the landing's wall round the doorway.
   * - `plates`: the faceplates of the call station and the riders' panel.
   * - `buttons`: the buttons in them.
   */
  export type Colored = "walls" | "floor" | "doors" | "landing" | "plates" | "buttons";

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> =
    ELEVATOR_COLORS;

  /** The published range of each dimension that has one, drawn when it is not stated. */
  export const BANDS: Readonly<
    Record<"door" | "callHeight", IAutoMovieModelBand>
  > = ELEVATOR_BANDS;

  /** The figure of each other dimension until its author states another. */
  export const REFERENCE: Readonly<
    Partial<Record<Dimension | "wall" | "leaf" | "mass", number>>
  > = {
    ...ELEVATOR_REFERENCE,
    ...ELEVATOR_BUILD,
  };

  /** Parameters for declaring an elevator car and landing doors as a reusable part. */
  export type IPartParams = IDeclareElevatorPartParams;

  /**
   * Declare a passenger elevator car at a landing with sliding doors, call button
   * and optional interior floor panel. Pass `detail: "high"` on
   * `AutoMovieArchetypePart.use(...)` for bevelled car sheets and button caps.
   */
  export function part(
    params: IPartParams = {},
  ): IAutoMoviePartAssembly {
    return declareElevatorPart(params);
  }
}
