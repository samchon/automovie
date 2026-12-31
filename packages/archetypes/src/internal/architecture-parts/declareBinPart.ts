import type { AutoMovieModelUnit, IAutoMoviePartAssembly } from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { MEASURE } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { BIN_UNITS } from "../mounted-fixtures/BIN_UNITS";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressOf } from "../sport-parts/dressOf";
import { BIN_MODELS } from "../street-fixtures/BIN_MODELS";
import type { IDeclareBinPartParams } from "./IDeclareBinPartParams";
import { apertureSite } from "./apertureSite";
import { gripSite } from "./gripSite";
import { padSite } from "./padSite";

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
  const modelOptions = Object.fromEntries(
    Object.entries(BIN_MODELS.wheelieBin).map(([name, figures]) => [name, { figures }]),
  );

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
      choices: {
        model: {
          value: params.model ?? "240L",
          options: modelOptions,
        },
      },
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
      width: params.width,
      depth: params.depth,
      height: params.height,
      top: params.top,
      overallDepth: params.overallDepth,
      handle: params.handle,
      wheel: params.wheel,
      mass: params.mass,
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
      const halfW = MEASURE.times(0.5, width);
      const front = MEASURE.times(0.5, depth);
      const back = MEASURE.times(-0.5, depth);
      const hub = MEASURE.times(0.5, wheel);
      const recess = MEASURE.plus(wheel, wall);
      const step = MEASURE.plus(back, recess);
      const axleZ = MEASURE.plus(back, hub);
      const thin = MEASURE.times(0.5, bar);
      const barY = MEASURE.less(height, thin);
      const barZ = MEASURE.plus(MEASURE.less(front, overallDepth), thin);
      const armLen = MEASURE.less(back, barZ);
      const armMidZ = MEASURE.times(0.5, MEASURE.plus(back, barZ));
      const lidH = MEASURE.less(top, height);
      const sideX = MEASURE.times(0.5, MEASURE.less(width, wall));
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
            depth: MEASURE.less(width, MEASURE.times(2, wall)),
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
          at: [MEASURE.times(-1, sideX), 0, 0],
          turn: shellTurn,
          material: "plastic",
          color: colors.body,
          share: 1.5,
        },
        axle: {
          shape: { type: "cylinder", radius: MEASURE.times(0.5, axle), height: width },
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
              [0, MEASURE.times(0.5, height), front],
              facing("+z", "+x"),
            ),
            mouth: apertureSite(
              [MEASURE.less(width, MEASURE.times(2, wall)), MEASURE.less(depth, MEASURE.times(2, wall)), wall],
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
              at: [0, MEASURE.plus(height, MEASURE.times(0.5, lidH)), 0],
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
      const wheelHalf = MEASURE.times(0.5, wheelWidth);

      for (const [side, sign] of [
        ["left", 1 as const],
        ["right", -1 as const],
      ] as const) {
        const armX = MEASURE.times(sign, MEASURE.less(MEASURE.times(0.5, handle), thin));
        const bracketX = MEASURE.times(sign, MEASURE.less(halfW, MEASURE.plus(wheelWidth, bar)));
        const bracketH = MEASURE.less(recess, hub);
        bodySolids[`bracket-${side}`] = {
          shape: { type: "box", width: bar, height: bracketH, depth: bar },
          at: [bracketX, MEASURE.plus(hub, MEASURE.times(0.5, bracketH)), axleZ],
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
        const wheelCenterX = MEASURE.times(sign, MEASURE.less(halfW, wheelHalf));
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
          at: AutoMovieArchetypePart.ref(wheelId, `joint/${wheelId}`),
          axis: { joint: wheelId },
          coaxialGap: 0,
          coaxialAngle: 0,
          radius: hub,
          interval: [MEASURE.times(-1, wheelHalf), wheelHalf],
          material: "rubber",
        };
      }

      return declareStandingBodies({
        base: "body",
        rig: { symmetries: sidesAlike([["wheel-left", "wheel-right"]]) },
        totalKg: mass,
        bodies,
        joints,
        exports: { bands },
      }, { leaves: ["lid"] });
    },
  );
}

function declareDumpsterPart(
  params: IDeclareBinPartParams,
): IAutoMoviePartAssembly {
  const colors = { ...FIXTURE_COLORS.dumpster, ...params.colors };
  const modelOptions = Object.fromEntries(
    Object.entries(BIN_MODELS.dumpster).map(([name, figures]) => [name, { figures }]),
  );

  type DDim =
    | "lidRise"
    | "lidLength"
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

  const units: Readonly<Record<DDim, AutoMovieModelUnit>> = {
    lidRise: "m",
    lidLength: "m",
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
      choices: {
        model: {
          value: params.model ?? "2yd",
          options: modelOptions,
        },
      },
      laws: {
        lidRise: { operator: "-", left: { dimension: "top" }, right: { dimension: "height" } },
        lidLength: { type: "distance", offsets: ["depth", "lidRise"] },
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
      width: params.width,
      depth: params.depth,
      height: params.height,
      top: params.top,
      baseDepth: params.baseDepth,
      mass: params.mass,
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
      const bodyW = MEASURE.less(totalWidth, MEASURE.times(2, pocketWidth));
      const frontTop = MEASURE.less(height, lidThickness);
      const backTop = MEASURE.less(top, lidThickness);
      const front = MEASURE.times(0.5, depth);
      const back = MEASURE.times(-0.5, depth);
      const foot = MEASURE.plus(back, baseDepth);
      const sideX = MEASURE.times(0.5, MEASURE.less(bodyW, wall));
      const shellTurn = facing("+y", "+z");
      const run = [
        { x: back, y: backTop },
        { x: back, y: 0 },
        { x: foot, y: 0 },
        { x: foot, y: waist },
        { x: front, y: waist },
        { x: front, y: frontTop },
      ];
      const lidMidY = MEASURE.plus(MEASURE.times(0.5, MEASURE.plus(backTop, frontTop)), MEASURE.times(0.5, lidThickness));

      const pocketInnerW = MEASURE.less(pocketWidth, MEASURE.times(2, wall));
      const pocketInnerH = MEASURE.less(pocketHeight, MEASURE.times(2, wall));
      const pocketCenterX = MEASURE.plus(MEASURE.times(0.5, bodyW), MEASURE.times(0.5, pocketWidth));
      const pocketCenterY = MEASURE.plus(waist, MEASURE.times(0.5, pocketHeight));
      const pocketShape: IStandingBodies.ISolid["shape"] = {
        type: "extrusion",
        outer: rectangleOutline<string>(pocketWidth, pocketHeight),
        wall: { thickness: wall },
        depth,
      };

      return declareStandingBodies({
        base: "body",
        rig: { symmetries: sidesAlike([["pocket-left", "pocket-right"]]) },
        totalKg: mass,
        bodies: {
          body: {
            solids: {
              body: {
                shape: {
                  type: "extrusion",
                  outer: run,
                  wall: { thickness: wall, open: true },
                  depth: MEASURE.less(bodyW, MEASURE.times(2, wall)),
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
                at: [MEASURE.times(-1, sideX), 0, 0],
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
                at: [MEASURE.times(-1, pocketCenterX), pocketCenterY, 0],
                material: "steel",
                color: colors.body,
                share: 0.8,
              },
            },
            sites: {
              face: padSite(
                [bodyW, MEASURE.less(frontTop, waist)],
                [0, MEASURE.times(0.5, MEASURE.plus(waist, frontTop)), front],
                facing("+z", "+x"),
              ),
              mouth: apertureSite(
                [MEASURE.less(bodyW, MEASURE.times(2, wall)), MEASURE.less(depth, MEASURE.times(2, wall)), wall],
                [0, frontTop, 0],
                facing("-z", "+x"),
              ),
              "pocket-left": apertureSite(
                [pocketInnerW, pocketInnerH, depth],
                [pocketCenterX, pocketCenterY, 0],
              ),
              "pocket-right": apertureSite(
                [pocketInnerW, pocketInnerH, depth],
                [MEASURE.times(-1, pocketCenterX), pocketCenterY, 0],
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
                  depth: q.lidLength,
                },
                at: [0, lidMidY, 0],
                turn: { out: [0, depth, q.lidRise] },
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
      }, { leaves: ["lid"] });
    },
  );
}
