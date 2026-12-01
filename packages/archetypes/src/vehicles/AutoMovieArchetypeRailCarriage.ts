import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";

/** Constructs the rail carriage archetype from its recipe. */
export namespace AutoMovieArchetypeRailCarriage {
  /**
   * The affordance ids. The car's origin is centred at rail-top height, `Z`
   * runs along the track and the platform side is `+X`:
   *
   * - `threshold`: the floor strip just inside the principal doorway at `Z = 0`,
   *   an unrotated surface with `+Y` up, where a boarding passenger first
   *   steps.
   * - `doorway`: the principal bay's opening in the `+X` side, an aperture two
   *   door leaves wide and the door's height tall, passed through to board.
   * - `aisle`: the cabin floor along the car's middle, an unrotated surface with
   *   `+Y` up, where passengers stand and walk.
   * - `seat`: the aisle-side seat on the `-X` side, facing `+Z`, its pad at the
   *   `seatHeight` above the floor, with a backrest.
   * - `grabRail`: the vertical pole just inside the principal bay, a bar from the
   *   floor to the ceiling held in a power grip round its 1.375 in; any turn
   *   about it is the same grasp.
   * - `door`, `rearDoor`, `frontDoor`: the leading leaves of the platform side's
   *   three door pairs at `Z = 0`, `-Z` and `+Z`, each a slider whose travel,
   *   one leaf's width, opens it along `+Z`.
   * - `farDoor0`, `farDoor1`, `farDoor2`: the leading leaves of the far side's
   *   three pairs from `-Z` to `+Z`, framed the same way.
   * - `doorFollower` and the like: each pair's following leaf, which moves along
   *   `-Z` by the same travel as its leader.
   */
  export type Affordance =
    | "threshold"
    | "doorway"
    | "aisle"
    | "seat"
    | "grabRail"
    | DoorId;

  /** The height of the seat pad's top above the finished cabin floor, in metres. */
  export type Dimension = "seatHeight";

  /** Optional seat height in metres for staging seated contact. */
  export interface IParams {
    /** Scene model id, defaulting to railCarriage. */
    id?: string;

    /**
     * Seat pad top above the cabin floor, 17–19 inches expressed in metres.
     * Defaults to 0.45 m without a seed and draws in the band with a seed.
     */
    seatHeight?: number;
  }

  /** Parameters for the stationary boarding platform. */
  export interface IPlatformParams {
    /** Unique scene id; defaults to `railPlatform`. */
    id?: string;
  }

  /**
   * A rapid-transit middle car based on the Southern California Rapid Transit
   * District's 1968 preliminary design, §§I.B and II.C.3–5 and II.C.10
   * (https://libraryarchives.metro.net/DPGTL/scrtd/1968-metro-rail-preliminary-design-criteria-and-outline-specifications.pdf).
   * The origin is centered across and along the car at rail-top height. Y is
   * up, Z runs along the track and +X faces the platform.
   *
   * Set the door slider to its maximum travel to open the principal bay at Z =
   * 0. The other five pairs have separate controls. Threshold and aisle are
   * upward surfaces. Board along −X onto threshold, then stage onward travel on
   * the aisle. The seat is the aisle-side seat on −X, facing +Z. The grabRail
   * is vertical, just inside the principal bay. Create the stationary platform
   * with `AutoMovieArchetypeRailCarriage.createPlatform` and move only the
   * carriage on a ride.
   *
   * @param params Model id and floor-relative seat height. An authored
   *   `seatHeight` wins over the seed.
   * @param seed Numeric seed that draws an omitted seat height inside the band.
   *   Omit it for the 0.45 m default height.
   * @returns The carriage at rest with the door pairs closed.
   * @throws {AutoMovieArchetypeRefusal} When the height is outside the 17–19
   *   inch scenic contact band.
   */
  export function create(
    params: AutoMovieArchetypeRailCarriage.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeRailCarriage.Affordance,
    AutoMovieArchetypeRailCarriage.Dimension
  > {
    const id: string = params.id ?? "railCarriage";
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeRailCarriage.Dimension> =
      new AutoMovieArchetypeDrawSession("railCarriage", UNITS, seed, {
        seatHeight:
          params.seatHeight ?? (seed === undefined ? 0.45 : undefined),
      });
    const dimensions: Record<AutoMovieArchetypeRailCarriage.Dimension, number> =
      draw.dimensions(BANDS);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeRailCarriage.Affordance,
      AutoMovieArchetypeRailCarriage.Dimension
    > = new AutoMovieArchetypeBuilder({
      id,
      name: "metro carriage",
      material: "steel",
      draw,
    });
    const half: number = AutoMovieArchetypeRailCarriage.REFERENCE.width / 2;
    const floor: number = AutoMovieArchetypeRailCarriage.REFERENCE.floor;
    const end: number =
      (75 * AutoMovieArchetypeUnits.FOOT) / 2 - ESTIMATES.coupler;
    const pitch: number = 25 * AutoMovieArchetypeUnits.FOOT;
    const leaf: number = 27 * AutoMovieArchetypeUnits.INCH;
    const ceiling: number = floor + 86 * AutoMovieArchetypeUnits.INCH;
    const roof: number = 130 * AutoMovieArchetypeUnits.INCH;
    const seatWidth: number = 22 * AutoMovieArchetypeUnits.INCH;
    const aisle: number = 2 * (half - ESTIMATES.wall - 2 * seatWidth);

    builder.box(
      "cabin-floor",
      AutoMovieEngineVector3.create(
        2 * (half - ESTIMATES.threshold),
        0.18,
        2 * end,
      ),
      AutoMovieEngineVector3.create(0, floor - 0.09, 0),
      DARK,
    );
    builder.box(
      "roof",
      AutoMovieEngineVector3.create(2 * half, roof - ceiling, 2 * end),
      AutoMovieEngineVector3.create(0, (ceiling + roof) / 2, 0),
      STEEL,
    );
    for (const side of [-1, 1] as const) {
      const bank: readonly DoorPair[] = side === 1 ? DOORS.platform : DOORS.far;
      const sideName: string = side === 1 ? "platform" : "far";
      const skin: number = side * (half - ESTIMATES.wall / 2);
      builder.box(
        "floor-edge-" + sideName,
        AutoMovieEngineVector3.create(ESTIMATES.threshold, 0.18, 2 * end),
        AutoMovieEngineVector3.create(
          side * (half - ESTIMATES.threshold / 2),
          floor - 0.09,
          0,
        ),
        STEEL,
      );
      builder.box(
        "header-" + sideName,
        AutoMovieEngineVector3.create(
          ESTIMATES.wall,
          ceiling - floor - ESTIMATES.doorHeight,
          2 * end,
        ),
        AutoMovieEngineVector3.create(
          skin,
          (ceiling + floor + ESTIMATES.doorHeight) / 2,
          0,
        ),
        STEEL,
      );

      // The leaves retract between the body skin and the inboard pocket liner.
      const doorX: number = side * (half - 0.075);
      const liner: number = side * (half - 0.125);
      let start: number = -end;
      for (let i: number = 0; i <= bank.length; i++) {
        const station: number = (i - 1) * pitch;
        const stop: number = i === bank.length ? end : station - leaf;
        const run: number = stop - start;
        const mid: number = (start + stop) / 2;
        const bay: string = sideName + "-" + i;
        const glazing: number = ESTIMATES.doorHeight - 1.08;
        builder.box(
          "sill-" + bay,
          AutoMovieEngineVector3.create(ESTIMATES.wall, 0.96, run),
          AutoMovieEngineVector3.create(skin, floor + 0.48, mid),
          STEEL,
        );
        const bays: number = Math.ceil(run / 1.5);
        const pane: number = run / bays;
        const windowY: number = floor + 0.96 + glazing / 2;
        for (let j: number = 0; j < bays; j++) {
          const windowZ: number = start + j * pane;
          builder.box(
            "window-post-" + bay + "-" + j,
            AutoMovieEngineVector3.create(ESTIMATES.wall, glazing, 0.1),
            AutoMovieEngineVector3.create(skin, windowY, windowZ + 0.05),
            STEEL,
          );
          builder.box(
            "window-" + bay + "-" + j,
            AutoMovieEngineVector3.create(ESTIMATES.wall, glazing, pane - 0.1),
            AutoMovieEngineVector3.create(
              skin,
              windowY,
              windowZ + (pane + 0.1) / 2,
            ),
            GLASS,
          );
        }
        builder.box(
          "lintel-" + bay,
          AutoMovieEngineVector3.create(ESTIMATES.wall, 0.12, run),
          AutoMovieEngineVector3.create(
            skin,
            floor + ESTIMATES.doorHeight - 0.06,
            mid,
          ),
          STEEL,
        );
        const pair: DoorPair | undefined = bank[i];
        if (pair === undefined) break;

        for (const direction of [-1, 1] as const) {
          const slider: DoorId = direction === 1 ? pair[0] : pair[1];
          const centre: number = station + (direction * leaf) / 2;
          const lower: string = slider + "-lower";
          const glass: string = slider + "-glass";
          const cap: string = slider + "-cap";
          builder.box(
            lower,
            AutoMovieEngineVector3.create(0.03, 1.04, leaf),
            AutoMovieEngineVector3.create(doorX, floor + 0.52, centre),
            STEEL,
          );
          builder.box(
            glass,
            AutoMovieEngineVector3.create(
              0.03,
              ESTIMATES.doorHeight - 1.19,
              leaf,
            ),
            AutoMovieEngineVector3.create(
              doorX,
              floor + (ESTIMATES.doorHeight + 0.89) / 2,
              centre,
            ),
            GLASS,
          );
          builder.box(
            cap,
            AutoMovieEngineVector3.create(0.03, 0.15, leaf),
            AutoMovieEngineVector3.create(
              doorX,
              floor + ESTIMATES.doorHeight - 0.075,
              centre,
            ),
            STEEL,
          );
          builder.box(
            slider + "-liner",
            AutoMovieEngineVector3.create(0.025, 1.04, leaf),
            AutoMovieEngineVector3.create(
              liner,
              floor + 0.52,
              station + direction * 1.5 * leaf,
            ),
            STEEL,
          );
          builder.affordance({
            id: slider,
            kind: "slider",
            frame: AutoMovieArchetypeFrame.facing(
              AutoMovieEngineVector3.create(doorX, floor, centre),
              AutoMovieEngineVector3.create(0, 1, 0),
              AutoMovieEngineVector3.create(0, 0, direction),
            ),
            extent: null,
            travel: leaf,
            parts: [lower, glass, cap],
            ...(direction === -1
              ? { follows: { type: "ratio" as const, id: pair[0], ratio: 1 } }
              : {}),
          });
        }
        start = station + leaf;
      }
    }

    // Each end leaves a gangway gap as wide as the uninterrupted aisle.
    for (const sign of [-1, 1] as const) {
      const span: number = half - aisle / 2;
      for (const side of [-1, 1] as const)
        builder.box(
          "end-wall-" + sign + "-" + side,
          AutoMovieEngineVector3.create(span, ceiling - floor, 0.06),
          AutoMovieEngineVector3.create(
            side * (half - span / 2),
            (floor + ceiling) / 2,
            sign * (end - 0.03),
          ),
          STEEL,
        );
      const coupler: number = ESTIMATES.coupler;
      builder.box(
        "coupler-" + sign,
        AutoMovieEngineVector3.create(0.36, 0.18, coupler),
        AutoMovieEngineVector3.create(0, 0.73, sign * (end + coupler / 2)),
        DARK,
      );

      // §II.C.5 permits 30-inch wheels and a 7 ft 6 in truck wheelbase.
      const bogie: number = sign * 26 * AutoMovieArchetypeUnits.FOOT;
      const radius: number = 15 * AutoMovieArchetypeUnits.INCH;
      const gauge: number = 56.5 * AutoMovieArchetypeUnits.INCH;
      builder.box(
        "truck-" + sign,
        AutoMovieEngineVector3.create(gauge, 0.23, 2.6),
        AutoMovieEngineVector3.create(0, 0.58, bogie),
        DARK,
      );
      const frameTop: number = 0.58 + 0.23 / 2;
      const floorBottom: number = floor - 0.18;
      builder.box(
        "bolster-" + sign,
        AutoMovieEngineVector3.create(gauge, floorBottom - frameTop, 0.44),
        AutoMovieEngineVector3.create(0, (floorBottom + frameTop) / 2, bogie),
        DARK,
      );
      for (const axle of [-1, 1] as const) {
        const z: number = bogie + axle * 45 * AutoMovieArchetypeUnits.INCH;
        builder.rod(
          "axle-" + sign + "-" + axle,
          0.07,
          AutoMovieEngineVector3.create(-gauge / 2, radius, z),
          AutoMovieEngineVector3.create(gauge / 2, radius, z),
          DARK,
        );
        for (const side of [-1, 1] as const) {
          const x: number = (side * gauge) / 2;
          builder.rod(
            "wheel-" + sign + "-" + axle + "-" + side,
            radius,
            AutoMovieEngineVector3.create(x - 0.065, radius, z),
            AutoMovieEngineVector3.create(x + 0.065, radius, z),
            DARK,
          );
        }
      }
    }

    const seatX: number = half - ESTIMATES.wall - seatWidth;
    const seatY: number = floor + dimensions.seatHeight;
    const seatFront: number = 2 * leaf + ESTIMATES.seatDepth + 0.11;
    const rowPitch: number = 32 * AutoMovieArchetypeUnits.INCH;
    for (const bay of [-pitch, 0] as const)
      for (let row: number = 0; row < 6; row++) {
        const front: number = bay + seatFront + row * rowPitch;
        const back: number = front - ESTIMATES.seatDepth;
        for (const side of [-1, 1] as const) {
          const key: string =
            (bay === 0 ? "front-" : "rear-") + row + "-" + side;
          const x: number = side * seatX;
          const base: number = dimensions.seatHeight - 0.07;
          builder.box(
            "seat-base-" + key,
            AutoMovieEngineVector3.create(
              2 * seatWidth,
              base,
              ESTIMATES.seatDepth,
            ),
            AutoMovieEngineVector3.create(
              x,
              floor + base / 2,
              (front + back) / 2,
            ),
            DARK,
          );
          builder.box(
            "seat-back-" + key,
            AutoMovieEngineVector3.create(
              2 * seatWidth,
              ESTIMATES.seatBack,
              0.08,
            ),
            AutoMovieEngineVector3.create(
              x,
              seatY + ESTIMATES.seatBack / 2,
              back - 0.04,
            ),
            SEAT,
          );
          builder.box(
            "seat-pad-" + key,
            AutoMovieEngineVector3.create(
              2 * seatWidth,
              0.07,
              ESTIMATES.seatDepth,
            ),
            AutoMovieEngineVector3.create(x, seatY - 0.035, (front + back) / 2),
            SEAT,
          );
        }
      }
    builder.affordance({
      id: "seat",
      kind: "seat",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(-seatX + seatWidth / 2, seatY, seatFront),
      ),
      extent: null,
      width: seatWidth,
      depth: ESTIMATES.seatDepth,
      back: ESTIMATES.seatBack,
    });

    // Pole centers are outside the projected doorway and central walking strip.
    const railX: number = half - 0.47;
    const railZ: number = leaf + 0.16;
    // The midpoint of the rapid-rail gripping diameter in Access Board §1192.57(c).
    const bar: number = 1.375 * AutoMovieArchetypeUnits.INCH;
    for (const station of [-pitch, 0, pitch] as const)
      for (const side of [-1, 1] as const)
        builder.rod(
          "grab-rail-" + (station / pitch + 1) + "-" + side,
          bar / 2,
          AutoMovieEngineVector3.create(side * railX, floor, station + railZ),
          AutoMovieEngineVector3.create(side * railX, ceiling, station + railZ),
          STEEL,
        );
    builder.affordance({
      id: "grabRail",
      kind: "bar",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(railX, (floor + ceiling) / 2, railZ),
        AutoMovieEngineVector3.create(-1, 0, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      aperture: bar,
      length: ceiling - floor,
    });
    builder.affordance({
      id: "threshold",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(half - ESTIMATES.threshold / 2, floor, 0),
      ),
      extent: null,
      width: ESTIMATES.threshold,
      depth: 2 * leaf,
    });
    builder.affordance({
      id: "doorway",
      kind: "aperture",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(half, floor, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, -1),
      ),
      extent: null,
      width: 2 * leaf,
      height: ESTIMATES.doorHeight,
    });
    builder.affordance({
      id: "aisle",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, floor, 0),
      ),
      extent: null,
      width: aisle,
      depth: 2 * (end - 0.06),
    });
    return builder.build(65_000 * AutoMovieArchetypeUnits.POUND);
  }

  /** Outside width and floor height above rail in metres, reference §II.C.3. */
  export const REFERENCE: Readonly<IReference> = {
    width: 126 * AutoMovieArchetypeUnits.INCH,
    floor: 40 * AutoMovieArchetypeUnits.INCH,
  };

  /**
   * A one-car segment of a level-boarding station platform, aligned with
   * `AutoMovieArchetypeRailCarriage.create` at the parked carriage's origin and
   * orientation. The platform is on +X and its track-facing edge runs along Z.
   * Keep this model stationary when giving the carriage its own ride.
   *
   * The 11-foot clear depth and one-foot contrasting edge strip are from the
   * Southern California Rapid Transit District's 1968 preliminary design §III.C
   * (https://libraryarchives.metro.net/DPGTL/scrtd/1968-metro-rail-preliminary-design-criteria-and-outline-specifications.pdf).
   * The 75 mm gap is inside the three-inch level-boarding bound in §1192.53(d)
   * (https://www.access-board.gov/ada/vehicles/subpart-c/).
   *
   * @param params The scene id.
   * @returns The stationary platform, including the support top and its track
   *   edge.
   */
  export function createPlatform(
    params: IPlatformParams = {},
  ): AutoMovieArchetype<"platform" | "platformEdge", never> {
    const builder: AutoMovieArchetypeBuilder<
      "platform" | "platformEdge",
      never
    > = new AutoMovieArchetypeBuilder({
      id: params.id ?? "railPlatform",
      name: "rail platform",
      material: "concrete",
      draw: new AutoMovieArchetypeDrawSession<never>(
        "railPlatform",
        {},
        undefined,
      ),
    });
    const depth: number = 11 * AutoMovieArchetypeUnits.FOOT;
    const length: number = 75 * AutoMovieArchetypeUnits.FOOT;
    const height: number = AutoMovieArchetypeRailCarriage.REFERENCE.floor;
    const edge: number =
      AutoMovieArchetypeRailCarriage.REFERENCE.width / 2 + 0.075;
    builder.box(
      "platform-edge-strip",
      AutoMovieEngineVector3.create(
        AutoMovieArchetypeUnits.FOOT,
        height,
        length,
      ),
      AutoMovieEngineVector3.create(
        edge + AutoMovieArchetypeUnits.FOOT / 2,
        height / 2,
        0,
      ),
      {
        color: "#e4b63a",
      },
    );
    builder.box(
      "platform-deck",
      AutoMovieEngineVector3.create(
        depth - AutoMovieArchetypeUnits.FOOT,
        height,
        length,
      ),
      AutoMovieEngineVector3.create(
        edge + (depth + AutoMovieArchetypeUnits.FOOT) / 2,
        height / 2,
        0,
      ),
      {
        color: "#a6a29b",
      },
    );
    builder.affordance({
      id: "platform",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(edge + depth / 2, height, 0),
      ),
      extent: null,
      width: depth,
      depth: length,
    });
    builder.affordance({
      id: "platformEdge",
      kind: "ledge",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(edge, height, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      length,
    });
    return builder.build(CONCRETE_DENSITY * depth * length * height);
  }

  /** The carriage's reference width and floor height, the shape of `REFERENCE`. */
  export interface IReference {
    /** The carriage's outside width, metres. */
    width: number;

    /** The floor's height above the rail, metres. */
    floor: number;
  }

  /*
   * All slider pairs from negative to positive Z on the two sides.
   */
  const DOORS = {
    far: [
      ["farDoor0", "farDoor0Follower"],
      ["farDoor1", "farDoor1Follower"],
      ["farDoor2", "farDoor2Follower"],
    ],
    platform: [
      ["rearDoor", "rearDoorFollower"],
      ["door", "doorFollower"],
      ["frontDoor", "frontDoorFollower"],
    ],
  } as const;

  /*
   * Unit shared by the seat-height input, band and record.
   */
  const UNITS: Readonly<
    Record<
      AutoMovieArchetypeRailCarriage.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    seatHeight: "m",
  };

  /*
   * Rail transfer-seat guidance gives the scenic seat contact height above the
   * finished floor.
   */
  const BANDS: Readonly<
    Record<AutoMovieArchetypeRailCarriage.Dimension, IAutoMovieArchetypeBand>
  > = {
    seatHeight: AutoMovieArchetypeBand.metres(
      17 * AutoMovieArchetypeUnits.INCH,
      19 * AutoMovieArchetypeUnits.INCH,
      "U.S. Access Board RVAA Committee Final Report, Appendix §V.1, Transfer Seat Details (https://www.access-board.gov/advisory-committee-reports/rail/rvaac-report/#v-transfer-seat-details)",
    ),
  };

  /*
   * Provisional thicknesses and interior staging dimensions in metres.
   */
  const ESTIMATES: Readonly<IEstimates> = {
    coupler: 0.35,
    doorHeight: 2.03,
    wall: 0.04,
    // The landing strip extends far enough inboard for a boarding stance.
    threshold: 0.36,
    seatDepth: 0.42,
    seatBack: 0.48,
  };

  /*
   * Neutral stainless finish for the carriage shell and grab rails.
   */
  const STEEL: AutoMovieArchetypeBuilder.IOptions = {
    color: "#bfc8ce",
    surface: "steel",
  };

  /*
   * Low-reflectance floor and underframe silhouette.
   */
  const DARK: AutoMovieArchetypeBuilder.IOptions = { color: "#363d46" };

  /*
   * Tinted fixed sash represented by a thin panel.
   */
  const GLASS: AutoMovieArchetypeBuilder.IOptions = {
    color: "#526d7e",
    density: 0.4,
  };

  /*
   * Colored upholstery distinguishes the passenger supports from the shell.
   */
  const SEAT: AutoMovieArchetypeBuilder.IOptions = { color: "#326878" };

  /** Leader, moving toward +Z, then follower, moving toward −Z. */
  type DoorPair = (typeof DOORS)[keyof typeof DOORS][number];

  /** The six independently controlled pairs' leaf ids. */
  type DoorId = DoorPair[number];

  interface IEstimates {
    coupler: number;
    doorHeight: number;
    wall: number;
    threshold: number;
    seatDepth: number;
    seatBack: number;
  }
}

/*
 * Nominal concrete density for the schematic slab, kilograms per cubic metre.
 */
const CONCRETE_DENSITY: number = 2_400;
