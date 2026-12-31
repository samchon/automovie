import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { buildAssembly } from "./buildAssembly";
import { SPORT_FIELD_DRAWINGS } from "./SPORT_FIELD_DRAWINGS";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, string>;

const CIRCLE_UNITS = {
  diameter: "m", length: "m", lineHeight: "m", sunk: "m", rim: "m", line: "m",
  lineLength: "m", tape: "m", sector: "degrees", sectorNear: "m", sectorLength: "m",
  stopSpan: "degrees", stopWidth: "m", stopHeight: "m", width: "m", radius: "m",
  arcWidth: "m", mass: "kg", halfWidth: "m", halfSector: "degrees", stopEnd: "degrees",
  stopChord: "m", arcEnd: "degrees", arcReach: "m",
} as const;

type Dimension = keyof typeof CIRCLE_UNITS;

function throwingDraw(runway: boolean, stopBoard: boolean): IAutoMovieModelDraw<Dimension> {
  if (runway) {
    return {
      family: "throwingCircle",
      units: CIRCLE_UNITS,
      laws: {
        halfWidth: { operator: "*", left: 0.5, right: { dimension: "width" } },
        arcReach: { type: "offset", distance: "radius", perpendicular: "halfWidth", sense: "positive" },
        halfSector: { type: "inclination", rise: "halfWidth", run: "arcReach" },
        arcEnd: { operator: "-", left: 90, right: { dimension: "halfSector" } },
      },
    };
  }
  const radiusExpr: IAutoMovieModelDeclaration.IExpression<Dimension> = {
    operator: "*",
    left: 0.5,
    right: { dimension: "diameter" },
  };
  return {
    family: "throwingCircle",
    units: CIRCLE_UNITS,
    laws: {
      halfSector: { operator: "*", left: 0.5, right: { dimension: "sector" } },
      sectorNear: {
        operator: "+",
        left: stopBoard
          ? { operator: "+", left: radiusExpr, right: { dimension: "stopWidth" } }
          : radiusExpr,
        right: 0.13,
      },
      ...(stopBoard ? {
        stopEnd: { operator: "-", left: 90, right: { operator: "*", left: 0.5, right: { dimension: "stopSpan" } } },
        stopChord: { type: "projection", length: "diameter", angle: "stopEnd", axis: "along" },
      } : {}),
    },
  };
}

/** Declare a throwing circle with rim, side/sector lines and optional curved stop board, or a javelin runway with curved scratch arc. */
export function declareThrowingCirclePart(input: {
  readonly event?: "shot" | "discus" | "hammer" | "javelin";
  readonly runway?: boolean;
  readonly stopBoard?: boolean;
  readonly diameter?: Measure;
  readonly sunk?: Measure;
  readonly rim?: Measure;
  readonly lineHeight?: Measure;
  readonly line?: Measure;
  readonly lineLength?: Measure;
  readonly tape?: Measure;
  readonly sector?: Measure;
  readonly sectorNear?: Measure;
  readonly sectorLength?: Measure;
  readonly stopSpan?: Measure;
  readonly stopWidth?: Measure;
  readonly stopHeight?: Measure;
  readonly length?: Measure;
  readonly width?: Measure;
  readonly radius?: Measure;
  readonly arcWidth?: Measure;
  readonly massKg?: Measure;
  readonly colors?: Readonly<Partial<Record<"floor" | "runway" | "paint", string>>>;
} = {}): IAutoMoviePartAssembly {
  const event = input.event ?? "shot";
  const runway = input.runway ?? event === "javelin";
  const stopBoard = !runway && (input.stopBoard ?? event === "shot");
  const paint = input.colors?.paint ?? "#f4f4f0";

  const bindings: Record<string, Measure> = {
    line: input.line ?? 0.05,
    lineLength: input.lineLength ?? 0.75,
    tape: input.tape ?? 0.002,
    sectorLength: input.sectorLength ?? 5,
    lineHeight: input.lineHeight ?? 0.005,
    mass: input.massKg ?? 5,
    ...(runway
      ? {
          width: input.width ?? 4,
          radius: input.radius ?? 8,
          arcWidth: input.arcWidth ?? 0.07,
          length: input.length ?? 30,
        }
      : {
          sunk: input.sunk ?? 0.02,
          rim: input.rim ?? 0.006,
          sector: input.sector ?? 34.92,
          diameter: input.diameter ?? (event === "discus" ? 2.5 : 2.135),
          ...(input.sectorNear === undefined ? {} : { sectorNear: input.sectorNear }),
          ...(stopBoard ? {
            stopSpan: input.stopSpan ?? 69.05,
            stopWidth: input.stopWidth ?? 0.112,
            stopHeight: input.stopHeight ?? 0.1,
          } : {}),
        }),
  };

  const d = (name: Dimension): Measure => ({ dimension: name });
  const line = d("line");
  const lineLength = d("lineLength");
  const tape = d("tape");
  const sectorLength = d("sectorLength");
  const lineHeight = d("lineHeight");
  const halfSector = d("halfSector");
  const halfLine = AutoMovieArchetypeMeasure.product([0.5, line]);
  const halfTape = AutoMovieArchetypeMeasure.product([0.5, tape]);

  const parts: Record<string, Parameters<typeof buildAssembly>[0]["parts"][string]> = {};
  const sites: Record<string, Bind<IAutoMoviePartLeaf.ISurface>> = {};

  const addSectorLines = (centreZ: Measure, near: Measure): void => {
    const alongMid = AutoMovieArchetypeMeasure.sum([near, AutoMovieArchetypeMeasure.product([0.5, sectorLength])]);
    for (const [name, side] of [["left", 1], ["right", -1]] as const) {
      const ang = AutoMovieArchetypeMeasure.product([side, halfSector]);
      const cos = AutoMovieArchetypeMeasure.cos(ang);
      const sin = AutoMovieArchetypeMeasure.sin(ang);
      const localX = AutoMovieArchetypeMeasure.product([side, halfLine]);
      const wx = AutoMovieArchetypeMeasure.sum([
        AutoMovieArchetypeMeasure.product([localX, cos]),
        AutoMovieArchetypeMeasure.product([alongMid, sin]),
      ]);
      const wz = AutoMovieArchetypeMeasure.sum([
        centreZ,
        AutoMovieArchetypeMeasure.difference(
          AutoMovieArchetypeMeasure.product([alongMid, cos]),
          AutoMovieArchetypeMeasure.product([localX, sin]),
        ),
      ]);
      parts[`${name}SectorLine`] = {
        shape: { type: "box", width: line, height: tape, depth: sectorLength },
        frame: AutoMovieArchetypeLocalFrame.turns([wx, halfTape, wz], [{ axis: "y", degrees: ang }]),
        material: "composite",
        color: paint,
        weight: { type: "allocated" },
      };
    }
  };

  let exportedSite: "arc" | "circle";
  if (runway) {
    exportedSite = "arc";
    const length = d("length");
    const width = d("width");
    const radius = d("radius");
    const arcWidth = d("arcWidth");
    const halfW = d("halfWidth");
    const arcEnd = d("arcEnd");
    const arcReach = d("arcReach");
    const centreZ = AutoMovieArchetypeMeasure.product([-1, radius]);
    const cornerZ = AutoMovieArchetypeMeasure.difference(arcReach, radius);
    const backZ = AutoMovieArchetypeMeasure.product([-1, length]);
    const edgeLen = AutoMovieArchetypeMeasure.difference(cornerZ, backZ);

    parts.runway = {
      shape: {
        type: "extrusion",
        outer: [
          { x: AutoMovieArchetypeMeasure.product([-1, halfW]), y: backZ },
          { x: halfW, y: backZ },
          {
            center: { x: 0, y: centreZ },
            radii: { x: radius, y: radius },
            from: arcEnd,
            to: AutoMovieArchetypeMeasure.difference(180, arcEnd),
          },
        ],
        depth: lineHeight,
      },
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.5, lineHeight]), 0], [{ axis: "x", degrees: 90 }]),
      material: "composite",
      color: input.colors?.runway ?? "#b5553a",
      weight: { type: "allocated" },
    };
    parts.arc = {
      shape: {
        type: "tube",
        arc: { from: arcEnd, to: AutoMovieArchetypeMeasure.difference(180, arcEnd) },
        stations: [
          { y: 0, inner: radius, outer: AutoMovieArchetypeMeasure.sum([radius, arcWidth]) },
          { y: lineHeight, inner: radius, outer: AutoMovieArchetypeMeasure.sum([radius, arcWidth]) },
        ],
      },
      at: [0, 0, centreZ],
      material: "composite",
      color: paint,
      weight: { type: "allocated" },
      drawing: SPORT_FIELD_DRAWINGS.annularPlate,
    };
    for (const [name, side] of [["left", 1], ["right", -1]] as const) {
      parts[`${name}EdgeLine`] = {
        shape: { type: "box", width: line, height: lineHeight, depth: edgeLen },
        at: [
          AutoMovieArchetypeMeasure.product([side, AutoMovieArchetypeMeasure.sum([halfW, halfLine])]),
          AutoMovieArchetypeMeasure.product([0.5, lineHeight]),
          AutoMovieArchetypeMeasure.difference(cornerZ, AutoMovieArchetypeMeasure.product([0.5, edgeLen])),
        ],
        material: "composite",
        color: paint,
        weight: { type: "allocated" },
      };
      parts[`${name}EndLine`] = {
        shape: { type: "box", width: lineLength, height: lineHeight, depth: arcWidth },
        at: [
          AutoMovieArchetypeMeasure.product([side, AutoMovieArchetypeMeasure.sum([halfW, AutoMovieArchetypeMeasure.product([0.5, lineLength])])]),
          AutoMovieArchetypeMeasure.product([0.5, lineHeight]),
          AutoMovieArchetypeMeasure.sum([cornerZ, AutoMovieArchetypeMeasure.product([0.5, arcWidth])]),
        ],
        material: "composite",
        color: paint,
        weight: { type: "allocated" },
      };
    }
    addSectorLines(centreZ, AutoMovieArchetypeMeasure.sum([radius, arcWidth]));
    sites.arc = AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.turns([0, lineHeight, 0], []),
      width,
      depth: radius,
    });
  } else {
    exportedSite = "circle";
    const diameter = d("diameter");
    const sunk = d("sunk");
    const rim = d("rim");
    const sectorNear = d("sectorNear");
    const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
    const edge = AutoMovieArchetypeMeasure.sum([lineHeight, sunk]);

    parts.circle = {
      shape: { type: "tube", stations: [{ y: 0, outer: radius }, { y: lineHeight, outer: radius }] },
      material: "concrete",
      color: input.colors?.floor ?? "#9a9ea3",
      weight: { type: "allocated" },
    };
    parts.rim = {
      shape: {
        type: "tube",
        stations: [
          { y: 0, inner: radius, outer: AutoMovieArchetypeMeasure.sum([radius, rim]) },
          { y: edge, inner: radius, outer: AutoMovieArchetypeMeasure.sum([radius, rim]) },
        ],
      },
      material: "steel",
      color: paint,
      weight: { type: "allocated" },
      drawing: SPORT_FIELD_DRAWINGS.easedRing,
    };
    const sideLineW = AutoMovieArchetypeMeasure.sum([rim, lineLength]);
    for (const [name, side] of [["left", 1], ["right", -1]] as const) {
      parts[`${name}Line`] = {
        shape: { type: "box", width: sideLineW, height: edge, depth: line },
        at: [
          AutoMovieArchetypeMeasure.product([side, AutoMovieArchetypeMeasure.sum([radius, AutoMovieArchetypeMeasure.product([0.5, sideLineW])])]),
          AutoMovieArchetypeMeasure.product([0.5, edge]),
          halfLine,
        ],
        material: "composite",
        color: paint,
        weight: { type: "allocated" },
      };
    }
    addSectorLines(0, sectorNear);
    if (stopBoard) {
      const stopWidth = d("stopWidth");
      const stopHeight = d("stopHeight");
      const stopEnd = d("stopEnd");
      const stopChord = d("stopChord");
      const rise = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.sum([lineHeight, stopHeight]), edge);
      const footDepth = AutoMovieArchetypeMeasure.difference(stopWidth, rim);
      parts.stopBoard = {
        shape: {
          type: "extrusion",
          outer: [
            { x: AutoMovieArchetypeMeasure.product([-0.5, stopChord]), y: AutoMovieArchetypeMeasure.sum([radius, stopWidth]) },
            {
              center: { x: 0, y: 0 },
              radii: { x: radius, y: radius },
              from: AutoMovieArchetypeMeasure.difference(180, stopEnd),
              to: stopEnd,
            },
            { x: AutoMovieArchetypeMeasure.product([0.5, stopChord]), y: AutoMovieArchetypeMeasure.sum([radius, stopWidth]) },
          ],
          depth: rise,
        },
        frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([edge, AutoMovieArchetypeMeasure.product([0.5, rise])]), 0], [{ axis: "x", degrees: 90 }]),
        material: "wood",
        color: paint,
        weight: { type: "allocated" },
      };
      parts.stopFoot = {
        shape: { type: "box", width: stopChord, height: edge, depth: footDepth },
        at: [
          0,
          AutoMovieArchetypeMeasure.product([0.5, edge]),
          AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.sum([radius, stopWidth]), AutoMovieArchetypeMeasure.product([0.5, footDepth])),
        ],
        material: "wood",
        color: paint,
        weight: { type: "allocated" },
        drawing: SPORT_FIELD_DRAWINGS.sheetY,
      };
    }
    sites.circle = AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.turns([0, lineHeight, 0], []),
      width: diameter,
      depth: diameter,
    });
  }

  const place = buildAssembly({
    parts,
    sites,
    ports: { [exportedSite]: { frame: AutoMovieArchetypeLocalFrame.turns([0, lineHeight, 0], []), accepts: "support" } },
    totalKg: d("mass"),
  });

  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(place, { draw: throwingDraw(runway, stopBoard), bindings }) },
    joins: {},
    ports: {
      base: AutoMovieArchetypePart.ref("drawn", "base"),
      [exportedSite]: AutoMovieArchetypePart.ref("drawn", exportedSite),
    },
    sites: { [exportedSite]: AutoMovieArchetypePart.ref("drawn", exportedSite) },
  });
}
