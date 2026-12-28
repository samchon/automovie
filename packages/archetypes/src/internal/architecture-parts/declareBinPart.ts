import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { BIN_UNITS } from "../mounted-fixtures/BIN_UNITS";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { turnedFrame } from "../part-templates/turnedFrame";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressOf } from "../sport-parts/dressOf";
import { BIN_MODELS } from "../street-fixtures/BIN_MODELS";
import { apertureSite } from "./apertureSite";
import { gripSite } from "./gripSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeBin.Dimension;

const WHEELIE_BUILD = {
  wall: 0.005,
  bar: 0.03,
  wheelWidth: 0.04,
  lidTravel: 180,
} as const;

const DUMPSTER_BUILD = {
  wall: 0.004,
  lidThickness: 0.03,
  lidTravel: 180,
  pocketWidth: 0.12,
  pocketHeight: 0.18,
} as const;

/** Parameters for declaring a wheeled bin or front-load dumpster as a reusable part. */
export interface IDeclareBinPartParams
  extends Partial<Record<Dimension, PartMeasure>> {
  /** Container kind (`"wheelieBin"` or `"dumpster"`). Default `"wheelieBin"`. */
  readonly kind?: AutoMovieArchetypeBin.Kind;

  /** Published catalogue model (`"240L"`/`"360L"` or `"2yd"`/`"3yd"`). */
  readonly model?: AutoMovieArchetypeBin.Model;

  /** Color overrides for body, wheels or lid. */
  readonly colors?: Readonly<Partial<Record<"body" | "wheel" | "lid", string>>>;
}

/**
 * Declare a two-wheeled bin (`lid`, rolling `wheel-left`/`wheel-right` with wheel bands,
 * `face`, `mouth`, `grip`) or a front-load dumpster (`lid`, `face`, `mouth`,
 * `pocket-left`/`pocket-right` fork pockets).
 */
export function declareBinPart(
  params: IDeclareBinPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeBin.Kind = params.kind ?? "wheelieBin";
  if (kind === "dumpster") return declareDumpsterPart(params);
  return declareWheelieBinPart(params);
}

function declareWheelieBinPart(
  params: IDeclareBinPartParams,
): IAutoMoviePartAssembly {
  const colors = { ...FIXTURE_COLORS.wheelieBin, ...params.colors };
  const modelKey =
    params.model === "240L" || params.model === "360L" ? params.model : "240L";
  const stock = BIN_MODELS.wheelieBin[modelKey];

  type WDim =
    | "width"
    | "depth"
    | "height"
    | "top"
    | "overallDepth"
    | "handle"
    | "wheel"
    | "mass"
    | "wall"
    | "bar"
    | "axle"
    | "wheelWidth"
    | "lidTravel";

  const units: Readonly<Record<WDim, typeof BIN_UNITS[WDim]>> = {
    width: BIN_UNITS.width,
    depth: BIN_UNITS.depth,
    height: BIN_UNITS.height,
    top: BIN_UNITS.top,
    overallDepth: BIN_UNITS.overallDepth,
    handle: BIN_UNITS.handle,
    wheel: BIN_UNITS.wheel,
    mass: BIN_UNITS.mass,
    wall: BIN_UNITS.wall,
    bar: BIN_UNITS.bar,
    axle: BIN_UNITS.axle,
    wheelWidth: BIN_UNITS.wheelWidth,
    lidTravel: BIN_UNITS.lidTravel,
  };

  return declareDrawnPart<WDim>(
    {
      family: "bin",
      units,
      laws: {
        ...(params.axle === undefined
          ? { axle: { operator: "*", left: 0.5, right: { dimension: "bar" } } }
          : {}),
      },
      limits: {
        width: authoredLimit("m", "Bin width."),
        depth: authoredLimit("m", "Bin body depth."),
        height: authoredLimit("m", "Bin body height."),
        top: authoredLimit("m", "Bin height with lid."),
        overallDepth: authoredLimit("m", "Bin overall depth."),
        handle: authoredLimit("m", "Bin handle width."),
        wheel: authoredLimit("m", "Wheel diameter."),
        mass: authoredLimit("kg", "Bin mass."),
        wall: authoredLimit("m", "Shell wall thickness."),
        bar: authoredLimit("m", "Handle bar diameter."),
        axle: authoredLimit("m", "Wheel axle diameter."),
        wheelWidth: authoredLimit("m", "Wheel tread width."),
        lidTravel: {
          ...authoredLimit("degrees", "Lid hinge travel."),
          maximum: 360,
        },
      },
    },
    {
      width: params.width ?? stock.width,
      depth: params.depth ?? stock.depth,
      height: params.height ?? stock.height,
      top: params.top ?? stock.top,
      overallDepth: params.overallDepth ?? stock.overallDepth,
      handle: params.handle ?? stock.handle,
      wheel: params.wheel ?? stock.wheel,
      mass: params.mass ?? stock.mass,
      wall: params.wall ?? WHEELIE_BUILD.wall,
      bar: params.bar ?? WHEELIE_BUILD.bar,
      axle: params.axle,
      wheelWidth: params.wheelWidth ?? WHEELIE_BUILD.wheelWidth,
      lidTravel: params.lidTravel ?? WHEELIE_BUILD.lidTravel,
    },
    (q) => {
      const {
        width,
        depth,
        height,
        top,
        overallDepth,
        handle,
        wheel,
        mass,
        wall,
        bar,
        axle,
        wheelWidth,
        lidTravel,
      } = q;
      const halfW = M.times(0.5, width);
      const front = M.times(0.5, depth);
      const back = M.times(-0.5, depth);
      const hub = M.times(0.5, wheel);
      const recess = M.plus(wheel, wall);
      const step = M.plus(back, recess);
      const axleZ = M.plus(back, hub);
      const thin = M.times(0.5, bar);
      const barY = M.less(height, thin);
      const barZ = M.plus(M.less(front, overallDepth), thin);
      const armLen = M.less(back, barZ);
      const armMidZ = M.times(0.5, M.plus(back, barZ));
      const lidH = M.less(top, height);
      const sideX = M.times(0.5, M.less(width, wall));
      const run = [
        { x: back, y: height },
        { x: back, y: recess },
        { x: step, y: recess },
        { x: step, y: 0 },
        { x: front, y: 0 },
        { x: front, y: height },
      ];
      const shellTurn = facing("+y", "+z");
      const wheelDress = dressOf(FITTING_DETAILS.bin, "wheel-left");

      const bodySolids: Record<string, IStandingBodies.Solid> = {
        body: {
          shape: {
            type: "extrusion",
            outer: run,
            wall: { thickness: wall, open: true },
            depth: M.less(width, M.times(2, wall)),
          },
          at: [0, 0, 0],
          turn: shellTurn,
          material: "plastic",
          color: colors.body,
          share: 4,
        },
        "side-left": {
          shape: { type: "extrusion", outer: run, depth: wall },
          at: [sideX, 0, 0],
          turn: shellTurn,
          material: "plastic",
          color: colors.body,
          share: 1.5,
        },
        "side-right": {
          shape: { type: "extrusion", outer: run, depth: wall },
          at: [M.times(-1, sideX), 0, 0],
          turn: shellTurn,
          material: "plastic",
          color: colors.body,
          share: 1.5,
        },
        axle: {
          shape: { type: "cylinder", radius: M.times(0.5, axle), height: width },
          at: [0, hub, axleZ],
          turn: facing("+x", "+y"),
          material: "steel",
          color: colors.wheel,
          share: 0.4,
        },
        handle: {
          shape: { type: "cylinder", radius: thin, height: handle },
          at: [0, barY, barZ],
          turn: facing("+x", "+y"),
          material: "plastic",
          color: colors.body,
          share: 0.25,
          drawing: dressOf(FITTING_DETAILS.bin, "handle"),
        },
      };

      const bodies: Record<string, IStandingBodies.IBody> = {
        body: {
          solids: bodySolids,
          sites: {
            face: padSite(
              [width, height],
              [0, M.times(0.5, height), front],
              facing("+z", "+x"),
            ),
            mouth: apertureSite(
              [M.less(width, M.times(2, wall)), M.less(depth, M.times(2, wall)), wall],
              [0, height, 0],
              facing("-z", "+x"),
            ),
            grip: gripSite(handle, thin, [0, barY, barZ], facing("-z", "+x")),
          },
        },
        lid: {
          solids: {
            lid: {
              shape: { type: "box", width, height: lidH, depth },
              at: [0, M.plus(height, M.times(0.5, lidH)), 0],
              material: "plastic",
              color: colors.body,
              share: 1.2,
              drawing: dressOf(FITTING_DETAILS.bin, "lid"),
            },
          },
        },
      };

      const joints: Record<string, IStandingBodies.IJoint> = {
        lid: {
          type: "hinge",
          parent: "body",
          child: "lid",
          at: [0, top, back],
          turn: facing("-x", "+z"),
          range: [0, lidTravel],
        },
      };

      const bands: Record<
        string,
        NonNullable<NonNullable<IStandingBodies["exports"]>["bands"]>[string]
      > = {};
      const wheelHalf = M.times(0.5, wheelWidth);

      for (const [side, sign] of [
        ["left", 1 as const],
        ["right", -1 as const],
      ] as const) {
        const armX = M.times(sign, M.less(M.times(0.5, handle), thin));
        const bracketX = M.times(sign, M.less(halfW, M.plus(wheelWidth, bar)));
        const bracketH = M.less(recess, hub);
        bodySolids[`bracket-${side}`] = {
          shape: { type: "box", width: bar, height: bracketH, depth: bar },
          at: [bracketX, M.plus(hub, M.times(0.5, bracketH)), axleZ],
          material: "plastic",
          color: colors.body,
          share: 0.1,
        };
        bodySolids[`arm-${side}`] = {
          shape: { type: "cylinder", radius: thin, height: armLen },
          at: [armX, barY, armMidZ],
          turn: facing("+z", "+x"),
          material: "plastic",
          color: colors.body,
          share: 0.1,
        };

        const wheelId = `wheel-${side}`;
        const wheelCenterX = M.times(sign, M.less(halfW, wheelHalf));
        bodies[wheelId] = {
          solids: {
            [wheelId]: {
              shape: { type: "cylinder", radius: hub, height: wheelWidth },
              at: [wheelCenterX, hub, axleZ],
              turn: facing("+x", "+z"),
              material: "rubber",
              color: colors.wheel,
              share: 0.8,
              drawing: wheelDress,
            },
          },
        };
        joints[wheelId] = {
          type: "hinge",
          parent: "body",
          child: wheelId,
          at: [wheelCenterX, hub, axleZ],
          turn: facing("+x", "+z"),
          range: "endless",
        };
        bands[wheelId] = {
          at: A.ref(wheelId, `joint/${wheelId}`),
          axis: { joint: wheelId },
          coaxialGap: 0.001,
          coaxialAngle: 0.5,
          radius: hub,
          interval: [M.times(-1, wheelHalf), wheelHalf],
          material: "rubber",
        };
      }

      return declareStandingBodies({
        base: "body",
        totalKg: mass,
        bodies,
        joints,
        exports: { bands },
      });
    },
  );
}

function declareDumpsterPart(
  params: IDeclareBinPartParams,
): IAutoMoviePartAssembly {
  const colors = { ...FIXTURE_COLORS.dumpster, ...params.colors };
  const modelKey =
    params.model === "2yd" || params.model === "3yd" ? params.model : "2yd";
  const stock = BIN_MODELS.dumpster[modelKey];

  type DDim =
    | "width"
    | "depth"
    | "height"
    | "top"
    | "baseDepth"
    | "mass"
    | "wall"
    | "waist"
    | "lidThickness"
    | "pocketWidth"
    | "pocketHeight"
    | "lidTravel";

  const units: Readonly<Record<DDim, typeof BIN_UNITS[DDim]>> = {
    width: BIN_UNITS.width,
    depth: BIN_UNITS.depth,
    height: BIN_UNITS.height,
    top: BIN_UNITS.top,
    baseDepth: BIN_UNITS.baseDepth,
    mass: BIN_UNITS.mass,
    wall: BIN_UNITS.wall,
    waist: BIN_UNITS.waist,
    lidThickness: BIN_UNITS.lidThickness,
    pocketWidth: BIN_UNITS.pocketWidth,
    pocketHeight: BIN_UNITS.pocketHeight,
    lidTravel: BIN_UNITS.lidTravel,
  };

  return declareDrawnPart<DDim>(
    {
      family: "bin",
      units,
      laws: {
        ...(params.waist === undefined
          ? {
              waist: {
                operator: "*",
                left: 0.5,
                right: {
                  operator: "-",
                  left: { dimension: "height" },
                  right: { dimension: "lidThickness" },
                },
              },
            }
          : {}),
      },
      limits: {
        width: authoredLimit("m", "Dumpster width."),
        depth: authoredLimit("m", "Dumpster lid depth."),
        height: authoredLimit("m", "Dumpster front height."),
        top: authoredLimit("m", "Dumpster back height."),
        baseDepth: authoredLimit("m", "Dumpster base depth."),
        mass: authoredLimit("kg", "Dumpster mass."),
        wall: authoredLimit("m", "Steel wall thickness."),
        waist: authoredLimit("m", "Dumpster waist height."),
        lidThickness: authoredLimit("m", "Lid thickness."),
        pocketWidth: authoredLimit("m", "Fork pocket width."),
        pocketHeight: authoredLimit("m", "Fork pocket height."),
        lidTravel: {
          ...authoredLimit("degrees", "Dumpster lid hinge travel."),
          maximum: 270,
        },
      },
      constraints: [
        {
          terms: { height: 1, lidThickness: -1, waist: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The body widens under its lid.",
        },
        {
          terms: { pocketWidth: 1, wall: -2 },
          minimum: 0,
          open: "minimum",
          reason: "A fork pocket is open between its two sides.",
        },
        {
          terms: { pocketHeight: 1, wall: -2 },
          minimum: 0,
          open: "minimum",
          reason: "A fork pocket is open between its top and its bottom.",
        },
      ],
    },
    {
      width: params.width ?? stock.width,
      depth: params.depth ?? stock.depth,
      height: params.height ?? stock.height,
      top: params.top ?? stock.top,
      baseDepth: params.baseDepth ?? stock.baseDepth,
      mass: params.mass ?? stock.mass,
      wall: params.wall ?? DUMPSTER_BUILD.wall,
      waist: params.waist,
      lidThickness: params.lidThickness ?? DUMPSTER_BUILD.lidThickness,
      pocketWidth: params.pocketWidth ?? DUMPSTER_BUILD.pocketWidth,
      pocketHeight: params.pocketHeight ?? DUMPSTER_BUILD.pocketHeight,
      lidTravel: params.lidTravel ?? DUMPSTER_BUILD.lidTravel,
    },
    (q) => {
      const {
        width: totalWidth,
        depth,
        height,
        top,
        baseDepth,
        mass,
        wall,
        waist,
        lidThickness,
        pocketWidth,
        pocketHeight,
        lidTravel,
      } = q;
      const bodyW = M.less(totalWidth, M.times(2, pocketWidth));
      const frontTop = M.less(height, lidThickness);
      const backTop = M.less(top, lidThickness);
      const front = M.times(0.5, depth);
      const back = M.times(-0.5, depth);
      const foot = M.plus(back, baseDepth);
      const sideX = M.times(0.5, M.less(bodyW, wall));
      const shellTurn = facing("+y", "+z");
      const run = [
        { x: back, y: backTop },
        { x: back, y: 0 },
        { x: foot, y: 0 },
        { x: foot, y: waist },
        { x: front, y: waist },
        { x: front, y: frontTop },
      ];
      const slopeRise = M.less(backTop, frontTop);
      const lidLen = M.root(M.plus(M.times(depth, depth), M.times(slopeRise, slopeRise)));
      const slopeDeg = M.arctangent(M.over(slopeRise, depth));
      const lidMidY = M.plus(M.times(0.5, M.plus(backTop, frontTop)), M.times(0.5, lidThickness));

      const pocketInnerW = M.less(pocketWidth, M.times(2, wall));
      const pocketInnerH = M.less(pocketHeight, M.times(2, wall));
      const pocketCenterX = M.plus(M.times(0.5, bodyW), M.times(0.5, pocketWidth));
      const pocketCenterY = M.plus(waist, M.times(0.5, pocketHeight));
      const pocketShape: IStandingBodies.ISolid["shape"] = {
        type: "extrusion",
        outer: rectangleOutline<string>(pocketWidth, pocketHeight),
        wall: { thickness: wall },
        depth,
      };

      return declareStandingBodies({
        base: "body",
        totalKg: mass,
        bodies: {
          body: {
            solids: {
              body: {
                shape: {
                  type: "extrusion",
                  outer: run,
                  wall: { thickness: wall, open: true },
                  depth: M.less(bodyW, M.times(2, wall)),
                },
                at: [0, 0, 0],
                turn: shellTurn,
                material: "steel",
                color: colors.body,
                share: 5,
              },
              "side-left": {
                shape: { type: "extrusion", outer: run, depth: wall },
                at: [sideX, 0, 0],
                turn: shellTurn,
                material: "steel",
                color: colors.body,
                share: 2,
              },
              "side-right": {
                shape: { type: "extrusion", outer: run, depth: wall },
                at: [M.times(-1, sideX), 0, 0],
                turn: shellTurn,
                material: "steel",
                color: colors.body,
                share: 2,
              },
              "pocket-left": {
                shape: pocketShape,
                at: [pocketCenterX, pocketCenterY, 0],
                material: "steel",
                color: colors.body,
                share: 0.8,
              },
              "pocket-right": {
                shape: pocketShape,
                at: [M.times(-1, pocketCenterX), pocketCenterY, 0],
                material: "steel",
                color: colors.body,
                share: 0.8,
              },
            },
            sites: {
              face: padSite(
                [bodyW, M.less(frontTop, waist)],
                [0, M.times(0.5, M.plus(waist, frontTop)), front],
                facing("+z", "+x"),
              ),
              mouth: apertureSite(
                [M.less(bodyW, M.times(2, wall)), M.less(depth, M.times(2, wall)), wall],
                [0, frontTop, 0],
                facing("-z", "+x"),
              ),
              "pocket-left": apertureSite(
                [pocketInnerW, pocketInnerH, depth],
                [pocketCenterX, pocketCenterY, 0],
              ),
              "pocket-right": apertureSite(
                [pocketInnerW, pocketInnerH, depth],
                [M.times(-1, pocketCenterX), pocketCenterY, 0],
              ),
            },
          },
          lid: {
            solids: {
              lid: {
                shape: {
                  type: "box",
                  width: bodyW,
                  height: lidThickness,
                  depth: lidLen,
                },
                at: [0, lidMidY, 0],
                turn: turnedFrame("x", slopeDeg),
                material: "plastic",
                color: colors.lid,
                share: 1.5,
                drawing: dressOf(FITTING_DETAILS.bin, "lid"),
              },
            },
          },
        },
        joints: {
          lid: {
            type: "hinge",
            parent: "body",
            child: "lid",
            at: [0, backTop, back],
            turn: facing("-x", "+z"),
            range: [0, lidTravel],
          },
        },
      });
    },
  );
}
