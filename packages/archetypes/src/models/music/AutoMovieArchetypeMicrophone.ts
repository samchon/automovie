import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { MICROPHONE_BANDS } from "../../internal/instrument-construction/MICROPHONE_BANDS";
import { MICROPHONE_UNITS } from "../../internal/instrument-construction/MICROPHONE_UNITS";
import { createMicrophoneArchetype } from "../../internal/instrument-construction/createMicrophoneArchetype";
import { MICROPHONE_REFERENCE } from "../../internal/microphone/MICROPHONE_REFERENCE";

/** Constructs the microphone archetype from its recipe. */
export namespace AutoMovieArchetypeMicrophone {
  /**
   * A microphone: a handheld vocal microphone, or a tripod boom stand that
   * holds one.
   *
   * A handheld microphone lies along `+X`, its tail at the origin and its
   * grille's tip toward `+X`: `grip` is its handle, held round, and `head` the
   * grille's tip, the working point whose `+Y` runs along the microphone toward
   * the mouth it is sung into.
   *
   * A boom stand stands on its tripod at the origin, its boom reaching out
   * along `+Z` toward whoever sings at it: `height` is the upright's top, a
   * slider whose travel raises the upper tube, the boom and the clip from the
   * stand's lowest height to its highest; no source read says where the stand
   * is gripped, so it declares no grip; `clip` the socket at the boom's tip
   * where a microphone's adapter seats, riding `height`.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed The compiler seed for unresolved measured dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeMicrophone.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMicrophone.Affordance,
    AutoMovieArchetypeMicrophone.Dimension
  > {
    return createMicrophoneArchetype(params, seed);
  }

  /**
   * The kinds:
   *
   * - `handheld`: a handheld microphone.
   * - `boomStand`: a tripod boom stand whose boom clip a microphone seats in.
   * - `lavalier`: a clip-on miniature microphone with a foam windscreen.
   * - `deskStand`: a weighted tabletop pedestal with a gooseneck and mute
   *   button.
   */
  export type Kind = "handheld" | "boomStand" | "lavalier" | "deskStand";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = [
    "handheld",
    "boomStand",
    "lavalier",
    "deskStand",
  ];

  /**
   * The affordance ids:
   *
   * - Handheld: `grip` (handle), `head` (socket, the working point along the
   *   microphone);
   * - BoomStand: `height` (slider), `clip` (socket riding `height`),
   *   `shaftGrip` (round power grip on the fixed lower tube);
   * - Lavalier: `clip` (precision pinch on the clip's back), `wear` (socket
   *   between the jaws toward the lapel);
   * - DeskStand: `base` (downward surface under the rubber), `head` (socket
   *   along the grille), `muteButton` (button on the base's top).
   */
  export type Affordance =
    | "grip"
    | "head"
    | "height"
    | "clip"
    | "shaftGrip"
    | "wear"
    | "base"
    | "muteButton";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`, `head`, `tail`: a handheld microphone's length, grille diameter
   *   and handle diameter.
   * - `minHeight`, `maxHeight`: a stand's upright at its lowest and highest;
   *   `boom`: its boom; `spread`: its legs' spread.
   * - `mass`: kilograms.
   * - `capsuleLength`, `capsuleDiameter`, `windscreenDiameter`, `clipWidth`,
   *   `clipHeight`, `clipThickness`, `jawGap`, `cableLength`, `cableDiameter`:
   *   `mountLength`: a lavalier's capsule, windscreen, mount, clip and cable;
   *   the mount length runs from the clip's front jaw to the capsule's axis.
   * - `baseDiameter`, `baseHeight`, `rubberThickness`, `neckReach`, `neckRise`,
   *   `neckDiameter`, `grilleDiameter`, `grilleLength`, `muteDiameter`,
   *   `muteTravel`: a desk stand's base, gooseneck, grille and mute button.
   */
  export type Dimension =
    | "length"
    | "head"
    | "tail"
    | "minHeight"
    | "maxHeight"
    | "boom"
    | "spread"
    | "mass"
    | "capsuleLength"
    | "capsuleDiameter"
    | "windscreenDiameter"
    | "mountLength"
    | "clipWidth"
    | "clipHeight"
    | "clipThickness"
    | "jawGap"
    | "cableLength"
    | "cableDiameter"
    | "baseDiameter"
    | "baseHeight"
    | "rubberThickness"
    | "neckReach"
    | "neckRise"
    | "neckDiameter"
    | "grilleDiameter"
    | "grilleLength"
    | "muteDiameter"
    | "muteTravel";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    MICROPHONE_UNITS;

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export type IParams = Partial<Record<Dimension, number>> & {
    location: IAutoMovieCompilerLocation;
    id?: string;
  } & (
      | { kind: "handheld" }
      | { kind: "lavalier" }
      | { kind: "deskStand" }
      | IStand
    );

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = MICROPHONE_BANDS;

  /** One authored layout of each kind, by kind; none was measured. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = MICROPHONE_REFERENCE;

  /** Authored tripod, telescoping tube and clip sizes in metres. */
  export interface IStand {
    kind: "boomStand";
    lower: number;
    upper: number;
    leg: number;
    hub: number;
    /** Tube engagement at maximum height and exposed length at minimum height. */
    overlap: number;
    clip: number;
    clipWidth: number;
  }
}
