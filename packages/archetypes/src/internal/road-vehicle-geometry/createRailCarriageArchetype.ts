import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeRailCarriage } from "../../vehicles/AutoMovieArchetypeRailCarriage";

import type { RailCarriageDoorPair } from "./RailCarriageDoorPair";
import { RAIL_CARRIAGE_DOORS } from "./RAIL_CARRIAGE_DOORS";
import type { RailCarriageDoorId } from "./RailCarriageDoorId";

/**
 * A rapid-transit middle car based on the Southern California Rapid Transit
 * District's 1968 preliminary design, §§I.B and II.C.3–5 and II.C.10
 * (https://libraryarchives.metro.net/DPGTL/scrtd/1968-metro-rail-preliminary-design-criteria-and-outline-specifications.pdf).
 */
export function createRailCarriageArchetype(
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
    const bank: readonly RailCarriageDoorPair[] = side === 1 ? RAIL_CARRIAGE_DOORS.platform : RAIL_CARRIAGE_DOORS.far;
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
      const pair: RailCarriageDoorPair | undefined = bank[i];
      if (pair === undefined) break;

      for (const direction of [-1, 1] as const) {
        const slider: RailCarriageDoorId = direction === 1 ? pair[0] : pair[1];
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

/**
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

/**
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

/**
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

/**
   * Neutral stainless finish for the carriage shell and grab rails.
   */
const STEEL: AutoMovieArchetypeBuilder.IOptions = {
  color: "#bfc8ce",
  surface: "steel",
};

/**
   * Low-reflectance floor and underframe silhouette.
   */
const DARK: AutoMovieArchetypeBuilder.IOptions = { color: "#363d46" };

/**
   * Tinted fixed sash represented by a thin panel.
   */
const GLASS: AutoMovieArchetypeBuilder.IOptions = {
  color: "#526d7e",
  density: 0.4,
};

/**
   * Colored upholstery distinguishes the passenger supports from the shell.
   */
const SEAT: AutoMovieArchetypeBuilder.IOptions = { color: "#326878" };

interface IEstimates {
  coupler: number;
  doorHeight: number;
  wall: number;
  threshold: number;
  seatDepth: number;
  seatBack: number;
}
