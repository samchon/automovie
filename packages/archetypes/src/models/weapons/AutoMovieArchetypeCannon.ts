import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { scaled } from "../../internal/authored-measures/scaled";
import { PART_FRAMES } from "../../internal/part-templates/PART_FRAMES";
import { declareArticulatedPart } from "../../internal/part-templates/declareArticulatedPart";
import { declareCarriageWheelPart } from "../../internal/part-templates/declareCarriageWheelPart";
import { declareSolidPart } from "../../internal/part-templates/declareSolidPart";
import { declareStageCarriagePart } from "../../internal/part-templates/declareStageCarriagePart";
import { partFrame } from "../../internal/part-templates/partFrame";
import { partPort } from "../../internal/part-templates/partPort";
import { AutoMovieArchetypePart as Part } from "../core/AutoMovieArchetypePart";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { FIELD_GUN_SHARES } from "../../internal/firearm-geometry/FIELD_GUN_SHARES";
import { CANNON_BANDS } from "../../internal/stage-mechanisms/CANNON_BANDS";
import { CANNON_COLORS } from "../../internal/stage-mechanisms/CANNON_COLORS";
import { CANNON_MODELS } from "../../internal/stage-mechanisms/CANNON_MODELS";
import { CANNON_PIECES_SIZES } from "../../internal/stage-mechanisms/CANNON_PIECES_SIZES";
import { CANNON_UNITS } from "../../internal/stage-mechanisms/CANNON_UNITS";
import { createCannonArchetype } from "../../internal/stage-mechanisms/createCannonArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Declares a field gun on its carriage. */
export namespace AutoMovieArchetypeCannon {
  /**
   * A cannon on its carriage: where the author states nothing else, the 6-pdr
   * bronze field gun, Model 1839-1844, on its M1841 carriage, as the 1862
   * Ordnance Manual gives them.
   *
   * The gun stands on level ground, its axle across `X` at the origin's `Z`,
   * its muzzle toward `+Z`. `mouth` is the muzzle's face, `+Y` along the bore;
   * `vent` is the vent's outer orifice on the breech, `+Y` out along the vent,
   * which leans to the rear; both ride `elevation`, a hinge on the trunnions'
   * axis whose positive travel raises the muzzle up to the manual's 12 degrees
   * and whose reverse lowers it its 8 degrees below level.
   *
   * The elevating `screw` is the driver. Turning its handle sinks its head by
   * the pitch times its turns; `screwRise` translates it in its brass box, and
   * `elevation` keeps the base ring level with the head. The pitch is
   * the mountain howitzer's screw's. An
   * author may name either the screw or the desired elevation in a state, but
   * never both. The handle rides the translated head.
   *
   * `trail` is the top of the trail's end, where the trail handspike bears to
   * traverse the piece. The
   * friction `primer` stands in the vent and the `lanyard`'s toggle 12 ft
   * behind it fires it when drawn by the wire's length; the `handspike`, the
   * `limber`'s pintle seat, the `axle` and each wheel's top (`leftWheel`,
   * `rightWheel`) are the crew's other contacts. `recoil` and
   * `ball` are the manual's and Gibbon's. `leftSpin` and `rightSpin` turn the
   * wheels on the axle, a positive turn rolling them forward. The gun rests on
   * its iron tires and its wooden trail, two materials, so its body carries no
   * friction.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed Draws each dimension left free inside its band. Without a seed
   *   a free dimension is reported.
   * @returns The admitted model or independent authored input findings.

   */
  export function create(
    params: AutoMovieArchetypeCannon.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCannon.Affordance,
    AutoMovieArchetypeCannon.Dimension
  > {
    return createCannonArchetype(params, seed);
  }

  /**
   * The kinds of cannon:
   *
   * - `fieldGun`: a field gun, the 6-pdr or one of the author's own sizes.
   * - `navalGun`: a 32-pounder naval gun on its truck carriage.
   * - `mortar`: a mortar on its bed.
   * - `swivelGun`: a swivel gun on its yoke.
   */
  export type Kind = "fieldGun" | "navalGun" | "mortar" | "swivelGun";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    fieldGun: true,
    navalGun: true,
    mortar: true,
    swivelGun: true,
  });

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** None: a field gun has no read models. */
    fieldGun: never;

    /** None: a naval gun has no read models. */
    navalGun: never;

    /** The US 10-inch siege mortar and the 24-pounder Coehorn, model 1841. */
    mortar: keyof typeof CANNON_MODELS.mortar;

    /** None: a swivel gun has no read models. */
    swivelGun: never;
  }

  /**
   * The read mortars: the US 10-inch siege mortar and the 24-pounder Coehorn,
   * model 1841.
   */
  export type Model = IKindModels[Kind];

  /**
   * Each kind's models whole: the 10-inch siege mortar's 10 in bore, 28 in
   * length and 1,852 lb, on its cast-iron bed 51.8 by 40 in of 1,830 lb, and
   * the Coehorn's 5.82 in bore, 16.32 in length and 164 lb, on its oak bed 31
   * by 15 in of 132 lb (the 1861 Ordnance Manual, p. 21 for the mortars' bores,
   * lengths and weights and p. 77 for their beds,
   * https://archive.org/details/cu31924031187887; each mass the mortar's with
   * its bed's). The guns have none.
   */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<
      Record<IKindModels[K], Readonly<Partial<Record<Dimension, number>>>>
    >;
  }> = CANNON_MODELS;

  /**
   * The affordance ids:
   *
   * - `mouth`: the muzzle's face, a socket the sponge, the cartridge, the ball
   *   and the rammer enter, `+Y` out along the bore, its `depth` the bore's
   *   length; it rides `elevation`.
   * - `vent`: the vent's outer orifice, a socket the priming wire and the primer
   *   enter, `+Y` out along the vent; it rides `elevation`.
   * - `primer`: the friction primer's wire eye at its long tube's top, standing
   *   in the vent, where the lanyard's hook takes it; it rides `elevation`.
   * - `lanyard`: the lanyard's toggle at its read 12 ft straight back from the
   *   primer, a slider the firing hand draws back by the friction wire's read
   *   length.
   * - `handspike`: the trail handspike where the hands take it behind the trail's
   *   end, to traverse the piece.
   * - `limber`: the trail's end from below, where a limber's pintle takes it.
   * - `axle`: the axle's middle, from which the carriage is drawn.
   * - `leftWheel`, `rightWheel`: each wheel's top, where a cannoneer takes the
   *   spokes to run the gun up; each rides its wheel's spin.
   * - `traverse`: a swivel gun's pin turning about the vertical in its socket
   *   without a stop; its `elevation` rides it.
   * - `tiller`: a swivel gun's tiller behind the breech, where the hand pans and
   *   tilts it; it rides `elevation`.
   * - `recoil`: a field or naval gun's whole carriage running back by its
   *   `recoil`, a slider every other part rides and every contact but the
   *   field gun's lanyard.
   * - `elevation`: the tube's hinge on the trunnions' axis, raising the muzzle
   *   and, in reverse, lowering it.
   * - `screwRise`: the elevating screw rising and sinking in its box with the
   *   elevation.
   * - `screw`: the independent elevating screw's handle; its turns drive the
   *   elevation and its head's rise by the screw's pitch.
   * - `trail`: the top of the trail's end, where the handspike bears.
   * - `leftSpin`, `rightSpin`: the wheels' turns on the axle.
   * - `foreLeftSpin`, `foreRightSpin`, `hindLeftSpin`, `hindRightSpin`: a naval
   *   gun's trucks turning on their axles, a positive turn rolling them
   *   back; they follow the `recoil`.
   */
  export type Affordance =
    | "mouth"
    | "vent"
    | "elevation"
    | "screwRise"
    | "screw"
    | "trail"
    | "leftSpin"
    | "rightSpin"
    | "foreLeftSpin"
    | "foreRightSpin"
    | "hindLeftSpin"
    | "hindRightSpin"
    | "primer"
    | "lanyard"
    | "handspike"
    | "limber"
    | "axle"
    | "leftWheel"
    | "rightWheel"
    | "traverse"
    | "tiller"
    | "recoil";

  /**
   * The dimensions, metres unless stated:
   *
   * - `length`: the tube's whole length.
   * - `trunnionHeight`: the trunnions' axis above the ground.
   * - `wheelDiameter`: the wheels' height.
   * - `track`: between the wheels.
   * - `recoil`: how far the carriage runs back on firing.
   * - `ball`: the shot's diameter, the calibre of the round shot it fires. A
   *   record that shapes no part.
   * - `bore`: the bore's diameter.
   * - `frontWheelDiameter`: a naval carriage's fore trucks; `wheelDiameter` is
   *   then its hind trucks'.
   * - `bedLength`, `bedWidth`: a mortar bed's length and width over its
   *   manoeuvring bolts.
   * - `mass`: the gun and its carriage without implements, kilograms.
   */
  export type Dimension =
    | "length"
    | "trunnionHeight"
    | "wheelDiameter"
    | "track"
    | "recoil"
    | "ball"
    | "bore"
    | "frontWheelDiameter"
    | "bedLength"
    | "bedWidth"
    | "mass";

  /**
   * The parts that have a color of their own:
   *
   * - `tube`: the tube and its trunnions.
   * - `wood`: a carriage, its wheels, a bed or a tiller.
   * - `iron`: a field gun's axle and elevating screw, and a swivel gun's pin and yoke.
   */
  export type Colored =
    | "tube"
    | "wood"
    | "iron";

  /** The authored colors of each kind whose author states none. */
  export const COLORS: Readonly<
    Record<Kind, Readonly<Record<Colored, string>>>
  > = CANNON_COLORS;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = CANNON_UNITS;

  /** The parameters: the kind, and any dimension fixed to its value. */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind>
    extends Partial<Record<Dimension, number>>, AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which cannon. */
    kind: K;

    /** Which read mortar; drawn from the seed when absent. The guns have none. */
    model?: IKindModels[K];

    /**
     * `published`, the read piece, when absent; a `specimen` is another gun of its
     * kind, whose sizes the author states.
     */
    sizes?: "published" | "specimen";

    /** Sizes in place of the kind's in `BUILDS`. */
    build?: IOwnBuild<K>;

    /** What differs from the kind's in {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The model's id, unique in a scene; the kind when absent. */
    id?: string;
  }

  /**
   * What an author states of a kind's build. A row of it, such as a carriage,
   * takes the kind's own value where the author states none.
   */
  export type IOwnBuild<K extends Kind> = {
    readonly [P in keyof IKindBuilds[K]]?: IKindBuilds[K][P] extends number
      ? number
      : Readonly<Partial<IKindBuilds[K][P]>>;
  };

  /** What each kind is made of beside its dimensions. */
  export interface IKindBuilds {
    /** A field gun's tube, carriage, screw and service. */
    fieldGun: IFieldGunBuild;

    /** A naval gun's tube and carriage. */
    navalGun: INavalGunBuild;

    /** A mortar's tube and bed. */
    mortar: IMortarBuild;

    /** A swivel gun's tube, yoke and tiller. */
    swivelGun: ISwivelGunBuild;
  }

  /**
   * A field gun's build: its measures, and the shares of the parts for which the
   * 6-pdr has no published figure.
   */
  export interface IFieldGunBuild {
    /** The cascabel's knob radius over the base-ring's. */
    cascabel: number;

    /** The stock's depth over its width. */
    stockDepth: number;

    /** A spoke's radius over the tire's width. */
    spoke: number;

    /** The nave's radius over the axle arm's, and its length over the tire's width. */
    nave: number;
    naveLength: number;

    /** The share of the trail handspike that stands behind the trail's end. */
    handspike: number;

    /** The tube beside its `length` and `bore`. */
    tube: Readonly<IFieldGunTube>;

    /** The carriage beside its `trunnionHeight`, `wheelDiameter` and `track`. */
    carriage: Readonly<IFieldGunCarriage>;

    /** The elevating screw. */
    screw: Readonly<IFieldGunScrew>;

    /** What the crew serves the gun with. */
    service: Readonly<IFieldGunService>;
  }

  /** A field gun's tube, metres unless stated. */
  export interface IFieldGunTube {
    /** The bore's length. */
    boreLength: number;

    /** From the rear of the base-ring to the face of the muzzle. */
    baseRing: number;

    /** The diameters of the base-ring and of the swell of the muzzle. */
    breech: number;
    swell: number;

    /** The trunnions' diameter and the length of each. */
    trunnion: number;
    trunnionLength: number;

    /** Between the rimbases. */
    rimbases: number;

    /** From the trunnions' axis to the face of the muzzle. */
    trunnionToFace: number;

    /** The tube's mass, kilograms. */
    mass: number;

    /**
     * What the breech bears on a support at the rear of the base-ring, the tube
     * hung on its trunnions, kilograms.
     */
    preponderance: number;

    /**
     * The vent's angle to the bore's axis, degrees; below 90 its outer end leans
     * to the rear.
     */
    vent: number;
  }

  /** A field gun's carriage, metres unless stated. */
  export interface IFieldGunCarriage {
    /** The trunnions' axis behind the axle. */
    trunnionBehind: number;

    /** Between the points where the trail and the wheels touch the ground. */
    trailContact: number;

    /** From the front of the wheels to the end of the trail. */
    trailEnd: number;

    /** Between the insides of the trunnion-plates. */
    plates: number;

    /** How far the muzzle rises and sinks, degrees. */
    elevation: number;
    depression: number;

    /** The axle's whole length and its arm's diameter. */
    axle: number;
    arm: number;

    /** The tire's width. */
    tyre: number;

    /** How many spokes each wheel has. */
    spokes: number;

    /** The masses of one wheel and of the axle, kilograms. */
    wheelMass: number;
    axleMass: number;
  }

  /** A field gun's elevating screw, metres. */
  export interface IFieldGunScrew {
    /** Its diameter. */
    bar: number;

    /** How far one turn moves it. */
    pitch: number;
  }

  /** What a field gun is served with, metres. */
  export interface IFieldGunService {
    /** The lanyard from the primer to its toggle, and the toggle. */
    lanyard: number;
    toggle: Readonly<{ diameter: number; length: number }>;

    /** The primer's long tube, and its wire's length, which fires it. */
    tube: number;
    wire: number;

    /** The trail handspike's length. */
    handspike: number;
  }

  /** A cast tube round its bore. */
  export interface ITubeBuild {
    /** The tube's outside radius at the breech over the bore's. */
    tube: number;

    /** The outside radius at the muzzle, a share of the breech's. The tube tapers between. */
    muzzle: number;

    /** The solid breech behind the bore, in bore diameters. */
    bottom: number;

    /** The vent ahead of the breech's end, a share of the tube's length. */
    vent: number;
  }

  /** A naval gun's tube and carriage. */
  export interface INavalGunBuild extends ITubeBuild {
    /** The trunnions behind the tube's middle, a share of its length. */
    trunnion: number;

    /** The trunnions' diameter, in bore diameters. */
    trunnionWidth: number;

    /** A truck's width over the tube's outside radius. */
    truckWidth: number;

    /**
     * The carriage's length, width over its cheeks and height, the thickness of
     * each cheek and of the floor between them, metres, and its trucks' spacing
     * along it as a share of its length. The tube lies between the cheeks on its
     * trunnions.
     */
    carriage: {
      length: number;
      width: number;
      height: number;
      cheek: number;
      floor: number;
      trucks: number;
    };

    /** How far the quoin lets the muzzle rise and sink, degrees. */
    elevation: number;
    depression: number;
  }

  /** A mortar's tube and bed. */
  export interface IMortarBuild extends ITubeBuild {
    /** The trunnions above the bed's top, a share of the bed's width. */
    mortar: number;

    /** The bed's height, a share of its width. */
    bed: number;

    /** The angle above level at which the tube is fixed on its bed, degrees. */
    laid: number;
  }

  /** A swivel gun's tube, yoke and tiller. */
  export interface ISwivelGunBuild extends ITubeBuild {
    /**
     * The pin above its socket, the height and the spread of the yoke's arms, which
     * carry the tube by its trunnions, metres, the
     * tilt either way, degrees, and the tiller's length, metres.
     */
    swivel: { pin: number; arm: number; spread: number; tilt: number; tiller: number };

    /** The radii of the pin, of an arm with its trunnion and of the tiller over the breech's. */
    radii: { pin: number; arm: number; tiller: number };
  }

  /** The stock builds: all of them are estimates but the 6-pdr's measures. */
  export const BUILDS: Readonly<{ [K in Kind]: Readonly<IKindBuilds[K]> }> = {
    fieldGun: FIELD_GUN_SHARES,
    navalGun: CANNON_PIECES_SIZES,
    mortar: CANNON_PIECES_SIZES,
    swivelGun: CANNON_PIECES_SIZES,
  };

  /** The range of each dimension a model leaves open, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = CANNON_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = {
    fieldGun: { recoil: 1.6 },
    navalGun: {
      frontWheelDiameter: 0.4826,
      wheelDiameter: 0.4064,
      recoil: 2.7432,
    },
    mortar: {},
    swivelGun: { length: 1, mass: 45 },
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Pure declarative part parameters for a cannon assembly reusing `AutoMovieArchetypeStageCarriage`. */
  export interface IPartParams {
    /** Cannon kind; defaults to `"fieldGun"`. */
    readonly kind?: Kind;

    /** Published or specimen sizing tag. */
    readonly sizes?: "published" | "specimen";

    /** Tube length in metres; defaults to `1.66`. */
    readonly tubeLength?: PartMeasure;

    /** Bore diameter in metres; defaults to `0.093`. */
    readonly bore?: PartMeasure;

    /** Tube measured mass in kilograms; defaults to `400`. */
    readonly tubeKg?: PartMeasure;

    /** Recoil slider travel in metres for field or naval guns; defaults to `1.6`. */
    readonly recoil?: PartMeasure;

    /** Closed `[depression, elevation]` range in degrees; defaults to `[-8, 12]`. */
    readonly elevationRange?: readonly [PartMeasure, PartMeasure];

    /** Replaceable left wheel occurrence for a field gun carriage. */
    readonly leftWheel?: IAutoMoviePart | IAutoMoviePartUse;

    /** Replaceable right wheel occurrence for a field gun carriage. */
    readonly rightWheel?: IAutoMoviePart | IAutoMoviePartUse;

    /** Optional assembly total mass budget in kilograms allocated after actual child weights. */
    readonly totalKg?: number;
  }

  /** Declare a pure reusable cannon assembly composing `StageCarriage` with tube, recoil and service controls. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    const kind: Kind = params.kind ?? "fieldGun";
    const tubeLength: PartMeasure = params.tubeLength ?? 1.66;
    const bore: PartMeasure = params.bore ?? 0.093;
    const outerRadius: PartMeasure = scaled(1.2, bore);
    const innerRadius: PartMeasure = scaled(0.5, bore);
    const tubeKg: PartMeasure = params.tubeKg ?? 400;
    const elevationRange = params.elevationRange ?? ([-8, 12] as const);

    const tube: IAutoMoviePartLeaf = declareSolidPart({
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: outerRadius, inner: innerRadius },
          { y: tubeLength, outer: outerRadius, inner: innerRadius },
        ],
      },
      material: "bronze",
      weight: { type: "measured", kg: tubeKg },
      ports: {
        base: partPort([0, scaled(0.45, tubeLength), 0], "base", PART_FRAMES.Y_TO_POS_Z),
      },
      sites: {
        mouth: {
          frame: partFrame([0, tubeLength, 0]),
          surface: { type: "round", radius: innerRadius },
          material: "bronze",
        },
        vent: {
          frame: partFrame([0, scaled(0.08, tubeLength), scaled(-1, outerRadius)], PART_FRAMES.Y_TO_NEG_Z),
          surface: { type: "point" },
        },
        primer: {
          frame: partFrame([0, scaled(0.08, tubeLength), scaled(-1, outerRadius)], PART_FRAMES.Y_TO_NEG_Z),
          surface: { type: "point" },
        },
        ...(kind === "swivelGun"
          ? {
              tiller: {
                frame: partFrame([0, -0.35, 0], PART_FRAMES.Y_TO_NEG_Y),
                surface: { type: "round", radius: 0.02 },
                material: "wood",
              },
            }
          : {}),
      },
    });

    if (kind === "fieldGun") {
      const wheel = (): IAutoMoviePartLeaf =>
        declareCarriageWheelPart({ radius: 0.72, boreRadius: 0.04, width: 0.08, kg: 80 });
      const carriage = declareStageCarriagePart({
        track: 1.52,
        chassisWidth: 0.32,
        chassisHeight: 0.24,
        chassisLength: 2.1,
        cradleHeight: 0.16,
        cradleLength: 0.6,
        cradleKg: 40,
        elevationRange,
        wheelRadius: 0.72,
        wheelWidth: 0.08,
        leftWheel: params.leftWheel ?? wheel(),
        rightWheel: params.rightWheel ?? wheel(),
        ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
      });
      const groundTrack = Part.frame({
        base: partPort([0, 0, 0], "base"),
        recoilSlide: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_NEG_Z),
        lanyardAnchor: partPort([0, 0.9, -2.0], "support", PART_FRAMES.Y_TO_NEG_Z),
      });
      const lanyardToggle = declareSolidPart({
        shape: { type: "box", width: 0.02, height: 0.08, depth: 0.02 },
        material: "wood",
        weight: { type: "drawing" },
        ports: { slide: partPort([0, 0, 0], "base", PART_FRAMES.Y_TO_NEG_Z) },
        sites: {
          lanyard: {
            frame: partFrame([0, 0, 0]),
            surface: { type: "rectangle", width: 0.02, depth: 0.08 },
          },
        },
      });
      return declareArticulatedPart({
        base: "ground",
        parts: { ground: groundTrack, carriage, tube, lanyard: lanyardToggle },
        joins: {
          recoil: Part.slide(Part.ref("ground", "recoilSlide"), Part.ref("carriage", "base"), [0, params.recoil ?? 1.6]),
          mountTube: Part.fixed(Part.ref("carriage", "propMount"), Part.ref("tube", "base")),
          lanyard: Part.slide(Part.ref("ground", "lanyardAnchor"), Part.ref("lanyard", "slide"), [0, 0.2]),
        },
        ports: { base: Part.ref("ground", "base") },
        controls: {
          recoil: { joint: "recoil" },
          lanyard: { joint: "lanyard" },
          elevation: Part.ref("carriage", "elevation"),
          leftSpin: Part.ref("carriage", "leftSpin"),
          rightSpin: Part.ref("carriage", "rightSpin"),
        },
        sites: {
          mouth: Part.ref("tube", "mouth"),
          vent: Part.ref("tube", "vent"),
          primer: Part.ref("tube", "primer"),
          lanyard: Part.ref("lanyard", "lanyard"),
          trail: Part.ref("carriage", "trailGrip"),
          handspike: Part.ref("carriage", "elevatingGrip"),
          leftWheel: Part.ref("carriage", "leftRim"),
          rightWheel: Part.ref("carriage", "rightRim"),
        },
        bands: {
          leftRoad: Part.ref("carriage", "leftRoad"),
          rightRoad: Part.ref("carriage", "rightRoad"),
        },
      });
    }

    const baseBlock: IAutoMoviePartLeaf = declareSolidPart({
      shape: { type: "box", width: 0.8, height: 0.4, depth: 1.2 },
      material: kind === "mortar" ? "iron" : "wood",
      weight: { type: "allocated", share: 1 },
      ports: {
        base: partPort([0, -0.2, 0], "base"),
        mount: partPort([0, 0.2, 0], "support", kind === "swivelGun" ? PART_FRAMES.IDENTITY : PART_FRAMES.Y_TO_NEG_X),
      },
      sites: {
        axle: { frame: partFrame([0, 0, 0]), surface: { type: "rectangle", width: 0.8, depth: 0.2 } },
      },
    });
    const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
    const controls: Record<string, { readonly joint: string }> = {};
    const parts: Record<string, IAutoMoviePartLeaf | IAutoMoviePartUse> = { baseBlock, tube };
    const sites: Record<string, IAutoMoviePartRef> = {
      mouth: Part.ref("tube", "mouth"),
      vent: Part.ref("tube", "vent"),
      axle: Part.ref("baseBlock", "axle"),
    };

    if (kind === "mortar") {
      joins["mountTube"] = Part.fixed(Part.ref("baseBlock", "mount"), Part.ref("tube", "base"));
    } else if (kind === "swivelGun") {
      const yoke = Part.frame({
        pin: partPort([0, 0, 0], "base"),
        trunnion: partPort([0, 0.25, 0], "support", PART_FRAMES.Y_TO_NEG_X),
      });
      parts["yoke"] = Part.use(yoke);
      joins["traverse"] = Part.hinge(Part.ref("baseBlock", "mount"), Part.ref("yoke", "pin"), "endless");
      joins["elevation"] = Part.hinge(Part.ref("yoke", "trunnion"), Part.ref("tube", "base"), elevationRange);
      controls["traverse"] = { joint: "traverse" };
      controls["elevation"] = { joint: "elevation" };
      sites["tiller"] = Part.ref("tube", "tiller");
    } else {
      joins["elevation"] = Part.hinge(Part.ref("baseBlock", "mount"), Part.ref("tube", "base"), elevationRange);
      controls["elevation"] = { joint: "elevation" };
    }

    return declareArticulatedPart({
      base: "baseBlock",
      parts,
      joins,
      ports: { base: Part.ref("baseBlock", "base") },
      ...(Object.keys(controls).length > 0 ? { controls } : {}),
      sites,
      ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
    });
  }
}
