import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { DOOR_BANDS } from "./constants/DOOR_BANDS";
import { DOOR_SIZES } from "./constants/DOOR_SIZES";
import { createDoorMeasures } from "./internal/createDoorMeasures";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";

/** Creates framed doors with articulated leaves and named hand contacts. */
export namespace AutoMovieArchetypeDoor {
  /**
   * Creates a framed door with a moving leaf and matching hand contacts.
   *
   * The default is a right-hinged leaf with a lever. Select `sliding` to
   * produce a translating leaf with a pull bar on each face.
   *
   * The door stands in the `XY` plane with its threshold's middle at the
   * origin. A hinged leaf opens toward `+Z`, the side it is pulled from, about
   * the `hinge` on the side `hinge` names as seen from there; a sliding leaf
   * runs toward that side. The leaf, its hardware and the hardware's
   * affordances all move with the articulation, so a hand on the handle follows
   * the leaf's arc. The two levers or knobs share one spindle, the `latch`, a
   * `knob` articulation on the leaf: its travel presses both levers down or
   * turns both knobs to draw the latch.
   *
   * `pull` and `push` are where a hand takes the door from the `+Z` and the
   * `-Z` side. The fixed `aperture` describes the clear opening, while the
   * `push` and `pull` frames follow the moving hardware.
   *
   * @param params The kind, the hinge side, the hardware, the leaf's standard
   *   sizes, a latch's backset, a lever's style and any dimension the author
   *   fixes.
   * @param seed The seed that draws each size and style not given and every
   *   dimension left free inside its band; absent, the first of each list and
   *   the middle of each band.
   * @returns The door.
   * @throws {AutoMovieArchetypeRefusal} For a size or style the standard or the
   *   maker does not list, a backset or lever named for hardware without one, a
   *   fixed dimension outside its band or one the door's hardware lacks.
   */
  export function create(
    params: AutoMovieArchetypeDoor.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeDoor.Affordance,
    AutoMovieArchetypeDoor.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeDoor.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeDoor.Dimension>(
        "door",
        AutoMovieArchetypeDoor.UNITS,
        seed,
        params,
      );
    const kind: AutoMovieArchetypeDoor.Kind = params.kind ?? "hinged";
    const hardware: AutoMovieArchetypeDoor.Hardware =
      kind === "sliding" ? "plate" : (params.hardware ?? "lever");
    const s: number = (params.hinge ?? "right") === "right" ? 1 : -1;
    const variant: AutoMovieArchetypeDoor.Hardware | "sliding" =
      kind === "sliding" ? "sliding" : hardware;
    /*
     * One axis of the door's read sizes, given or picked whole.
     */
    function axis<Name extends string>(
      name: string,
      given: Name | undefined,
      models:
        | Readonly<
            Partial<
              Record<
                Name,
                Readonly<
                  Partial<Record<AutoMovieArchetypeDoor.Dimension, number>>
                >
              >
            >
          >
        | undefined,
    ): Readonly<Partial<Record<AutoMovieArchetypeDoor.Dimension, number>>> {
      return draw.model<Name>(name, given, models).figures;
    }
    const d: Partial<Record<AutoMovieArchetypeDoor.Dimension, number>> = {
      ...draw.dimensions(
        AutoMovieArchetypeDoor.BANDS[variant],
        AutoMovieArchetypeDoor.BANDS,
      ),
      ...axis("nominalWidth", params.nominalWidth, DOOR_SIZES.width),
      ...axis("nominalHeight", params.nominalHeight, DOOR_SIZES.height),
      ...axis(
        "nominalThickness",
        params.nominalThickness,
        DOOR_SIZES.thickness,
      ),
      ...axis("latchBackset", params.latchBackset, DOOR_SIZES.backset[variant]),
      ...axis("lever", params.lever, DOOR_SIZES.lever[variant]),
    };
    const width: number = d.width!;
    const height: number = d.height!;
    const thick: number = d.thickness!;
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeDoor.Affordance,
      AutoMovieArchetypeDoor.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "wood",
      id: params.id,
      name: kind === "sliding" ? "sliding door" : "hinged door",
      draw,
    });

    // The frame: two jambs and a head round the leaf.
    const jamb: number = 0.05;
    for (const side of [1, -1] as const) {
      // A sliding leaf runs out past the side it opens toward, where the frame has no jamb.
      if (kind === "sliding" && side === s) continue;
      builder.box(
        side === 1 ? "jamb-left" : "jamb-right",
        AutoMovieEngineVector3.create(jamb, height + jamb, 0.1),
        AutoMovieEngineVector3.create(
          side * (width / 2 + jamb / 2),
          (height + jamb) / 2,
          0,
        ),
        { color: "#d8d2c4" },
      );
    }
    builder.box(
      "head",
      AutoMovieEngineVector3.create(width, jamb, 0.1),
      AutoMovieEngineVector3.create(0, height + jamb / 2, 0),
      { color: "#d8d2c4" },
    );
    builder.box(
      "leaf",
      AutoMovieEngineVector3.create(width, height, thick),
      AutoMovieEngineVector3.create(0, height / 2, 0),
      { color: "#b08a60" },
    );

    // The leaf's articulation: the leaf and the fixed hardware are its parts, and the levers or knobs ride it through the one latch their spindle is.
    const moving: string[] = ["leaf"];
    const latched: string[] = [];
    const carrier: "hinge" | "slide" = kind === "sliding" ? "slide" : "hinge";
    const x: number = -s * (width / 2 - (d.backset ?? 0.07));
    const y: number = d.hardwareHeight ?? AutoMovieArchetypeDoor.PULL_HEIGHT;
    const clear: number = kind === "sliding" ? width - 0.1 : width - thick;
    builder.affordance({
      id: "aperture",
      kind: "aperture",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(
          (-s * (kind === "sliding" ? 0.1 : thick)) / 2,
          0,
          0,
        ),
      ),
      extent: null,
      width: clear,
      height,
    });

    /*
     * One face's hardware: the part or parts and the contact a hand takes.
     */
    function face(id: "pull" | "push", z: 1 | -1): void {
      const out: IAutoMovieVector3 = AutoMovieEngineVector3.create(0, 0, z);
      const on: number = (z * thick) / 2;
      if (hardware === "lever" || hardware === "knob") {
        const off: number = on + z * d.projection!;
        latched.push(`${id}-stem`, `${id}-grip`);
        builder.rod(
          `${id}-stem`,
          BAR,
          AutoMovieEngineVector3.create(x, y, on),
          AutoMovieEngineVector3.create(x, y, off),
          { color: "#8a8d91" },
        );
        if (hardware === "lever")
          builder.rod(
            `${id}-grip`,
            BAR,
            AutoMovieEngineVector3.create(x, y, off),
            AutoMovieEngineVector3.create(x + s * d.grip!, y, off),
            { color: "#8a8d91", round: true },
          );
        else
          builder.ball(
            `${id}-grip`,
            d.grip! / 2,
            AutoMovieEngineVector3.create(x, y, off),
            {
              color: "#8a8d91",
            },
          );
        builder.affordance({
          id,
          kind: "handle",
          symmetry: "none",
          frame:
            hardware === "lever"
              ? AutoMovieArchetypeFrame.facing(
                  AutoMovieEngineVector3.create(x + (s * d.grip!) / 2, y, off),
                  AutoMovieEngineVector3.create(0, 1, 0),
                  AutoMovieEngineVector3.create(s, 0, 0),
                )
              : AutoMovieArchetypeFrame.facing(
                  AutoMovieEngineVector3.create(x, y, off),
                  out,
                  AutoMovieEngineVector3.create(0, 1, 0),
                ),
          extent: null,
          grip: "power",
          aperture: hardware === "lever" ? 2 * BAR : d.grip!,
          ...(hardware === "lever" ? { length: d.grip! } : {}),
          rides: "latch",
        });
        return;
      }

      // Push-and-pull hardware and a sliding door's pulls: a plate to push on, or an upright bar to pull.
      if (id === "push" && kind === "hinged") {
        const plate: IAutoMovieVector3 = AutoMovieEngineVector3.create(
          x,
          AutoMovieArchetypeDoor.PLATE_HEIGHT,
          on - 0.001,
        );
        builder.box(
          "push-plate",
          AutoMovieEngineVector3.create(
            AutoMovieArchetypeDoor.PLATE.width,
            AutoMovieArchetypeDoor.PLATE.height,
            0.002,
          ),
          plate,
          { color: "#8a8d91" },
        );
        moving.push("push-plate");
        builder.affordance({
          id,
          kind: "surface",
          frame: AutoMovieArchetypeFrame.facing(
            plate,
            out,
            AutoMovieEngineVector3.create(-z, 0, 0),
          ),
          extent: null,
          width: AutoMovieArchetypeDoor.PLATE.width,
          depth: AutoMovieArchetypeDoor.PLATE.height,
          rides: carrier,
        });
        return;
      }
      const off: number =
        on + z * (AutoMovieArchetypeDoor.PULL.clearance + BAR);
      builder.rod(
        `${id}-bar`,
        BAR,
        AutoMovieEngineVector3.create(
          x,
          y - AutoMovieArchetypeDoor.PULL.length / 2,
          off,
        ),
        AutoMovieEngineVector3.create(
          x,
          y + AutoMovieArchetypeDoor.PULL.length / 2,
          off,
        ),
        { color: "#8a8d91" },
      );
      moving.push(`${id}-bar`);
      builder.affordance({
        id,
        kind: "handle",
        symmetry: "none",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(x, y, off),
          out,
          AutoMovieEngineVector3.create(0, 1, 0),
        ),
        extent: null,
        grip: "power",
        aperture: 2 * BAR,
        length: AutoMovieArchetypeDoor.PULL.length,
        rides: carrier,
      });
    }
    face("pull", 1);
    face("push", -1);

    // One spindle joins the two levers or knobs. Its frame sits on the face its axis points out of, the axis about which a positive turn takes a lever's arm (toward s on X) down.
    if (latched.length > 0)
      builder.affordance({
        id: "latch",
        kind: "knob",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(x, y, (-s * thick) / 2),
          AutoMovieEngineVector3.create(0, 0, -s),
          AutoMovieEngineVector3.create(s, 0, 0),
        ),
        extent: null,
        travel: d.latchTurn!,
        parts: latched,
        rides: carrier,
      });

    if (kind === "sliding")
      builder.affordance({
        id: "slide",
        kind: "slider",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(x, y, thick / 2),
          AutoMovieEngineVector3.create(0, 0, 1),
          AutoMovieEngineVector3.create(s, 0, 0),
        ),
        extent: null,
        travel: clear,
        parts: moving,
      });
    else
      builder.affordance({
        id: "hinge",
        kind: "hinge",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create((s * width) / 2, y, thick / 2),
          AutoMovieEngineVector3.create(0, s, 0),
          AutoMovieEngineVector3.create(-s, 0, 0),
        ),
        extent: null,
        travel: d.swing!,
        parts: moving,
      });
    // A hinged leaf leaves its frame whole, with its hardware, at the energy a ram breaks an unreinforced softwood frame (`AutoMovieArchetypeDoor.BREAKING`); the frame stays.
    if (kind === "hinged") {
      builder.fracture([{ id: "leaf", parts: [...moving, ...latched] }]);
      return builder.build(d.mass!, {
        outcome: { fracture: AutoMovieArchetypeDoor.BREAKING },
      });
    }
    return builder.build(d.mass!);
  }

  /** Prototype impact threshold in joules for releasing a hinged leaf. */
  export const BREAKING: number = 80;
  /** Chooses rotation about a hinge or translation along the frame. */
  export type Kind = createDoorMeasures.Kind;
  /** Lists the leaf motions accepted by the factory. */
  export const KINDS: readonly createDoorMeasures.Kind[] = [
    "hinged",
    "sliding",
  ];
  /** Chooses a lever, knob, or push plate and pull bar for a hinged leaf. */
  export type Hardware = createDoorMeasures.Hardware;
  /** Lists the hardware choices accepted for a hinged leaf. */
  export const HARDWARE: readonly createDoorMeasures.Hardware[] = [
    "lever",
    "knob",
    "plate",
  ];
  /** Default pull bar centre above the threshold, in metres. */
  export const PULL_HEIGHT: number = 42 * AutoMovieArchetypeUnits.INCH;
  /** Push plate centre above the threshold, in metres. */
  export const PLATE_HEIGHT: number = 45 * AutoMovieArchetypeUnits.INCH;
  /** Model push plate width and height, in metres. */
  export const PLATE: Readonly<createDoorMeasures.IPlate> = {
    width: 4 * AutoMovieArchetypeUnits.INCH,
    height: 16 * AutoMovieArchetypeUnits.INCH,
  };
  /** Estimated pull bar length and clearance from the leaf, in metres. */
  export const PULL: Readonly<createDoorMeasures.IPull> = {
    length: 0.2,
    clearance: 0.038,
  };

  /**
   * The affordance ids:
   *
   * - `hinge`: a hinged leaf's axis; its travel swings the leaf toward `+Z`.
   * - `slide`: a sliding leaf's run toward the side `hinge` names, out past the
   *   frame, which has no jamb on that side.
   * - `aperture`: the clear opening, passed through along `+Z` or against it.
   * - `pull`: what a hand takes on the `+Z` face: the lever's arm, the knob, or
   *   the pull bar.
   * - `push`: what a hand takes on the `-Z` face: the lever's arm, the knob, the
   *   push plate of a hinged plate door, or a sliding door's pull bar.
   * - `latch`: the spindle that joins the two levers or knobs, a `knob`
   *   articulation on the face its axis points out of; its travel presses both
   *   levers down or turns both knobs, and `pull` and `push` ride it.
   */
  export type Affordance =
    | "hinge"
    | "slide"
    | "aperture"
    | "pull"
    | "push"
    | "latch";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`, `height`, `thickness`: the leaf.
   * - `hardwareHeight`: the lever's or knob's axis above the floor.
   * - `backset`: the lever's or knob's axis, the push plate's centre or a sliding
   *   door's pull from the leaf's latch edge.
   * - `grip`: the length of a lever's arm, or a knob's diameter.
   * - `projection`: how far the lever's arm or the knob's centre stands off the
   *   leaf's face.
   * - `latchTurn`: the turn that draws the latch, degrees.
   * - `swing`: the widest opening, degrees.
   * - `force`: the reference opening force recorded with the model, newtons.
   * - `mass`: the leaf with its frame, kilograms.
   */
  export type Dimension =
    | "width"
    | "height"
    | "thickness"
    | "hardwareHeight"
    | "backset"
    | "grip"
    | "projection"
    | "latchTurn"
    | "swing"
    | "force"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    height: "m",
    thickness: "m",
    hardwareHeight: "m",
    backset: "m",
    grip: "m",
    projection: "m",
    latchTurn: "degrees",
    swing: "degrees",
    force: "N",
    mass: "kg",
  };

  /** The leaf's nominal widths, ANSI/SDI A250.8's. */
  export type Width = "2ft10in" | "3ft0in";

  /** The leaf's nominal heights, ANSI/SDI A250.8's. */
  export type Height = "6ft8in" | "7ft0in";

  /** The leaf's thicknesses, ANSI/SDI A250.8's. */
  export type Thickness = "1-3/8in" | "1-3/4in";

  /** A cylindrical lock's backsets, the Schlage ND's. */
  export type Backset = "2-3/8in" | "2-3/4in";

  /** The Schlage ND lever styles read, each with its own length and projection. */
  export type Lever =
    | "ATH"
    | "BRK"
    | "BRW"
    | "LAT"
    | "LON"
    | "OME"
    | "RHO"
    | "SPA"
    | "TLR";

  /**
   * The parameters: the kind, the hinge side, the hardware, the picked sizes
   * and style, and any remaining free dimension fixed to a value inside its
   * band.
   */
  export type IParams = IHingedParams | ISlidingParams;

  /** A hinged leaf, selected by its hardware. */
  export type IHingedParams = ILeverParams | IKnobParams | IPlateParams;

  /** A hinged leaf with a lever, the default hardware. */
  export interface ILeverParams extends ISharedParams {
    /** A hinged door; hinged when absent. */
    kind?: "hinged";

    /** Lever hardware; the default when absent. */
    hardware?: "lever";
  }

  /** A hinged leaf with a knob, which has no lever style. */
  export interface IKnobParams extends ISharedParams {
    /** A hinged door; hinged when absent. */
    kind?: "hinged";

    /** Knob hardware. */
    hardware: "knob";

    /** A knob has no lever style. */
    lever?: never;
  }

  /** A hinged leaf with a push plate and pull bar, which has no latch. */
  export interface IPlateParams extends ISharedParams {
    /** A hinged door; hinged when absent. */
    kind?: "hinged";

    /** Push plate and pull bar hardware. */
    hardware: "plate";

    /** A plate has no latch, so no backset. */
    latchBackset?: never;

    /** A plate has no lever style. */
    lever?: never;
  }

  /** A sliding leaf with integral pull bars and no hinged hardware. */
  export interface ISlidingParams extends ISharedParams {
    /** A sliding door. */
    kind: "sliding";

    /** A sliding leaf has no hinged hardware. */
    hardware?: never;

    /** A sliding leaf has no lever style. */
    lever?: never;
  }

  /** The band of each free dimension, by hardware, and for a sliding door. */
  export const BANDS: typeof DOOR_BANDS = DOOR_BANDS;

  /**
   * The parameters every leaf shares: its nominal sizes, and an override for
   * any other dimension in that dimension's unit. An override out of its band
   * is refused, and each dimension left out is drawn from the seed.
   */
  interface ISharedParams extends Partial<
    Record<Exclude<Dimension, "width" | "height" | "thickness">, number>
  > {
    /**
     * The leaf's nominal width, which sets its width; drawn from the seed when
     * absent.
     */
    nominalWidth?: Width;

    /**
     * The leaf's nominal height, which sets its height; drawn from the seed
     * when absent.
     */
    nominalHeight?: Height;

    /**
     * The leaf's nominal thickness, which sets its `thickness`; drawn from the
     * seed when absent.
     */
    nominalThickness?: Thickness;

    /**
     * A lever's or knob's backset, or a sliding door's pull's, the same lock's;
     * drawn from the seed when absent.
     */
    latchBackset?: Backset;

    /** A lever's style; drawn from the seed when absent. */
    lever?: Lever;

    /** Which door; hinged when absent. */
    kind?: Kind;

    /**
     * The side the hinges are on, or a sliding leaf runs toward, as seen by
     * someone on the `+Z` side facing the door: `left` is `-X`. Right when
     * absent.
     */
    hinge?: "left" | "right";

    /**
     * A hinged door's hardware; a lever when absent. A sliding door has a pull
     * bar on each face and refuses this parameter.
     */
    hardware?: Hardware;

    /** The model's id, unique in a scene; `door` when absent. */
    id?: string;
  }
}

/*
 * Radius of a lever arm or a pull bar, metres: a 20 to 25 mm bar, the pull's
 * diameter seen only in a listing.
 */
const BAR: number = 0.011;
