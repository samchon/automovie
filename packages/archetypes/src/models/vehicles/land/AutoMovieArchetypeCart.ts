import type {
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelFigures,
  IAutoMovieModelSource,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMovieVector3,
} from "@automovie/interface";

import { declareCartPart } from "../../../internal/part-templates/land/declareCartPart";
import { declareShoppingTrolleyPart } from "../../../internal/part-templates/land/declareShoppingTrolleyPart";
import { declareWheelbarrowPart } from "../../../internal/part-templates/land/declareWheelbarrowPart";

import type { MATERIAL_DENSITIES } from "../../../internal/authored-measures/MATERIAL_DENSITIES";
import { createCartArchetype } from "../../../internal/seeded-parameters/createCartArchetype";
import { CART_BANDS } from "../../../internal/wheeled-carriages/CART_BANDS";
import { CART_CARRIAGE } from "../../../internal/wheeled-carriages/CART_CARRIAGE";
import { CART_COLORS } from "../../../internal/wheeled-carriages/CART_COLORS";
import { CART_KINDS } from "../../../internal/wheeled-carriages/CART_KINDS";
import { CART_LIMBER } from "../../../internal/wheeled-carriages/CART_LIMBER";
import { CART_MODELS } from "../../../internal/wheeled-carriages/CART_MODELS";
import { CART_NAMES } from "../../../internal/wheeled-carriages/CART_NAMES";
import { CART_PART_REFERENCE } from "../../../internal/wheeled-carriages/CART_PART_REFERENCE";
import { CART_READINGS } from "../../../internal/wheeled-carriages/CART_READINGS";
import { CART_RESTS } from "../../../internal/wheeled-carriages/CART_RESTS";
import { CART_SOURCES } from "../../../internal/wheeled-carriages/CART_SOURCES";
import { CART_UNITS } from "../../../internal/wheeled-carriages/CART_UNITS";
import { CART_WAGON } from "../../../internal/wheeled-carriages/CART_WAGON";
import type { ICartCarriage } from "../../../internal/wheeled-carriages/ICartCarriage";
import type { ICartHarnessLine } from "../../../internal/wheeled-carriages/ICartHarnessLine";
import type { ICartLimber } from "../../../internal/wheeled-carriages/ICartLimber";
import type { ICartModels } from "../../../internal/wheeled-carriages/ICartModels";
import type { ICartWagon } from "../../../internal/wheeled-carriages/ICartWagon";
import { cartHarnessLines } from "../../../internal/wheeled-carriages/cartHarnessLines";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeCarriage } from "./AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeChariot } from "./AutoMovieArchetypeChariot";
import { AutoMovieArchetypeHorseCart } from "./AutoMovieArchetypeHorseCart";
import { AutoMovieArchetypeLimber } from "./AutoMovieArchetypeLimber";
import { AutoMovieArchetypeRickshaw } from "./AutoMovieArchetypeRickshaw";
import { AutoMovieArchetypeShoppingTrolley } from "./AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeWagon } from "./AutoMovieArchetypeWagon";
import { AutoMovieArchetypeWheelbarrow } from "./AutoMovieArchetypeWheelbarrow";

/** Wheeled load carriers, pushed by hand or drawn. */
export namespace AutoMovieArchetypeCart {
  /**
   * A wheeled load carrier, pushed by hand or drawn: a shopping trolley, a
   * wheelbarrow, a horse's two-wheeled cart, a runner's rickshaw, a pair's
   * chariot, an artillery limber, a four-wheeled wagon or a closed carriage.
   *
   * The carrier stands on the floor with its front toward `+Z`. A trolley and a
   * wheelbarrow are pushed from behind at `-Z`: a trolley by the one `grip`
   * bar across its back, a wheelbarrow lifted and pushed by its two handles,
   * `leftGrip` on `+X`; `load` is the floor of the basket or the tray. A
   * drawn kind's (rear) axle runs along `X` under the origin, and its
   * `coupling` is where it is drawn from, ahead along `+Z`: a cart's shafts at
   * the animal's tugs, a rickshaw's shafts at the runner's hands, a chariot's, a
   * limber's, a wagon's or a carriage's pole at its end. A wagon's and a
   * carriage's front axle turns on `frontAxle` about its pivot, `wheelbase`
   * ahead of the rear axle, carrying the pole. Each road wheel
   * spins on a hinge.
   *
   * Each drawn kind is a name for the parts it has. A carrier without a name here, such
   * as a handcart or a wagonette, is `own` and states those parts itself.
   *
   * @param params The kind, its read model and options, and any dimension the
   *   author fixes; or an `own` carrier's parts and sizes.
   * @param seed Required when a catalogue choice or range remains open.
   * @returns A declaration with contact sites and wheels that roll.
   */
  export function create(
    params: AutoMovieArchetypeCart.IParams | AutoMovieArchetypeCart.IOwnParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  > {
    return createCartArchetype(params, seed);
  }

  /** Each kind's own family function. */
  export const PRODUCERS = {
    get trolley(): (
      params: AutoMovieArchetypeShoppingTrolley.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeShoppingTrolley.Affordance,
      AutoMovieArchetypeCart.Dimension
    > {
      return AutoMovieArchetypeShoppingTrolley.create;
    },
    get wheelbarrow(): (
      params: AutoMovieArchetypeWheelbarrow.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeWheelbarrow.Affordance,
      AutoMovieArchetypeCart.Dimension
    > {
      return AutoMovieArchetypeWheelbarrow.create;
    },
    get cart(): (
      params: AutoMovieArchetypeHorseCart.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeHorseCart.Affordance,
      AutoMovieArchetypeCart.Dimension
    > {
      return AutoMovieArchetypeHorseCart.create;
    },
    get rickshaw(): (
      params: AutoMovieArchetypeRickshaw.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeRickshaw.Affordance,
      AutoMovieArchetypeCart.Dimension
    > {
      return AutoMovieArchetypeRickshaw.create;
    },
    get chariot(): (
      params: AutoMovieArchetypeChariot.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeChariot.Affordance,
      AutoMovieArchetypeCart.Dimension
    > {
      return AutoMovieArchetypeChariot.create;
    },
    get limber(): (
      params: AutoMovieArchetypeLimber.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeLimber.Affordance,
      AutoMovieArchetypeCart.Dimension
    > {
      return AutoMovieArchetypeLimber.create;
    },
    get wagon(): (
      params: AutoMovieArchetypeWagon.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeWagon.Affordance,
      AutoMovieArchetypeCart.Dimension
    > {
      return AutoMovieArchetypeWagon.create;
    },
    get carriage(): (
      params: AutoMovieArchetypeCarriage.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeCarriage.Affordance,
      AutoMovieArchetypeCart.Dimension
    > {
      return AutoMovieArchetypeCarriage.create;
    },
  } satisfies Readonly<Record<Kind, unknown>>;

  /**
   * The read models by kind, each picked whole; a trolley, a wheelbarrow, a
   * limber and a wagon have none:
   *
   * - `multiUse`, `dennettGig`: a cart's multi-use cart and the Dennett gig.
   * - `edo89210382`, `edo90360001`, `powerhouse245268`: a rickshaw's Edo-Tokyo
   *   Museum 89210382 and 90360001 and the Powerhouse Museum's 245268.
   * - `carter120`, `carter121`, `carter122`, `carter161`, `carter332`,
   *   `carter333`: a chariot's six from the tomb of Tutankhamun, by Carter's
   *   object numbers.
   * - `brewster`, `minerStevens`, `peters`: a carriage's Brewster, Miner and
   *   Stevens, and Peters broughams.
   */
  export type Model =
    | keyof typeof CART_MODELS.figures.cart
    | keyof typeof CART_MODELS.figures.rickshaw
    | keyof typeof CART_MODELS.figures.chariot
    | keyof typeof CART_MODELS.figures.carriage;

  /** A trolley's castors, by their wheels' diameter: 100 or 125 mm. */
  export type Castor = keyof typeof CART_MODELS.castors.trolley;

  /**
   * A cart's read shafts, by their length: the multi-use cart's 89.5 or 93.5
   * in.
   */
  export type Shaft = keyof typeof CART_MODELS.shafts.multiUse;

  /**
   * The kinds of carrier:
   *
   * - `trolley`: a shopping trolley, `AutoMovieArchetypeShoppingTrolley`.
   * - `wheelbarrow`: a wheelbarrow, `AutoMovieArchetypeWheelbarrow`.
   * - `cart`: a horse's two-wheeled cart, `AutoMovieArchetypeHorseCart`.
   * - `rickshaw`: a runner's rickshaw, `AutoMovieArchetypeRickshaw`.
   * - `chariot`: a pair's chariot, `AutoMovieArchetypeChariot`.
   * - `limber`: an artillery limber, `AutoMovieArchetypeLimber`.
   * - `wagon`: a four-wheeled wagon, `AutoMovieArchetypeWagon`.
   * - `carriage`: a closed carriage, `AutoMovieArchetypeCarriage`.
   */
  export type Kind =
    | "trolley"
    | "wheelbarrow"
    | "cart"
    | "rickshaw"
    | "chariot"
    | "limber"
    | "wagon"
    | "carriage";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = CART_KINDS;

  /** Each kind's model name. */
  export const NAMES: Readonly<Record<Kind, string>> = CART_NAMES;

  /**
   * What each kind's tyres are made of: a wheelbarrow's pneumatic tyre of
   * rubber, a wagon's iron tyres, which rest on stone. The other kinds state no
   * material, so their friction is unknown.
   */
  export const RESTS: Readonly<Record<Kind, IRestsEntry>> = CART_RESTS;

  /**
   * The read carriers by kind, each whole, with the options picked on their own
   * axes and the range of horses a cart is made for.
   *
   * - A trolley's castors: Wanzl's EL series rolls on "castor wheels with 100 or
   *   125 mm diameters", not tied to a model, so the castor is its own axis.
   * - A horse's two-wheeled cart: the multi-use cart for 14.2 to 16.3 hh horses, 43
   *   in wheels set 57 in apart hub to hub, its shafts 89.5 or 93.5 in, the
   *   shafts its own axis (https://www.gypsyhorses.com/sales/cart.htm); and the
   *   Dennett gig at York Castle Museum, wheels 4 ft 5 in, its horse not stated
   *   (https://www.thecarriagefoundation.org.uk/item/dennett-gig). A cart made
   *   for a stated range of horses (`ranges`) is picked only for an `animal` whose
   *   withers height lies in it.
   * - A rickshaw: the Edo-Tokyo Museum's 89210382 (102 x 213 x 197 cm, wheels 108
   *   cm; https://www.edohakuarchives.jp/detail-103045.html) and 90360001 (183 x
   *   107 x 198 cm; https://museumcollection.tokyo/en/works/6541188), and the
   *   Powerhouse's 245268 (1350 x 900 x 2150 mm;
   *   https://collection.powerhouse.com.au/object/245268), the longest unlabelled
   *   size taken as the length and the width as the side-to-side one.
   * - A chariot: Carter's six from the tomb of Tutankhamun, Griffith Institute TAA
   *   i.3.8.17
   *   (https://tutankhamun.griffith.ox.ac.uk/scientific-notes/taa-i38-chariots/taa-i3817):
   *   the body's greatest width and height, the floor's depth, the pole and the
   *   wheels. The notes' rows leave cells blank and the transcription collapses
   *   them, so where a row has a gap the column of each later figure is inferred
   *   from its position: the pole of 121, 161 and 332, and 333's wheel, are
   *   inferred. A figure a row lacks is drawn from Crouwel's stated ranges over
   *   the six (`BANDS`).
   * - A carriage: the Brewster brougham of 1893 (H 78.5 in, W 68, L 145.5,
   *   wheelbase 91.5, wheels 36.5 and 48.25 in) and the Miner, Stevens brougham
   *   of 1840-1860 (H 79, W 69, L 153, wheelbase 105, wheels 42 and 50 in) at The
   *   Henry Ford
   *   (https://www.thehenryford.org/collections/explore/artifact/33937,
   *   https://www.thehenryford.org/collections/explore/artifact/7881), and the
   *   Peters bow-fronted double brougham of 1880 at York Castle Museum (H 6 ft 2
   *   in, L 11 ft 7 in, W 5 ft 5 in, wheels 3 ft and 3 ft 8 in;
   *   https://thecarriagefoundation.org.uk/item/bow-fronted-double-brougham); the
   *   smaller wheel is taken as the front.
   */
  export const MODELS: Readonly<ICartModels> = CART_MODELS;

  /**
   * A wheelbarrow handgrip's length, metres: the 130 mm of the Matador M-130-L4
   * data sheet.
   */
  export const GRIP: number = CART_READINGS.grip;
  /**
   * A single horse's driving lines' length from the bit, metres: the 14 ft of
   * stock horse lines.
   */
  export const LINES: number = CART_READINGS.lineLength;
  /** A single horse's driving line's width, metres: 3/4 in leather reins. */
  export const LINE: number = CART_READINGS.line;
  /**
   * The traces and driving lines between a horse in harness and the cart it
   * draws, each through the named sites of the horse and then of the cart. A
   * trace pulls the single tree from the breast collar's point of draft. A
   * driving line passes from the bit through the ring on the breastplate's neck
   * strap and the saddle's terret to the cart's line grip (Harness Stuff).
   */
  export function harnessLines(
    traceRadius: number,
  ): readonly Readonly<ICartHarnessLine>[] {
    return cartHarnessLines(traceRadius);
  }
  /**
   * A rickshaw seat's width, metres: 21 in, from the Hong Kong public rickshaw
   * rules of 1882.
   */
  export const RICKSHAW_SEAT_WIDTH: number = CART_READINGS.rickshawSeat;
  /**
   * A rickshaw footboard's distance ahead of the seat, metres: 23 in from the
   * seat to the footboard's front, from the same rules.
   */
  export const RICKSHAW_FOOTBOARD: number = CART_READINGS.rickshawFootboard;
  /** Estimated radius of a shaft, metres. */
  export const SHAFT_RADIUS: number = CART_PART_REFERENCE.shafts.shaftDiameter! /
    2;
  /** Estimated thickness of a wagon body's boards, metres. */
  export const BOARD: number = CART_PART_REFERENCE.bodies.bed.board!;

  /**
   * What an author may color, each kind having some of them:
   *
   * - `metal`, `wood`, `paint`, `cloth`: a drawn kind's iron, bare wood, painted body
   *   and cushions; `coachPaint` a wagon body's or carriage's darker paint, and `glass`
   *   a carriage's windows.
   * - `steel`, `rubber`: a pushed kind's tubes and its tyres and grips.
   * - `wire`, `handle`: a trolley's basket and push bar.
   * - `tray`: a wheelbarrow's.
   */
  export type Colored =
    | "metal"
    | "wood"
    | "paint"
    | "cloth"
    | "coachPaint"
    | "glass"
    | "steel"
    | "wire"
    | "rubber"
    | "handle"
    | "tray";

  /** The authored color of each. */
  export const COLORS: Readonly<Record<Colored, string>> = CART_COLORS;

  /**
   * A limber's frame, measured and derived from The Ordnance Manual (1861), pp.
   * 74 and 77.
   */
  export const LIMBER: Readonly<ICartLimber> = CART_LIMBER;
  /**
   * A wagon's places beyond its dimension bands, from the Army's specification
   * where it gives them.
   */
  export const WAGON: Readonly<ICartWagon> = CART_WAGON;
  /** Estimated places of a carriage beyond its museum record. */
  export const CARRIAGE: Readonly<ICartCarriage> = CART_CARRIAGE;

  /**
   * The affordance ids; a kind lacks the ids of the parts it does not have:
   *
   * - `grip`: a trolley's push bar.
   * - `leftGrip`, `rightGrip`: the trolley's hand stations on its bar or the
   *   wheelbarrow's handgrips on `+X` and `-X`.
   * - `load`: the floor of a trolley's basket, a wheelbarrow's tray or a limber's
   *   chest.
   * - `coupling`: where a drawn kind is drawn from: the middle between a cart's
   *   shafts at the animal's tugs or a rickshaw's at the runner's hands, or the
   *   end of a chariot's, limber's, wagon's or carriage's pole.
   * - `leftGrip`, `rightGrip`: a rickshaw's shafts where the runner's hands
   *   hold them, on `+X` and `-X`.
   * - `seat`: a cart's, rickshaw's or carriage's inside seat, or a limber
   *   chest's lid the gunners ride on, facing forward.
   * - `footboard`: where the feet rest ahead of a cart's or rickshaw's seat.
   * - `inside`: a chariot's floor, where its crew stands.
   * - `edge`: the top of a chariot's front siding, held by its crew.
   * - `chest`: a limber chest's lid on its hinge at its rear edge; a positive
   *   travel lifts its front.
   * - `pintle`: a limber's hook at its rear, which takes a gun's trail.
   * - `leftSpin`, `rightSpin`: a two-wheeled drawn kind's road wheels' roll about
   *   the axle, a positive travel rolling them forward.
   * - `wheelSpin`: a wheelbarrow's wheel's roll.
   * - `frontLeftSwivel`, `frontRightSwivel`, `rearLeftSwivel`, `rearRightSwivel`: a
   *   trolley's castors turning about their upright pins without a stop.
   *   At rest each trails toward the back, and its wheel's roll rides it.
   * - `frontAxle`: a wagon's or carriage's front axle turning about its pivot
   *   over the axle, positive to the left; the front wheels and drawbar pitch
   *   pivot ride it.
   * - `drawbarPitch`: the hinge of a four-wheeler's fixed-length pole on the pin
   *   ahead of its front axle, about +X, positive lowering the forward end;
   *   coupling rides it. It ends where the pole's end meets the ground and where
   *   the pole comes under the body.
   * - `hood`, `hoodFold`: a rickshaw's hood where it is given: its lip, a positive
   *   travel folding it back behind the seat, and the gore between, which follows
   *   at half the turn.
   * - `frontLeftSpin`, `frontRightSpin`, `rearLeftSpin`, `rearRightSpin`: a
   *   four-wheeled kind's road wheels' roll, the front pair riding
   *   `frontAxle`, or a trolley's castor wheels' roll.
   * - `inside`: a wagon body's floor, inside.
   * - `box`: a carriage's box seat at its front, facing forward.
   * - `leftLineGrip`, `rightLineGrip`: where the driving lines are held: a
   *   cart's behind the terrets, `+X` forward along the line, a carriage's
   *   ahead of the box, for a team's reins.
   * - `leftTrace`, `rightTrace`: the ends of a cart's single tree, where the
   *   animal's traces are hooked.
   * - `leftDoor`, `rightDoor`: a carriage's doors' hinges at their front edges; a
   *   positive travel swings a door outward. `leftAperture`, `rightAperture`:
   *   the openings behind them, passed through into the carriage.
   */
  export type Affordance =
    | "grip"
    | "leftGrip"
    | "rightGrip"
    | "load"
    | "coupling"
    | "seat"
    | "footboard"
    | "inside"
    | "edge"
    | "chest"
    | "pintle"
    | "leftSpin"
    | "rightSpin"
    | "wheelSpin"
    | "frontLeftSwivel"
    | "frontRightSwivel"
    | "rearLeftSwivel"
    | "rearRightSwivel"
    | "frontAxle"
    | "drawbarPitch"
    | "frontLeftSpin"
    | "frontRightSpin"
    | "rearLeftSpin"
    | "rearRightSpin"
    | "box"
    | "leftDoor"
    | "rightDoor"
    | "leftAperture"
    | "rightAperture"
    | "leftLineGrip"
    | "rightLineGrip"
    | "leftTrace"
    | "rightTrace"
    | "hood"
    | "hoodFold";

  /** Every affordance id, for a caller that reads an id at run time. */
  export const AFFORDANCES: readonly Affordance[] = [
    "grip",
    "leftGrip",
    "rightGrip",
    "load",
    "coupling",
    "leftGrip",
    "rightGrip",
    "seat",
    "footboard",
    "inside",
    "edge",
    "chest",
    "pintle",
    "leftSpin",
    "rightSpin",
    "wheelSpin",
    "frontLeftSwivel",
    "frontRightSwivel",
    "rearLeftSwivel",
    "rearRightSwivel",
    "frontAxle",
    "drawbarPitch",
    "frontLeftSpin",
    "frontRightSpin",
    "rearLeftSpin",
    "rearRightSpin",
    "inside",
    "box",
    "leftDoor",
    "rightDoor",
    "leftAperture",
    "rightAperture",
    "leftLineGrip",
    "rightLineGrip",
    "leftTrace",
    "rightTrace",
    "hood",
    "hoodFold",
  ];

  /**
   * The free dimensions, metres unless stated; a kind lacks those of the parts
   * it does not have:
   *
   * - `length`, `width`: a pushed kind's overall size along `+Z` and `+X`; a
   *   rickshaw's overall length, wheels and shafts included, and width; a
   *   limber's frame without wheels or pole; a wagon body's inside length at
   *   its floor and width; a carriage's overall length and width.
   * - `height`: a carriage's overall height.
   * - `bedDepth`: a wagon body's inside depth.
   * - `frontWheelDiameter`: a four-wheeled kind's front wheels; `wheelDiameter`
   *   is then its hind wheels'.
   * - `wheelbase`: a four-wheeled kind's front axle's pivot to its rear axle.
   * - `handleHeight`: a pushed kind's handle above the floor, a wheelbarrow's at
   *   rest.
   * - `handleSpacing`: the length of a trolley's push bar, or between a
   *   wheelbarrow's two handles.
   * - `gripDiameter`: a pushed kind's handle where the hands hold it.
   * - `wheelDiameter`: a castor or a road wheel.
   * - `track`: between a drawn kind's wheels, centre to centre.
   * - `shaftLength`: a cart's shafts from the tip to the single tree.
   * - `clearance`: a cart's single tree behind the animal's point of buttock,
   *   which sets the shafts' length where they are not read; beside read shafts
   *   it follows from their length and the animal, and cannot be fixed. Below zero it is
   *   how much too short they are.
   * - `seatHeight`: a cart's or rickshaw's seat, or a carriage's inside seat,
   *   above the ground.
   * - `boxHeight`: a carriage's box seat above the ground.
   * - `floorHeight`: a carriage body's floor above the ground.
   * - `doorWidth`, `doorHeight`: a carriage's door and the opening it leaves.
   * - `gripHeight`: a rickshaw's shafts above the ground.
   * - `gripLength`: the run held at the tip of each rickshaw shaft or
   *   wheelbarrow handle.
   * - `shaftSpacing`: between a rickshaw's two shafts, centre to centre.
   * - `singleTreeAhead`: a cart's single tree ahead of its axle.
   * - `floorWidth`, `floorDepth`: a chariot floor's width across and depth along
   *   it.
   * - `railHeight`: a chariot's siding above its floor.
   * - `poleLength`: a chariot's pole from the axle to the yoke; a limber's pole
   *   beyond its frame; a wagon's tongue; a carriage's pole from its front axle.
   * - `withersHeight`: the height at the withers of the animal before a cart.
   * - `withersAhead`, `buttockAhead`, `tugAhead`: how far ahead of the animal's own
   *   origin its withers, its buttock and its tugs lie, the hind ones below zero.
   * - `tugX`, `terretX`: how far out from the animal's middle its barrel is at the tug
   *   and its terret lies.
   * - `tugHeight`, `terretHeight`, `draftHeight`: the tugs, the terrets and the points of
   *   draft above the ground.
   * - `yokeHeight`: the yoke on the animals' withers above the ground. `yokeGap`: how
   *   far above it the end of a fixed pole lies.
   * - `lineGripHeight`, `lineGripAhead`: the driving grips above the ground and ahead of a
   *   cart's axle or a carriage's front axle.
   * - `lineGripSpacing`: between a carriage's two line grips.
   * - `basketDepth`: a trolley's basket from its floor to its rim, `rimDrop`
   *   below the push bar; `rearGap`: from the bar's back to the basket.
   * - `wire`, `wirePitch`: the thickness of the basket's wires and the most
   *   between two.
   * - `frameTube`: the diameter of a pushed kind's chassis tubes; `frameWall`:
   *   the wall of a wheelbarrow's; `frameWidth`: between its two rails at the
   *   legs.
   * - `castorInset`, `castorSetback`: a trolley's castor's pin in from the side
   *   and from the end of the chassis.
   * - `castorWidth`, `castorTrail`, `castorRise`, `castorLeg`: a castor wheel's
   *   width, its axle's distance behind the pin, the room over the wheel up to
   *   the chassis, and the thickness of a fork leg.
   * - `trayLength`, `trayDepth`: a wheelbarrow's tray at its brim and from its
   *   floor to it, the brim as wide as `width`; `trayFloorLength`,
   *   `trayFloorWidth`: its floor; `trayNose`: the brim's front ahead of the
   *   floor's; `trayBehind`: the floor's front behind the wheel's axle;
   *   `trayHeight`: its underside above the ground; `sheet`: its thickness.
   * - `wheelWidth`, `tyreDepth`, `rimWidth`, `wheelRoom`: a wheelbarrow's tyre
   *   along the axle, its depth to the rim, the rim along the axle, and the
   *   room between the tyre and the frame beside it.
   * - `wheelWidth`, `tyreDepth`, `rimDepth`, `hubDiameter`, `hubLength`,
   *   `spokeDiameter`, `axleDiameter`: a drawn kind's road wheels: the rim and its
   *   tyre along the axle, the tyre from its tread to the rim, the rim from the
   *   tyre to the spokes, the hub, a spoke, and the axle, which ends at the hubs'
   *   outer faces.
   * - `board`: the thickness of a wagon body's or a limber chest's boards, or of a
   *   carriage's floor and roof.
   * - `chestLength`, `chestWidth`, `chestDepth`: a limber's chest inside, across
   *   the limber, along it and down it. `frameRear`: its frame's end behind the
   *   axle. `pintleHeight`: its hook above the ground.
   * - `tongueHeight`: the end of a wagon's tongue above the ground at rest, or of a
   *   chariot's or an own two-wheeler's pole, which an `animal` gives.
   *   `bedRise`: its floor above the hind axle's middle. `floorBoard`: that
   *   floor's thickness. `bolsterDepth`: each bolster under it along the wagon.
   * - `poleDiameter`, `poleHitch`, `houndDiameter`: a four-wheeler's pole, its
   *   hinge ahead of the front axle, and the two bars that carry that hinge.
   * - `turnGap`: the room that the turning front wheels leave to the body.
   * - `noseAcross`, `noseAlong`, `noseRise`, `noseReach`: how far the front corner
   *   of the body over a four-wheeler's pole lies from the pole's hinge, across,
   *   along, up and straight, which follow from its other sizes and cannot be
   *   fixed.
   * - `wall`: the thickness of a carriage's walls and doors. `hubGap`, `axleGap`:
   *   the room between its body and the hubs beside it and the hind axle.
   * - `benchDepth`, `benchGap`, `backHeight`: its inside bench, the room behind it
   *   and at its ends, and its back above it. `pillar`: between the bench and the
   *   door.
   * - `stile`, `sillHeight`, `pane`: a door's frame round its window, the window's
   *   lower edge above the floor and its glass.
   * - `boxRise`, `boxDepth`: the driver's box from the boot to its seat and along
   *   the carriage. `footDrop`, `footboard`: the board for the feet below the seat
   *   and its thickness.
   * - `postDiameter`, `ironDiameter`: the post over a carriage's front axle and
   *   the irons over its hind one.
   * - `frontLock`, `doorSwing`: how far a carriage's front axle turns to either
   *   side and how far its doors open, degrees.
   * - `turnAcross`, `turnAlong`, `turnReach`: how far a carriage's front wheel
   *   reaches from the pivot, across, along and straight, which follow from its
   *   other sizes and cannot be fixed.
   * - `floorBoard` is also the thickness of the floor under a bench and of a chariot's.
   * - `seatWidth`: a rickshaw's seat, as wide as its floor. A cart's floor fills the way
   *   between the hubs but for `hubGap` beside each.
   * - `floorBehind`: that floor's rear end behind the axle. `seatAhead`: the seat's front
   *   edge ahead of the axle. `footRoom`: the floor ahead of that edge, which a cart's
   *   single tree ends instead.
   * - `benchDepth`, `backHeight` and `backDepth` are also a cart's or rickshaw's seat and
   *   the back of it; `cushion`: the cushion's thickness, and `cushionInset` how much
   *   narrower than the floor it is at each side.
   * - `dashHeight`, `dashDepth`: the board across the front of a cart's floor.
   * - `hoodRoom`: how much wider than the seat a hood is.
   * - `shaftDiameter`, `stayDiameter`: a shaft with its struts, and the iron between a
   *   cart's bar and its single tree.
   * - `siding`, `railDiameter`: the thickness of a chariot's siding and of the rim along it.
   * - `frameWidth`, `frameHeight`: also the section of a limber's frame.
   * - `pintleLength`, `pintleHook`, `pintleDiameter`: a limber's hook, from the frame to its
   *   end and to where a trail hangs, and its thickness.
   * - `mass`: the empty carrier, kilograms.
   */
  export type Dimension =
    | "length"
    | "width"
    | "handleHeight"
    | "handleSpacing"
    | "gripDiameter"
    | "wheelDiameter"
    | "track"
    | "shaftLength"
    | "clearance"
    | "seatHeight"
    | "gripHeight"
    | "floorWidth"
    | "floorDepth"
    | "railHeight"
    | "poleLength"
    | AnimalDimension
    | "lineGripHeight"
    | "lineGripAhead"
    | "lineGripSpacing"
    | "singleTreeAhead"
    | "gripLength"
    | "shaftSpacing"
    | "boxHeight"
    | "floorHeight"
    | "doorWidth"
    | "doorHeight"
    | "height"
    | "bedDepth"
    | "frontWheelDiameter"
    | "wheelbase"
    | "basketDepth"
    | "rimDrop"
    | "rearGap"
    | "wire"
    | "wirePitch"
    | "frameTube"
    | "frameWall"
    | "frameWidth"
    | "castorInset"
    | "castorSetback"
    | "castorWidth"
    | "castorTrail"
    | "castorRise"
    | "castorLeg"
    | "trayLength"
    | "trayDepth"
    | "trayHeight"
    | "trayFloorLength"
    | "trayFloorWidth"
    | "trayNose"
    | "trayBehind"
    | "sheet"
    | "wheelWidth"
    | "wheelRoom"
    | "tyreDepth"
    | "rimWidth"
    | "rimDepth"
    | "hubDiameter"
    | "hubLength"
    | "axleDiameter"
    | "spokeDiameter"
    | "board"
    | "chestLength"
    | "chestWidth"
    | "chestDepth"
    | "frameRear"
    | "pintleHeight"
    | "tongueHeight"
    | "bedRise"
    | "floorBoard"
    | "bolsterDepth"
    | "poleDiameter"
    | "poleHitch"
    | "houndDiameter"
    | "turnGap"
    | "noseAcross"
    | "noseAlong"
    | "noseRise"
    | "noseReach"
    | "wall"
    | "hubGap"
    | "axleGap"
    | "benchDepth"
    | "benchGap"
    | "backHeight"
    | "pillar"
    | "stile"
    | "sillHeight"
    | "pane"
    | "boxRise"
    | "boxDepth"
    | "footDrop"
    | "footboard"
    | "postDiameter"
    | "ironDiameter"
    | "frontLock"
    | "doorSwing"
    | "turnAcross"
    | "turnAlong"
    | "turnReach"
    | "seatWidth"
    | "floorBehind"
    | "seatAhead"
    | "footRoom"
    | "cushion"
    | "cushionInset"
    | "backDepth"
    | "dashHeight"
    | "dashDepth"
    | "hoodRoom"
    | "shaftDiameter"
    | "stayDiameter"
    | "siding"
    | "railDiameter"
    | "frameHeight"
    | "pintleLength"
    | "pintleHook"
    | "pintleDiameter"
    | "mass";

  /** The sizes that a carrier has from the `animal` before it, which no author states. */
  export type AnimalDimension =
    | "withersHeight"
    | "withersAhead"
    | "buttockAhead"
    | "tugAhead"
    | "tugX"
    | "tugHeight"
    | "terretX"
    | "terretHeight"
    | "draftHeight"
    | "yokeHeight"
    | "yokeGap";

  /**
   * What stands before a carrier and draws it: the compiled model of an animal in its
   * harness as it is, or the same points stated for a tractor or a man. It stands on the
   * ground and faces `+Z`.
   */
  export interface IAnimal {
    /**
     * Its named points, metres, of which a carrier reads its own and passes over the
     * others:
     *
     * - Shafts are made to `withers`, `buttock`, `leftTug`, `leftTerret` and
     *   `leftDraft`, as the tack of `AutoMovieArchetypeEquid` has them.
     * - A fixed pole ends at the height of `withers`, or of `hitch` where there is none,
     *   which is the hook of an ox's yoke.
     */
    readonly affordances: readonly {
      readonly id: string;
      readonly frame: { readonly translation: Readonly<IAutoMovieVector3> };
    }[];

    /** Its sizes, of which a cart that is made for a range of heights reads one. */
    readonly dimensions?: Readonly<Partial<Record<string, number>>>;
  }

  /** How the wheels and axles of every drawn kind are built. */
  export type WheelDimension =
    | "wheelWidth"
    | "tyreDepth"
    | "rimDepth"
    | "hubDiameter"
    | "hubLength"
    | "axleDiameter"
    | "spokeDiameter";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = CART_UNITS;

  /**
   * The parameters: the kind, its read model and options, and any free dimension
   * of the kind that the author states, inside its published range or not. A
   * read model keeps its own figures, so a value for one of them is reported.
   */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Exclude<Dimension, AnimalDimension>, number>> {
    readonly location?: IAutoMovieCompilerLocation;

    /**
     * The animal that a `cart`, a `chariot` or an own two-wheeler in `harness` or on a
     * `pole` is made to. Shafts need it, and a pole ends at `tongueHeight` without it. A
     * finding names each point that it lacks, and tells where read shafts or a stated pole
     * do not fit it. The poles of the other kinds hinge and reach any animal.
     */
    readonly animal?: IAnimal;

    /** Measurements supplied only if the named catalogue row is selected. */
    readonly measurements?: {
      readonly dennettGig?: { readonly track: number };
      readonly edo90360001?: { readonly wheelDiameter: number };
      readonly powerhouse245268?: { readonly wheelDiameter: number };
      readonly peters?: { readonly wheelbase: number };
    };

    /** Which carrier. */
    kind: Kind;

    /**
     * Which read model of the kind, or a `specimen`, another carrier of the kind
     * whose author states every size that a read model would give; a cart's
     * specimen takes its shafts by `shaftLength` or by `clearance`. Drawn from
     * the seed when absent, a cart's among those made for a fixed withers height
     * and, with a clearance fixed, those without read shafts. A kind without
     * read models takes its sizes with none named.
     */
    model?: Model | "specimen";

    /** Which castors, for a trolley; drawn from the seed when absent. */
    castor?: Castor;

    /**
     * Whether a trolley's rear castors swivel as its front ones do, or their
     * forks are fixed, so that it turns about them; they swivel when absent.
     */
    rearCastors?: "swivel" | "fixed";

    /**
     * Which read shafts, for a cart whose model offers more than one; drawn
     * from the seed when absent.
     */
    shaft?: Shaft;

    /**
     * How many spokes each of a drawn kind's wheels has. When absent it is 6 for
     * a chariot, 14 for a limber and a wagon's hind wheels and 12 for the others.
     *
     * @type uint32
     * @minimum 3
     */
    spokes?: number;

    /** A folding hood over a rickshaw's seat or an own bench; none when absent. */
    hood?: IHood;

    /** The model's id, unique in a scene; `cart` when absent. */
    id?: string;

    /** Colors in place of the authored ones. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * A drawn carrier of its author's own parts. The sizes that give its outline are
   * required, and a finding names each one left out; the others have estimated ones.
   */
  export interface IOwnParams
    extends Omit<
        IParams,
        "kind" | "measurements" | "model" | "castor" | "rearCastors" | "shaft"
      >,
      IRestsEntry {
    kind: "own";

    /** Its parts. */
    carrier: Traits;

    /** What it is called, such as `handcart`; `carrier` when absent. */
    name?: string;
  }

  /** What a drawn carrier has: its axles, what stands on them and what draws it. */
  export type Traits = ITwoWheeled | IFourWheeled;

  /** A body on one axle, held level by what draws it. */
  export interface ITwoWheeled extends IFittings {
    axles: 1;
    body: OpenBody;
    draught: Draught;
  }

  /** A body on two axles, the front one steered by the pole it carries. */
  export interface IFourWheeled extends IFittings {
    axles: 2;
    body: OpenBody | "cabin";
  }

  /**
   * What stands on the axles:
   *
   * - `bench`: a seat over the only or hind axle with a floor for the feet ahead of it.
   * - `inside`: an open body of boards to load.
   * - `chest`: a frame with a chest over the axle, whose lid is sat on.
   * - `platform`: a floor to stand on ahead of the axle, within a siding.
   *
   * A `cabin`, which needs two axles, is a carriage's closed body with its doors, its
   * bench and the driver's box.
   */
  export type OpenBody = "bench" | "bed" | "chest" | "platform";

  /**
   * What draws a two-wheeler:
   *
   * - `harness`: shafts made to one `animal`, with a single tree for the traces.
   * - `hands`: shafts that a person holds.
   * - `pole`: a pole that ends at the yoke of its `animal`, or `tongueHeight` above the
   *   ground.
   */
  export type Draught = "harness" | "hands" | "pole";

  /** What some bodies have besides. */
  export interface IFittings {
    /** A board across the front of a bench's floor. */
    dash?: boolean;

    /** A back to a bench's seat. */
    back?: boolean;

    /** A hook behind a chest's frame, from which another load trails. */
    hook?: boolean;
  }

  /** The figures of a folding hood over a bench. */
  export interface IHood {
    /**
     * The hood's reach from the line across the seat that it turns about, metres.
     *
     * @exclusiveMinimum 0
     */
    radius: number;

    /**
     * How far above the seat that line lies, metres.
     *
     * @exclusiveMinimum 0
     */
    height: number;

    /**
     * How far the open hood comes round from level behind the seat, up and over
     * the passenger, degrees.
     *
     * @exclusiveMinimum 0
     * @maximum 180
     */
    cover: number;

    /**
     * Thickness of its cloth, metres.
     *
     * @exclusiveMinimum 0
     * @default 0.004
     */
    cloth?: number;
  }

  /**
   * The source each band's note cites, by the kind it is read for: a shared
   * string, cited by the bands of several kinds.
   */
  export const SOURCES: Readonly<
    Record<
      | "trolley"
      | "barrow"
      | "intro"
      | "multi"
      | "rickshaw"
      | "chariot"
      | "limber"
      | "wagon"
      | "brougham",
      IAutoMovieModelSource
    >
  > = CART_SOURCES;

  /**
   * The band of each free dimension of a cart, by kind, with the source it was
   * read at, a read model's own figures being `MODELS`'s and not bands. The
   * `animal` gives its own sizes.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue | IAutoMovieModelFigures<Dimension>>>>>
  > = CART_BANDS;

  /** What one kind's tyres are and what ground they rest on, a `RESTS` entry. */
  export interface IRestsEntry {
    /** The tyre material the kind rests on; its friction is unknown when absent. */
    rests?: AutoMovieModelMaterial;

    /** The ground it rests on; absent, the scene's support decides it. */
    ground?: AutoMovieModelMaterial;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Any size of a carrier that its author states, as a number or by the sizes around the part. */
  export type PartSizes = Readonly<
    Partial<
      Record<Exclude<Dimension, AnimalDimension>, IAutoMovieModelDeclaration.IBind<number, string>>
    >
  >;

  /** What the solids of a drawn carrier's part are besides their sizes. */
  export interface IPartFittings {
    /**
     * How many spokes each wheel has. Absent, 6 for a chariot, 14 for a limber and a wagon's hind
     * wheels, and 12 for the others.
     *
     * @type uint32
     * @minimum 3
     */
    readonly spokes?: number;

    /** Colors in place of the authored ones, `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * What the tyres and the axles are made of. Absent, wrought iron, a wagon's tyres steel, and a
     * chariot's tyres leather on an axle of ash.
     */
    readonly materials?: Readonly<
      Partial<Record<"tyre" | "axle", keyof typeof MATERIAL_DENSITIES>>
    >;

    /** Other surfaces of its solids, by `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** A drawn carrier of a kind that has a name. */
  export type INamedPartParams =
    | IHorseCartPartParams
    | IRickshawPartParams
    | IChariotPartParams
    | ICarriagePartParams
    | IUnlistedPartParams;

  /** A horse's two-wheeled cart as a part. */
  export interface IHorseCartPartParams extends PartSizes, IPartFittings {
    readonly kind: "cart";

    /**
     * Which read cart, or a `specimen`, whose sizes the author states. Absent, the middle one of
     * the list.
     */
    readonly model?: keyof typeof CART_MODELS.figures.cart | "specimen";

    /** Which read shafts, for a model that offers more than one. Absent, the shorter. */
    readonly shaft?: Shaft;

    /** The animal that it is made to. Absent, that of the reference. */
    readonly animal?: IAnimal;
  }

  /** A rickshaw as a part. */
  export interface IRickshawPartParams extends PartSizes, IPartFittings {
    readonly kind: "rickshaw";

    /**
     * Which read rickshaw, or a `specimen`, whose sizes the author states. Absent, the middle one
     * of the list.
     */
    readonly model?: keyof typeof CART_MODELS.figures.rickshaw | "specimen";

    /** A folding hood over its seat. */
    readonly hood?: IHood;
  }

  /** A pair's chariot as a part. */
  export interface IChariotPartParams extends PartSizes, IPartFittings {
    readonly kind: "chariot";

    /**
     * Which read chariot, or a `specimen`, whose sizes the author states. Absent, the middle one
     * of the list.
     */
    readonly model?: keyof typeof CART_MODELS.figures.chariot | "specimen";

    /**
     * The animal that it is made to. Absent, that of the reference. A chariot whose
     * `tongueHeight` is stated needs none.
     */
    readonly animal?: IAnimal;
  }

  /** A closed carriage as a part. */
  export interface ICarriagePartParams extends PartSizes, IPartFittings {
    readonly kind: "carriage";

    /**
     * Which read carriage, or a `specimen`, whose sizes the author states. Absent, the middle one
     * of the list.
     */
    readonly model?: keyof typeof CART_MODELS.figures.carriage | "specimen";
  }

  /** A limber or a wagon as a part. No model of either is read. */
  export interface IUnlistedPartParams extends PartSizes, IPartFittings {
    readonly kind: "limber" | "wagon";
  }

  /**
   * A drawn carrier of its author's own parts. The sizes that give its outline are required, and
   * the others have estimated ones.
   */
  export interface IOwnPartParams extends PartSizes, IPartFittings {
    readonly kind: "own";

    readonly carrier: Traits;

    /** The animal that shafts are made to, and to whose yoke a fixed pole rises. */
    readonly animal?: IAnimal;

    /** A folding hood over a bench. */
    readonly hood?: IHood;
  }

  /** The parameters of a carrier's part by its kind. */
  export type IPartParams =
    | INamedPartParams
    | IOwnPartParams
    | ({ readonly kind: "trolley" } & AutoMovieArchetypeShoppingTrolley.IPartParams)
    | ({ readonly kind: "wheelbarrow" } & AutoMovieArchetypeWheelbarrow.IPartParams);

  /**
   * Declare a carrier as a part.
   *
   * Its wheels, castors, steered axle, pole, doors, lid and hood move by the controls that `create`
   * names, and each contact is a site of the same name. A drawn kind's port `base` lies on the
   * ground under its only or hind axle, and that of the others under their middle.
   */
  export function part(params: IPartParams = { kind: "cart" }): IAutoMoviePartAssembly {
    switch (params.kind) {
      case "trolley":
        return declareShoppingTrolleyPart(params);
      case "wheelbarrow":
        return declareWheelbarrowPart(params);
      case "cart":
      case "rickshaw":
      case "chariot":
      case "limber":
      case "wagon":
      case "carriage":
      case "own":
        return declareCartPart(params);
    }
  }
}
