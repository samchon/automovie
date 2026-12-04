import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieVector3,
  IAutoMovieVehicle,
  IAutoMovieVehicleTwoWheel,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeBicycleData } from "../internal/road-vehicle-geometry/AutoMovieArchetypeBicycleData";

/** The canonical producer and authoring contract. */
export namespace AutoMovieArchetypeBicycle {
  /**
   * A bicycle: two wheels, a frame, a saddle, handlebars, and a crank with its
   * two pedals.
   *
   * The bicycle stands upright with its bottom bracket over the origin and its
   * front toward `+Z`. The `crank` turns both arms: at travel 0 the left arm
   * (`+X`) points straight up, at top dead centre, and a positive travel pedals
   * forward. Each pedal rides the crank and stays level. The rider sits on the
   * `saddle`, whose height along the seat tube from the bottom bracket is the
   * `saddleHeight` dimension, and holds the two grips.
   *
   * `AutoMovieArchetypeBicycle.vehicle` gives its running gear, which a vehicle
   * law (`AutoMovieMotionVehicle.drive`) rides along a trajectory.
   *
   * @param params Any dimension the author fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The bicycle.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeBicycle.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeBicycle.Affordance,
    AutoMovieArchetypeBicycle.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeBicycle.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeBicycle.Dimension>(
        "bicycle",
        AutoMovieArchetypeBicycle.UNITS,
        seed,
        params,
      );
    const d: Record<AutoMovieArchetypeBicycle.Dimension, number> =
      draw.dimensions(AutoMovieArchetypeBicycle.BANDS);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeBicycle.Affordance,
      AutoMovieArchetypeBicycle.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "metal",
      id: params.id,
      name: "bicycle",
      draw,
    });
    const radius: number = d.wheelDiameter / 2;
    const tube: number = 0.016;
    const steel: string = "#b8412f";

    // The frame's points: bottom bracket, the two axles, the saddle's top and the head of the fork.
    const bracket: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0,
      d.bottomBracket,
      0,
    );
    const rear: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0,
      radius,
      -Math.sqrt(
        AutoMovieArchetypeBicycle.CHAINSTAY *
          AutoMovieArchetypeBicycle.CHAINSTAY -
          (radius - d.bottomBracket) ** 2,
      ),
    );
    const fore: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0,
      radius,
      rear.z + d.wheelbase,
    );
    const angle: number = d.seatAngle * AutoMovieArchetypeUnits.DEGREE;
    const saddle: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0,
      d.bottomBracket + d.saddleHeight * Math.sin(angle),
      -d.saddleHeight * Math.cos(angle),
    );
    const bars: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0,
      saddle.y,
      saddle.z + d.reach,
    );
    const head: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0,
      saddle.y - HEAD.drop,
      bars.z - HEAD.back,
    );

    for (const [end, at] of [
      ["rear", rear],
      ["front", fore],
    ] as const) {
      const wheel: string = `wheel-${end}`;
      const marker: string = `wheel-${end}-marker`;
      builder.rod(
        wheel,
        radius,
        AutoMovieEngineVector3.create(-0.012, at.y, at.z),
        AutoMovieEngineVector3.create(0.012, at.y, at.z),
        {
          color: "#22262b",
          density: 0.2,
          surface: "rubber",
        },
      );
      builder.box(
        marker,
        AutoMovieEngineVector3.create(0.028, radius * 0.76, 0.008),
        AutoMovieEngineVector3.create(0, at.y + radius * 0.45, at.z),
        {
          color: "#8a8d91",
        },
      );
      builder.affordance({
        id: `${end}Spin`,
        kind: "knob",
        frame: AutoMovieArchetypeFrame.facing(
          at,
          AutoMovieEngineVector3.create(1, 0, 0),
          AutoMovieEngineVector3.create(0, 1, 0),
        ),
        extent: null,
        travel: 360,
        parts: [wheel, marker],
      });
    }
    for (const [name, from, to] of [
      [
        "seat-tube",
        bracket,
        AutoMovieEngineVector3.create(0, saddle.y - 0.03, saddle.z),
      ],
      ["down-tube", bracket, head],
      [
        "top-tube",
        AutoMovieEngineVector3.create(0, saddle.y - 0.1, saddle.z + 0.02),
        head,
      ],
      ["chain-stay", bracket, rear],
      [
        "seat-stay",
        AutoMovieEngineVector3.create(0, saddle.y - 0.1, saddle.z + 0.02),
        rear,
      ],
      ["fork", head, fore],
      ["stem", head, bars],
    ] as const)
      builder.rod(name, tube, from, to, { color: steel });
    builder.box(
      "saddle",
      AutoMovieEngineVector3.create(
        d.saddleWidth,
        0.03,
        AutoMovieArchetypeBicycle.SADDLE,
      ),
      AutoMovieEngineVector3.create(0, saddle.y - 0.015, saddle.z),
      { color: "#22262b" },
    );
    builder.affordance({
      id: "saddle",
      kind: "seat",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(
          0,
          saddle.y,
          saddle.z + AutoMovieArchetypeBicycle.SADDLE / 2,
        ),
      ),
      extent: null,
      depth: AutoMovieArchetypeBicycle.SADDLE,
      width: d.saddleWidth,
      astride: true,
      // The rider's feet rest on the two pedals the crank carries.
      footrests: { left: "leftPedal", right: "rightPedal" },
    });

    // The handlebar and a grip at each end, taken from above.
    const grip: number = d.gripDiameter / 2;
    builder.rod(
      "handlebar",
      grip,
      AutoMovieEngineVector3.create(-d.handlebarWidth / 2, bars.y, bars.z),
      AutoMovieEngineVector3.create(d.handlebarWidth / 2, bars.y, bars.z),
      { color: "#55595f" },
    );
    for (const [id, sign] of [
      ["leftGrip", 1],
      ["rightGrip", -1],
    ] as const)
      builder.affordance({
        id,
        kind: "handle",
        symmetry: "round",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(
            sign * (d.handlebarWidth / 2 - 0.06),
            bars.y,
            bars.z,
          ),
        ),
        extent: null,
        grip: "power",
        aperture: d.gripDiameter,
        length: 0.12,
      });

    // The crank: both arms on one axle, the left one up at rest, and a level pedal at the end of each.
    const half: number = d.stance / 2;
    builder.rod(
      "crank-left",
      0.01,
      AutoMovieEngineVector3.create(half, bracket.y, 0),
      AutoMovieEngineVector3.create(half, bracket.y + d.crank, 0),
      { color: "#8a8d91" },
    );
    builder.rod(
      "crank-right",
      0.01,
      AutoMovieEngineVector3.create(-half, bracket.y, 0),
      AutoMovieEngineVector3.create(-half, bracket.y - d.crank, 0),
      { color: "#8a8d91" },
    );
    builder.affordance({
      id: "crank",
      kind: "crank",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(half, bracket.y, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      radius: d.crank,
      parts: ["crank-left", "crank-right"],
    });
    for (const [id, sign] of [
      ["leftPedal", 1],
      ["rightPedal", -1],
    ] as const) {
      const at: IAutoMovieVector3 = AutoMovieEngineVector3.create(
        sign * (half + AutoMovieArchetypeBicycle.PEDAL.width / 2),
        bracket.y + sign * d.crank,
        0,
      );
      builder.box(
        `pedal-${sign === 1 ? "left" : "right"}`,
        AutoMovieEngineVector3.create(
          AutoMovieArchetypeBicycle.PEDAL.width,
          0.02,
          AutoMovieArchetypeBicycle.PEDAL.depth,
        ),
        AutoMovieEngineVector3.create(at.x, at.y - 0.01, at.z),
        { color: "#22262b" },
      );
      builder.affordance({
        id,
        kind: "pedal",
        frame: AutoMovieArchetypeFrame.upright(at),
        extent: null,
        width: AutoMovieArchetypeBicycle.PEDAL.width,
        depth: AutoMovieArchetypeBicycle.PEDAL.depth,
        parts: [`pedal-${sign === 1 ? "left" : "right"}`],
        rides: "crank",
      });
    }
    return builder.build(d.mass, { rests: "rubber", ground: "asphalt" });
  }

  /**
   * The rear axle from the bottom bracket, metres: a typical road chain stay,
   * not read at a source.
   */
  export const CHAINSTAY: number = 0.42;

  /**
   * The head of the fork below and behind the handlebar's middle, metres: the
   * drawn stem's drop and setback, typical, not read at a source.
   */
  export const HEAD: Readonly<{ drop: number; back: number }> = {
    drop: 0.08,
    back: 0.06,
  };

  /** A saddle's length, metres: typical, not read at a source. */
  export const SADDLE: number = 0.27;

  /** A pedal's platform, metres: typical, not read at a source. */
  export const PEDAL: Readonly<IPedal> = {
    width: 0.09,
    depth: 0.08,
  };

  /**
   * The affordance ids:
   *
   * - `saddle`: the seat, facing forward.
   * - `leftGrip`, `rightGrip`: the handlebar's grips on `+X` and `-X`, taken from
   *   above.
   * - `crank`: the crank's axle, out of the left side; its travel turns both
   *   arms, positive pedalling forward from the left arm's top dead centre.
   * - `leftPedal`, `rightPedal`: the pedals, riding the crank and staying level.
   * - `frontSpin`, `rearSpin`: wheel travel about their axles, positive rolling
   *   forward.
   */
  export type Affordance =
    | "saddle"
    | "leftGrip"
    | "rightGrip"
    | "crank"
    | "frontSpin"
    | "rearSpin"
    | "leftPedal"
    | "rightPedal";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `wheelDiameter`: a wheel with its tyre.
   * - `wheelbase`: axle to axle.
   * - `bottomBracket`: the crank axle above the ground.
   * - `crank`: a crank arm's length, axle to pedal spindle.
   * - `stance`: the distance between the two crank arms' outer faces across the
   *   bicycle.
   * - `saddleHeight`: the saddle's top from the bottom bracket's centre along the
   *   seat tube.
   * - `seatAngle`: the seat tube from the horizontal, degrees.
   * - `saddleWidth`: the saddle's width.
   * - `reach`: the handlebar ahead of the saddle's middle.
   * - `handlebarWidth`: end to end.
   * - `gripDiameter`: the bar where the hands hold it.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "wheelDiameter"
    | "wheelbase"
    | "bottomBracket"
    | "crank"
    | "stance"
    | "saddleHeight"
    | "seatAngle"
    | "saddleWidth"
    | "reach"
    | "handlebarWidth"
    | "gripDiameter"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    wheelDiameter: "m",
    wheelbase: "m",
    bottomBracket: "m",
    crank: "m",
    stance: "m",
    saddleHeight: "m",
    seatAngle: "degrees",
    saddleWidth: "m",
    reach: "m",
    handlebarWidth: "m",
    gripDiameter: "m",
    mass: "kg",
  };

  /** The parameters: any free dimension fixed to a value inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** The model's id, unique in a scene; `bicycle` when absent. */
    id?: string;
  }

  /**
   * The band of each free dimension; every one is provisional, read at
   * secondary sources or not at all.
   */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    wheelDiameter: AutoMovieArchetypeBicycleData.m(
      0.672,
      0.702,
      "ISO 5775 622 mm bead seat plus twice a 25 to 40 mm tyre (Wikipedia, ISO 5775, https://en.wikipedia.org/wiki/ISO_5775)",
    ),
    wheelbase: AutoMovieArchetypeBicycleData.m(
      0.97,
      1.05,
      AutoMovieArchetypeBicycleData.GEOMETRY,
    ),
    bottomBracket: AutoMovieArchetypeBicycleData.m(
      0.26,
      0.29,
      AutoMovieArchetypeBicycleData.GEOMETRY,
    ),
    crank: AutoMovieArchetypeBicycleData.m(
      0.165,
      0.18,
      "crank lengths of 165 to 180 mm (Wikipedia, Crankset, https://en.wikipedia.org/wiki/Crankset)",
    ),
    stance: AutoMovieArchetypeBicycleData.m(
      0.15,
      0.17,
      "pedal stance width; no value was found at a source",
    ),
    saddleHeight: AutoMovieArchetypeBicycleData.m(
      0.62,
      0.8,
      "0.883 of an inseam of about 0.70 to 0.90 m, LeMond's rule as given by Bini, Hume and Croft 2011, Sports Med 41:463 (https://paulogentil.com/pdf/Effects%20of%20Bicycle%20Saddle%20Height%20on%20Knee%20Injury%20Risk%20and%20Cycling%20Performance.pdf); the inseam range is an estimate",
    ),
    seatAngle: AutoMovieArchetypeBand.of(
      "degrees",
      72,
      74,
      AutoMovieArchetypeBicycleData.GEOMETRY,
      true,
    ),
    saddleWidth: AutoMovieArchetypeBicycleData.m(
      0.13,
      0.16,
      "saddle width, not read at a source",
    ),
    reach: AutoMovieArchetypeBicycleData.m(
      0.48,
      0.56,
      AutoMovieArchetypeBicycleData.GEOMETRY,
    ),
    handlebarWidth: AutoMovieArchetypeBicycleData.m(
      0.34,
      0.5,
      "drop handlebar widths of 34 to 50 cm (Wikipedia, Bicycle handlebar, https://en.wikipedia.org/wiki/Bicycle_handlebar)",
    ),
    gripDiameter: AutoMovieArchetypeBicycleData.m(
      0.0222,
      0.0238,
      "22.2 mm flat bar and 23.8 mm drop bar grip areas (Wikipedia, Bicycle handlebar, https://en.wikipedia.org/wiki/Bicycle_handlebar)",
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      8,
      14,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  };
  /**
   * The greatest lean, degrees: provisional. No figure for a bicycle was read
   * at a source; the road motorcycle's limit of
   * `AutoMovieArchetypeMotorcycle.LEAN` is taken as the bound a narrower tyre
   * does not exceed.
   */
  export const LEAN: number = 50;

  /**
   * The bicycle's running gear as a vehicle law reads it
   * (`AutoMovieMotionVehicle.drive` over the bicycle's entity): a single-track
   * vehicle leaning into its turns up to `LEAN`, its root at the bottom bracket
   * ahead of the rear tyre's contact by the chain stay's run, both wheels
   * rolling on their spins, and the crank driving the rear wheel through the
   * gear. The fork is drawn, not articulated, so its caster is the drawn fork's
   * rake from vertical and steers nothing.
   *
   * @param bicycle The bicycle.
   * @param gears The gears the rider shifts through; the compact road
   *   chainset's 34 teeth on the cassette's 17 when absent, a ratio of 2
   *   (Wikipedia, Bicycle gearing,
   *   https://en.wikipedia.org/wiki/Bicycle_gearing).
   * @returns The bicycle's vehicle sheet.
   */
  export function vehicle(
    bicycle: AutoMovieArchetype<Affordance, Dimension>,
    gears: IAutoMovieVehicle.IGear[] = [{ chainring: 34, sprocket: 17 }],
  ): IAutoMovieVehicleTwoWheel<Affordance> {
    const radius: number = bicycle.dimensions.wheelDiameter! / 2;
    const rear: number = bicycle.affordance("rearSpin").frame.translation.z;
    const fore: IAutoMovieVector3 =
      bicycle.affordance("frontSpin").frame.translation;
    const grip: IAutoMovieVector3 =
      bicycle.affordance("leftGrip").frame.translation;
    return {
      type: "two-wheel",
      wheelbase: fore.z - rear,
      rear: -rear,
      caster:
        Math.atan2(fore.z - (grip.z - HEAD.back), grip.y - HEAD.drop - fore.y) /
        AutoMovieArchetypeUnits.DEGREE,
      lean: LEAN,
      wheels: [
        { spin: "frontSpin", radius },
        { spin: "rearSpin", radius },
      ],
      chain: { crank: "crank", driven: "rearSpin", gears },
    };
  }

  /** A pedal platform's size, the shape of `PEDAL`. */
  export interface IPedal {
    /** The pedal platform's width, metres. */
    width: number;

    /** The pedal platform's depth, metres. */
    depth: number;
  }
}
