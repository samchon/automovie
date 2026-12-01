import type { IAutoMovieVehicleDifferential } from "@automovie/interface";
import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { WheelchairRecipe } from "./internal/WheelchairRecipe";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";

/** Public operations for Auto Movie Archetype Wheelchair. */
export namespace AutoMovieArchetypeWheelchair {
  /**
   * A manual wheelchair: a self-propelled chair on large rear wheels with
   * handrims, or an attendant-propelled transport chair on small ones, each
   * with its seat, back, armrests, footplates and push handles.
   *
   * The chair stands on its wheels with the middle of its rear axle over the
   * origin's line and its seat's front toward `+Z`: the origin is on the floor
   * under the middle of the seat's rear edge. Its outline reads as a wheelchair
   * by the parts a diffusion model needs: the two big rear wheels standing at
   * the overall width, the small front casters, the seat and its reclined back,
   * the armrests and the push handles rising behind. Each rear wheel spins on a
   * `knob` about its axle, and a self-propelled chair's handrim, the `wheel` a
   * hand turns, rides it, so a hand on the rim goes round with the wheel.
   * `AutoMovieArchetypeWheelchair.vehicle` gives the running gear that a
   * vehicle law (`AutoMovieMotionVehicle.drive`) rolls along a trajectory. A
   * pushing attendant holds the handles with `HumanRide`'s hands or a carry.
   *
   * @param params The kind, its read model and any dimension the author fixes
   *   inside its model's ranges.
   * @param seed The seed that picks the model and draws the footrest's reach
   *   and any overall length its row gives as a range; absent, the first model
   *   and each range's middle.
   * @returns The wheelchair.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its
   *   model's range, or a model the kind does not offer.
   */
  export function create(
    params: AutoMovieArchetypeWheelchair.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeWheelchair.Affordance,
    AutoMovieArchetypeWheelchair.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeWheelchair.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeWheelchair.Dimension>(
        "wheelchair",
        AutoMovieArchetypeWheelchair.UNITS,
        seed,
        params,
      );
    const kind: AutoMovieArchetypeWheelchair.Kind =
      params.kind ?? "selfPropelled";
    // One read model of the kind whole, then the ranges its own row states inside it.
    const model: ICreateWheelchairModel =
      draw.model<AutoMovieArchetypeWheelchair.Model>(
        "model",
        params.model,
        AutoMovieArchetypeWheelchair.MODELS[kind],
      );
    const drawn: Partial<
      Record<AutoMovieArchetypeWheelchair.Dimension, number>
    > = {
      ...draw.dimensions(WheelchairRecipe.ranges(kind, model.name!)),
      ...model.figures,
    };
    function need(name: AutoMovieArchetypeWheelchair.Dimension): number {
      const value: number | undefined = drawn[name];
      if (value === undefined)
        throw new Error(`wheelchair: no band or model figure gives ${name}`);
      return value;
    }
    const d: Record<AutoMovieArchetypeWheelchair.Dimension, number> = {
      seatWidth: need("seatWidth"),
      seatDepth: need("seatDepth"),
      seatHeight: need("seatHeight"),
      backHeight: need("backHeight"),
      backAngle: need("backAngle"),
      armHeight: need("armHeight"),
      footDrop: need("footDrop"),
      wheelDiameter: need("wheelDiameter"),
      casterDiameter: need("casterDiameter"),
      length: need("length"),
      width: need("width"),
      height: need("height"),
      mass: need("mass"),
    };
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeWheelchair.Affordance,
      AutoMovieArchetypeWheelchair.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "metal",
      id: params.id,
      name: kind === "selfPropelled" ? "wheelchair" : "transport wheelchair",
      draw,
    });
    const frame: string = "#55595f";
    const cloth: string = "#2f3a48";
    const tyre: string = "#22262b";
    const half: number = d.seatWidth / 2;
    const wheel: number = d.wheelDiameter / 2;
    const caster: number = d.casterDiameter / 2;
    const tilt: number =
      AutoMovieArchetypeWheelchair.SEAT_PLANE * AutoMovieArchetypeUnits.DEGREE;
    const recline: number = d.backAngle * AutoMovieArchetypeUnits.DEGREE;

    // The seat: its front edge at the seat height, the sling falling toward the back by the seat plane angle.
    const frontEdge: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0,
      d.seatHeight,
      d.seatDepth,
    );
    const rearEdge: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0,
      d.seatHeight - d.seatDepth * Math.tan(tilt),
      0,
    );
    builder.box(
      "seat",
      AutoMovieEngineVector3.create(
        d.seatWidth,
        0.03,
        d.seatDepth / Math.cos(tilt),
      ),
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(frontEdge, rearEdge),
        0.5,
      ),
      {
        color: cloth,
        rotation: AutoMovieArchetypeFrame.facing(
          rearEdge,
          AutoMovieEngineVector3.create(0, Math.cos(tilt), Math.sin(tilt)),
          AutoMovieEngineVector3.create(1, 0, 0),
        ).rotation,
      },
    );

    // The back, reclined from upright by the backrest angle, its top where the push handles leave it.
    const backTop: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      rearEdge,
      AutoMovieEngineVector3.create(
        0,
        d.backHeight * Math.cos(recline),
        -d.backHeight * Math.sin(recline),
      ),
    );
    builder.box(
      "back",
      AutoMovieEngineVector3.create(d.seatWidth, d.backHeight, 0.03),
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(rearEdge, backTop),
        0.5,
      ),
      {
        color: cloth,
        rotation: AutoMovieArchetypeFrame.facing(
          rearEdge,
          AutoMovieEngineVector3.create(
            0,
            Math.cos(recline),
            -Math.sin(recline),
          ),
          AutoMovieEngineVector3.create(1, 0, 0),
        ).rotation,
      },
    );
    builder.affordance({
      id: "seat",
      kind: "seat",
      frame: AutoMovieArchetypeFrame.upright(frontEdge),
      extent: null,
      depth: d.seatDepth,
      width: d.seatWidth,
      back: d.backHeight,
      // The sitter's feet rest on the two footplates.
      footrests: { left: "leftFootplate", right: "rightFootplate" },
    });

    // Each side: the frame's upright to the push handle, the armrest, the footplate, the rear wheel and its rim, the caster.
    const handle: number = d.height;
    const sides: readonly (readonly [1 | -1, "left" | "right"])[] = [
      [1, "left"],
      [-1, "right"],
    ];
    for (const [sign, side] of sides) {
      const x: number = sign * half;
      const upright: IAutoMovieVector3 = AutoMovieEngineVector3.create(
        x,
        handle - 0.014,
        backTop.z,
      );
      builder.rod(
        `frame-${side}`,
        0.012,
        AutoMovieEngineVector3.create(x, caster * 2, rearEdge.z),
        upright,
        {
          color: frame,
        },
      );
      builder.rod(
        `handle-${side}`,
        0.014,
        upright,
        AutoMovieEngineVector3.add(
          upright,
          AutoMovieEngineVector3.create(0, 0, -0.12),
        ),
        { color: tyre },
      );
      builder.affordance({
        id: `${side}Handle`,
        kind: "handle",
        symmetry: "round",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.add(
            upright,
            AutoMovieEngineVector3.create(0, 0.014, 0),
          ),
          AutoMovieEngineVector3.create(0, 1, 0),
          AutoMovieEngineVector3.create(sign, 0, 0),
        ),
        extent: null,
        grip: "power",
      });
      const arm: number = d.seatHeight + d.armHeight;
      builder.rod(
        `arm-${side}`,
        0.015,
        AutoMovieEngineVector3.create(x, arm, 0),
        AutoMovieEngineVector3.create(x, arm, d.seatDepth),
        {
          color: frame,
        },
      );
      builder.affordance({
        id: `${side}Arm`,
        kind: "bar",
        symmetry: "round",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(x, arm + 0.015, d.seatDepth / 2),
          AutoMovieEngineVector3.create(0, 1, 0),
          AutoMovieEngineVector3.create(0, 0, 1),
        ),
        extent: null,
        grip: "power",
        length: d.seatDepth,
      });
      const plate: IAutoMovieVector3 = AutoMovieEngineVector3.create(
        sign * half * 0.5,
        d.seatHeight - d.footDrop,
        d.length - wheel - AutoMovieArchetypeWheelchair.PLATE / 2,
      );
      builder.rod(
        `hanger-${side}`,
        0.01,
        AutoMovieEngineVector3.create(x, d.seatHeight, d.seatDepth),
        AutoMovieEngineVector3.create(x, plate.y, plate.z),
        { color: frame },
      );
      builder.box(
        `footplate-${side}`,
        AutoMovieEngineVector3.create(
          half,
          0.01,
          AutoMovieArchetypeWheelchair.PLATE,
        ),
        plate,
        { color: tyre },
      );
      builder.affordance({
        id: `${side}Footplate`,
        kind: "pedal",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.add(
            plate,
            AutoMovieEngineVector3.create(0, 0.005, 0),
          ),
          AutoMovieEngineVector3.create(0, 1, 0),
          AutoMovieEngineVector3.create(1, 0, 0),
        ),
        extent: null,
        width: half,
      });

      // The rear wheel at the overall width, its axle under the seat's rear edge; a self-propelled chair's rim just inside it.
      const outer: number = sign * (d.width / 2);
      const centre: IAutoMovieVector3 = AutoMovieEngineVector3.create(
        outer - sign * 0.015,
        wheel,
        0,
      );
      builder.rod(
        `wheel-${side}`,
        wheel,
        AutoMovieEngineVector3.create(outer - sign * 0.03, wheel, 0),
        AutoMovieEngineVector3.create(outer, wheel, 0),
        { color: tyre, surface: "rubber" },
      );
      builder.box(
        `spoke-${side}`,
        AutoMovieEngineVector3.create(0.006, wheel * 1.8, 0.02),
        AutoMovieEngineVector3.create(outer - sign * 0.015, wheel, 0),
        { color: frame },
      );
      builder.affordance({
        id: `${side}Spin`,
        kind: "knob",
        frame: AutoMovieArchetypeFrame.facing(
          centre,
          AutoMovieEngineVector3.create(1, 0, 0),
          AutoMovieEngineVector3.create(0, 1, 0),
        ),
        extent: null,
        travel: 360,
        parts: [`wheel-${side}`, `spoke-${side}`],
      });
      if (kind === "selfPropelled")
        builder.affordance({
          id: `${side}Rim`,
          kind: "wheel",
          frame: AutoMovieArchetypeFrame.facing(
            AutoMovieEngineVector3.add(
              centre,
              AutoMovieEngineVector3.create(sign * 0.02, 0, 0),
            ),
            AutoMovieEngineVector3.create(-sign, 0, 0),
            AutoMovieEngineVector3.create(0, 0, 1),
          ),
          extent: null,
          grip: "power",
          radius: AutoMovieArchetypeWheelchair.RIM / 2,
          rides: `${side}Spin`,
        });
      builder.rod(
        `caster-${side}`,
        caster,
        AutoMovieEngineVector3.create(x - 0.015, caster, d.seatDepth),
        AutoMovieEngineVector3.create(x + 0.015, caster, d.seatDepth),
        { color: tyre, surface: "rubber" },
      );
      builder.rod(
        `fork-${side}`,
        0.01,
        AutoMovieEngineVector3.create(x, caster, d.seatDepth),
        AutoMovieEngineVector3.create(x, d.seatHeight, d.seatDepth),
        { color: frame },
      );
    }
    return builder.build(d.mass, { rests: "rubber" });
  }

  /**
   * The kinds:
   *
   * - `selfPropelled`: a self-propelled chair on 24-inch rear wheels with
   *   handrims.
   * - `transport`: a transport chair on 14-inch rear wheels, pushed by an
   *   attendant.
   */
  export type Kind = "selfPropelled" | "transport";

  /** Every kind. */
  export const KINDS: readonly AutoMovieArchetypeWheelchair.Kind[] = [
    "selfPropelled",
    "transport",
  ];

  /**
   * A footplate's fore-and-aft depth as drawn, metres: a construction estimate
   * no act reads, the plate's `pedal` affordance stating no depth.
   */
  export const PLATE: number = 0.13;

  /**
   * The seat plane's tilt from level, degrees: 6 on every model of the maker's
   * sheet (Karma Medical 2025 manual wheelchair specification, p. 66).
   */
  export const SEAT_PLANE: number = 6;

  /**
   * A handrim's diameter, metres: the 540 mm bead-seat size of a 24-inch
   * wheelchair wheel, the code handrims are sold under (New Mobility's handrim
   * guide, https://newmobility.com/gear-guide-handrims), seen in search results
   * only; provisional.
   */
  export const RIM: number = 0.54;

  /**
   * The affordance ids:
   *
   * - `seat`: the seat's front edge, facing forward.
   * - `leftHandle`, `rightHandle`: the push handles behind the back.
   * - `leftArm`, `rightArm`: the armrests, pressed on to rise or held.
   * - `leftFootplate`, `rightFootplate`: the footplates.
   * - `leftSpin`, `rightSpin`: each rear wheel's roll about its axle, a positive
   *   travel rolling it forward.
   * - `leftRim`, `rightRim`: a self-propelled chair's handrims, riding their
   *   wheels; a transport chair has none.
   */
  export type Affordance =
    | "seat"
    | "leftHandle"
    | "rightHandle"
    | "leftArm"
    | "rightArm"
    | "leftFootplate"
    | "rightFootplate"
    | "leftSpin"
    | "rightSpin"
    | "leftRim"
    | "rightRim";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `seatWidth`, `seatDepth`: the seat's nominal width and depth.
   * - `seatHeight`: the seat surface's height at its front edge.
   * - `backHeight`: the backrest's height; `backAngle` its recline from upright,
   *   degrees.
   * - `armHeight`: the armrests above the seat.
   * - `footDrop`: the footplates below the seat.
   * - `wheelDiameter`, `casterDiameter`: the rear wheels and the front casters.
   * - `length`, `width`, `height`: the overall sizes, the width across the rear
   *   wheels and the height at the push handles.
   * - `mass`: the total mass, kilograms.
   */
  export type Dimension =
    | "seatWidth"
    | "seatDepth"
    | "seatHeight"
    | "backHeight"
    | "backAngle"
    | "armHeight"
    | "footDrop"
    | "wheelDiameter"
    | "casterDiameter"
    | "length"
    | "width"
    | "height"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeWheelchair.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    seatWidth: "m",
    seatDepth: "m",
    seatHeight: "m",
    backHeight: "m",
    backAngle: "degrees",
    armHeight: "m",
    footDrop: "m",
    wheelDiameter: "m",
    casterDiameter: "m",
    length: "m",
    width: "m",
    height: "m",
    mass: "kg",
  };

  /**
   * The parameters: the kind, its read model, and any free dimension fixed to a
   * value inside its model's range.
   */
  export type IParams = ISelfPropelledParams | ITransportParams;

  /** A self-propelled chair, the default kind, with one of its read models. */
  export interface ISelfPropelledParams extends ISharedParams {
    /** Which kind; self-propelled when absent. */
    kind?: "selfPropelled";

    /** Which read model of the kind (`MODELS`); drawn from the seed when absent. */
    model?: IKindModels["selfPropelled"];
  }

  /** A transport chair with one of its read models. */
  export interface ITransportParams extends ISharedParams {
    /** Which kind. */
    kind: "transport";

    /** Which read model of the kind (`MODELS`); drawn from the seed when absent. */
    model?: IKindModels["transport"];
  }

  /**
   * The read model names each kind offers: every series, seat width in
   * millimetres and caster in inches that `WHEELCHAIR_SHEET.ROWS` lists for
   * it.
   */
  export interface IKindModels {
    /** The self-propelled series, seat widths and casters the sheet lists. */
    selfPropelled:
      | "ergo3-410-7"
      | "ergo3-460-7"
      | "ergo3-510-7"
      | "ergo2-410-7"
      | "ergo2-460-7"
      | "ergo2-510-7"
      | "sErgo125-400-7"
      | "sErgo125-450-7"
      | "sErgo125-500-7"
      | "sErgo115-400-7"
      | "sErgo115-450-7"
      | "sErgo115-500-7";

    /** The transport series, seat widths and casters the sheet lists. */
    transport:
      | "ergo3-410-6"
      | "ergo3-460-6"
      | "ergo3-510-6"
      | "ergo3-410-7"
      | "ergo3-460-7"
      | "ergo3-510-7"
      | "ergo2-410-6"
      | "ergo2-460-6"
      | "ergo2-510-6"
      | "ergo2-410-7"
      | "ergo2-460-7"
      | "ergo2-510-7"
      | "sErgo125-400-7"
      | "sErgo125-450-7"
      | "sErgo125-500-7"
      | "sErgo115-400-7"
      | "sErgo115-450-7"
      | "sErgo115-500-7";
  }

  /**
   * A read model's name: its series, seat width in millimetres and, on 14-inch
   * wheels, its caster in inches, such as `ergo3-460-7`.
   */
  export type Model = IKindModels[Kind];

  /**
   * Each kind's read models whole, from `WHEELCHAIR_SHEET.ROWS`: every figure a
   * row gives for one seat width, converted to metres. The table is generated
   * from the sheet, so its keys are the names `IKindModels` lists.
   */
  export const MODELS: Readonly<
    Record<
      AutoMovieArchetypeWheelchair.Kind,
      Readonly<
        Record<
          string,
          Readonly<
            Partial<Record<AutoMovieArchetypeWheelchair.Dimension, number>>
          >
        >
      >
    >
  > = {
    selfPropelled: WheelchairRecipe.models("selfPropelled", 24),
    transport: WheelchairRecipe.models("transport", 14),
  };

  /**
   * The ranges one model's row states inside it: the footrest's reach, and the
   * overall length where a row gives one.
   *
   * @param kind The kind.
   * @param model The model's name.
   * @returns The bands.
   */
  export function ranges(
    kind: Kind,
    model: Model,
  ): Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>> {
    return WheelchairRecipe.ranges(kind, model);
  }

  /**
   * The chair's running gear as a vehicle law reads it
   * (`AutoMovieMotionVehicle.drive` over the chair's entity): a differential
   * vehicle, its root on the rear axle's line, its two rear wheels rolling
   * their own paths about the axle's turn centre on their spins. A
   * self-propelled chair's handrims ride their wheels, so a hand on a rim goes
   * round with it. The front casters are drawn, not articulated, so the sheet
   * names none.
   *
   * @param chair The wheelchair.
   * @returns The chair's vehicle sheet.
   */
  export function vehicle(
    chair: AutoMovieArchetype<Affordance, Dimension>,
  ): IAutoMovieVehicleDifferential<Affordance> {
    const radius: number = chair.dimensions.wheelDiameter! / 2;
    return {
      type: "differential",
      rear: 0 - chair.affordance("leftSpin").frame.translation.z,
      wheels: [
        { spin: "leftSpin", radius },
        { spin: "rightSpin", radius },
      ],
    };
  }

  /**
   * The parameters both kinds of chair share: the id and an override for any of
   * the chair's dimensions, in that dimension's unit. An override out of its
   * band is refused, and each dimension left out comes from the chosen model or
   * is drawn from the seed.
   */
  interface ISharedParams extends Partial<Record<Dimension, number>> {
    /** The model's id, unique in a scene; `wheelchair` when absent. */
    id?: string;
  }
}

interface ICreateWheelchairModel {
  name: AutoMovieArchetypeWheelchair.Model | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeWheelchair.Dimension, number>>
  >;
}
