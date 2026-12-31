import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import { AutoMovieArchetypeContact } from "../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { MEASURE } from "../authored-measures/MEASURE";
import { STOCK_ROUGHNESS } from "../authored-measures/STOCK_ROUGHNESS";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { ESCALATOR_BUILD } from "../passenger-conveyance/ESCALATOR_BUILD";
import { ESCALATOR_COLORS } from "../passenger-conveyance/ESCALATOR_COLORS";
import { escalatorDraw } from "../passenger-conveyance/escalatorDraw";
import { dressOf } from "../sport-parts/dressOf";
import type { IDeclareEscalatorPartParams } from "./IDeclareEscalatorPartParams";
import { declarePassengerBand } from "./declarePassengerBand";
import { gripSite } from "./gripSite";
import { padSite } from "./padSite";
import { pointSite } from "./pointSite";

type Dimension = AutoMovieArchetypeEscalator.Dimension;

const IDENTITY_FRAME = {
  xyz: [0, 0, 0] as const,
  xyzw: [0, 0, 0, 1] as const,
};

/**
 * Declare an escalator between two floors with lower/upper landings, stepped
 * band, skirts, balustrades, handrails, ground/curve sites and `run` channel.
 */
export function declareEscalatorPart(
  params: IDeclareEscalatorPartParams = {},
): IAutoMoviePartAssembly {
  const incline: number = params.incline ?? 30;
  const plate: number = params.plate ?? 0.05;
  const landing: number = params.landing ?? 1;
  const railOffset: number = params.railOffset ?? 0.1;
  const railDiameter: number = params.railDiameter ?? 0.08;
  const build: AutoMovieArchetypeEscalator.IBuild = {
    ...ESCALATOR_BUILD,
    ...params.build,
    skirt: { ...ESCALATOR_BUILD.skirt, ...params.build?.skirt },
    balustrade: { ...ESCALATOR_BUILD.balustrade, ...params.build?.balustrade },
  };
  const colors = { ...ESCALATOR_COLORS, ...params.colors };
  const { pitch, turn, skirt, balustrade } = build;
  const rise = params.rise ?? 4;
  const { transition } = params;
  const drop = MEASURE.plus(MEASURE.times(2, turn), pitch);

  return declareDrawnPart<Dimension>(
    escalatorDraw(incline, transition === undefined ? params.speed ?? 0.5 : undefined, pitch, skirt.above),
    {
      rise,
      width: params.width,
      handrail: params.handrail,
      mass: params.mass ?? 7500,
      ...(transition === undefined ? {} : {
        incline,
        ...transition,
      }),
    },
    (q) => {
      const { width, handrail, flat, upperRadius, lowerRadius, mass, tangentLength: climb } = q;
      const side = MEASURE.times(0.5, width);
      const rail = MEASURE.plus(side, railOffset);
      const across = MEASURE.times(2, rail);
      const slope = [
        { radius: lowerRadius, turn: MEASURE.times(-1, q.incline) },
        { length: climb },
        { radius: upperRadius, turn: q.incline },
      ] as const;
      const ascentPieces = [{ length: flat }, ...slope, { length: flat }] as const;
      // Only the tread edge reaches the comb. The rail and skirt continue to it.
      const level = { length: MEASURE.less(flat, MEASURE.times(0.5, pitch)) };
      const courseTurn = facing("+x", "-y");
      const sheetDress = (name: string) => dressOf(FIXTURE_DETAILS.conveyance, name);

      const solids: Record<string, IStandingBodies.Solid> = {
        lowerLanding: {
          shape: { type: "box", width: across, height: plate, depth: landing },
          at: [0, MEASURE.times(-0.5, plate), MEASURE.times(-0.5, landing)],
          material: "steel",
          color: colors.landings,
          share: 2,
          drawing: sheetDress("lowerLanding"),
        },
        soffit: {
          shape: {
            type: "extrusion",
            outer: rectangleOutline<string>(skirt.thickness, across),
            course: {
              along: {
                pieces: [{ length: landing }, ...ascentPieces, { length: landing }],
              },
            },
          },
          at: [0, MEASURE.less(MEASURE.times(-1, drop), MEASURE.times(0.5, skirt.thickness)), MEASURE.times(-1, landing)],
          turn: courseTurn,
          material: "steel",
          color: colors.skirts,
          share: 3,
        },
      };

      const sites: Record<string, IStandingBodies.ISite> = {
        lowerLanding: padSite([width, landing], [0, 0, MEASURE.times(-0.5, landing)]),
        lowerRun: padSite([width, flat], [0, 0, MEASURE.times(0.5, flat)]),
        lowerCurve: pointSite([0, 0, flat]),
      };

      // Skirts, balustrades and handrails follow the same ascent course on left (+X) and right (-X).
      for (const [sideName, sign] of [
        ["left", 1 as const],
        ["right", -1 as const],
      ] as const) {
        const railX = MEASURE.times(sign, rail);
        const panelX = MEASURE.times(sign, MEASURE.less(rail, MEASURE.times(0.5, balustrade.thickness)));
        const skirtX = MEASURE.times(sign, MEASURE.plus(side, MEASURE.plus(skirt.gap, MEASURE.times(0.5, skirt.thickness))));
        solids[`${sideName}Rail`] = {
          shape: {
            type: "extrusion",
            outer: [
              {
                center: { x: 0, y: 0 },
                radii: { x: MEASURE.times(0.5, railDiameter), y: MEASURE.times(0.5, railDiameter) },
                from: 0,
                to: 360,
              },
            ],
            course: { along: { pieces: ascentPieces } },
          },
          at: [railX, handrail, 0],
          turn: courseTurn,
          material: "rubber",
          color: colors.rails,
          share: 1,
        };
        solids[`${sideName}Panel`] = {
          shape: {
            type: "extrusion",
            outer: rectangleOutline<string>(
              MEASURE.less(handrail, skirt.above),
              balustrade.thickness,
            ),
            course: { along: { pieces: ascentPieces } },
          },
          at: [panelX, MEASURE.times(0.5, MEASURE.plus(skirt.above, handrail)), 0],
          turn: courseTurn,
          material: "glass",
          color: colors.panels,
          opacity: balustrade.opacity,
          share: 0.8,
        };
        solids[`${sideName}Skirt`] = {
          shape: {
            type: "extrusion",
            outer: rectangleOutline<string>(MEASURE.plus(skirt.above, drop), skirt.thickness),
            course: { along: { pieces: ascentPieces } },
          },
          at: [skirtX, MEASURE.times(0.5, MEASURE.less(skirt.above, drop)), 0],
          turn: courseTurn,
          material: "steel",
          color: colors.skirts,
          share: 1.5,
        };
        sites[`${sideName}Handrail`] = gripSite(
          flat,
          MEASURE.times(0.5, railDiameter),
          [railX, handrail, MEASURE.times(0.5, flat)],
          facing("+y", "+z"),
        );
      }

      // Chain the transition arcs and incline by declared frame turns to place the upper landing and climb sites.
      const inclineLevelFrame = {
        type: "turns" as const,
        xyz: [0, 0, 0] as const,
        turns: [{ axis: "x" as const, degrees: q.incline }],
      };
      const inclineHeadFrame = {
        type: "turns" as const,
        xyz: [0, 0, climb] as const,
        turns: [{ axis: "x" as const, degrees: q.incline }],
      };
      const upperLandingDress = sheetDress("upperLanding");
      const climbChain: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
        base: "lowerArc",
        uses: {
          lowerArc: AutoMovieArchetypePart.use(
            AutoMovieArchetypePart.frame({
              base: {
                frame: { xyz: [0, MEASURE.times(-1, lowerRadius), 0], xyzw: [0, 0, 0, 1] },
                accepts: "base",
              },
              mid: {
                frame: {
                  type: "turns",
                  xyz: [0, 0, 0],
                  turns: [{ axis: "x", degrees: MEASURE.times(-1, q.halfIncline) }],
                },
                accepts: "support",
              },
              end: {
                frame: {
                  type: "turns",
                  xyz: [0, 0, 0],
                  turns: [{ axis: "x", degrees: MEASURE.times(-1, q.incline) }],
                },
                accepts: "support",
              },
            }),
          ),
          lowerBendPad: AutoMovieArchetypePart.use(
            AutoMovieArchetypePart.frame(
              {
                base: {
                  frame: {
                    xyz: [0, q.lowerApothem, 0],
                    xyzw: [0, 0, 0, 1],
                  },
                  accepts: "base",
                },
                lowerBend: { frame: IDENTITY_FRAME, accepts: "support" },
              },
              {
                lowerBend: AutoMovieArchetypeContact.of({
                  frame: IDENTITY_FRAME,
                  shape: { type: "pad", width, depth: MEASURE.times(2, q.lowerHalfChord) },
                }),
              },
            ),
          ),
          inclineRun: AutoMovieArchetypePart.use(
            AutoMovieArchetypePart.frame(
              {
                base: {
                  frame: { xyz: [0, lowerRadius, 0], xyzw: [0, 0, 0, 1] },
                  accepts: "base",
                },
                end: {
                  frame: { xyz: [0, 0, climb], xyzw: [0, 0, 0, 1] },
                  accepts: "support",
                },
                inclineFoot: { frame: inclineLevelFrame, accepts: "support" },
                incline: {
                  frame: { xyz: [0, 0, MEASURE.times(0.5, climb)], xyzw: [0, 0, 0, 1] },
                  accepts: "support",
                },
                inclineHead: { frame: inclineHeadFrame, accepts: "support" },
              },
              {
                inclineFoot: { frame: inclineLevelFrame, surface: { type: "point" } },
                incline: AutoMovieArchetypeContact.of({
                  frame: { xyz: [0, 0, MEASURE.times(0.5, climb)], xyzw: [0, 0, 0, 1] },
                  shape: { type: "pad", width, depth: climb },
                }),
                inclineHead: { frame: inclineHeadFrame, surface: { type: "point" } },
              },
            ),
          ),
          upperArc: AutoMovieArchetypePart.use(
            AutoMovieArchetypePart.frame({
              base: {
                frame: { xyz: [0, upperRadius, 0], xyzw: [0, 0, 0, 1] },
                accepts: "base",
              },
              mid: {
                frame: {
                  type: "turns",
                  xyz: [0, 0, 0],
                  turns: [{ axis: "x", degrees: q.halfIncline }],
                },
                accepts: "support",
              },
              end: {
                frame: {
                  type: "turns",
                  xyz: [0, 0, 0],
                  turns: [{ axis: "x", degrees: q.incline }],
                },
                accepts: "support",
              },
            }),
          ),
          upperBendPad: AutoMovieArchetypePart.use(
            AutoMovieArchetypePart.frame(
              {
                base: {
                  frame: {
                    xyz: [0, MEASURE.times(-1, q.upperApothem), 0],
                    xyzw: [0, 0, 0, 1],
                  },
                  accepts: "base",
                },
                upperBend: { frame: IDENTITY_FRAME, accepts: "support" },
              },
              {
                upperBend: AutoMovieArchetypeContact.of({
                  frame: IDENTITY_FRAME,
                  shape: { type: "pad", width, depth: MEASURE.times(2, q.upperHalfChord) },
                }),
              },
            ),
          ),
          upperLevel: AutoMovieArchetypePart.use(
            AutoMovieArchetypePart.frame(
              {
                base: {
                  frame: { xyz: [0, MEASURE.times(-1, upperRadius), 0], xyzw: [0, 0, 0, 1] },
                  accepts: "base",
                },
                landingMount: {
                  frame: {
                    xyz: [0, MEASURE.times(-0.5, plate), MEASURE.plus(flat, MEASURE.times(0.5, landing))],
                    xyzw: [0, 0, 0, 1],
                  },
                  accepts: "support",
                },
                upperCurve: { frame: IDENTITY_FRAME, accepts: "support" },
                upperRun: {
                  frame: { xyz: [0, 0, MEASURE.times(0.5, flat)], xyzw: [0, 0, 0, 1] },
                  accepts: "support",
                },
                upperLanding: {
                  frame: { xyz: [0, 0, MEASURE.plus(flat, MEASURE.times(0.5, landing))], xyzw: [0, 0, 0, 1] },
                  accepts: "support",
                },
              },
              {
                upperCurve: { frame: IDENTITY_FRAME, surface: { type: "point" } },
                upperRun: AutoMovieArchetypeContact.of({
                  frame: { xyz: [0, 0, MEASURE.times(0.5, flat)], xyzw: [0, 0, 0, 1] },
                  shape: { type: "pad", width, depth: flat },
                }),
                upperLanding: AutoMovieArchetypeContact.of({
                  frame: { xyz: [0, 0, MEASURE.plus(flat, MEASURE.times(0.5, landing))], xyzw: [0, 0, 0, 1] },
                  shape: { type: "pad", width, depth: landing },
                }),
              },
            ),
          ),
          upperLandingSolid: AutoMovieArchetypePart.use(
            AutoMovieArchetypePart.leaf({
              element: {
                shape: { type: "box", width: across, height: plate, depth: landing },
                material: "steel",
                color: colors.landings,
                roughness: STOCK_ROUGHNESS,
                weight: { type: "allocated", share: 2 },
              },
              ports: { origin: { frame: IDENTITY_FRAME, accepts: "base" } },
              ...(upperLandingDress !== undefined ? { drawing: upperLandingDress } : {}),
            }),
          ),
        },
        joins: {
          lowerBendPad: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("lowerArc", "mid"), AutoMovieArchetypePart.ref("lowerBendPad", "base")),
          inclineRun: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("lowerArc", "end"), AutoMovieArchetypePart.ref("inclineRun", "base")),
          upperArc: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("inclineRun", "end"), AutoMovieArchetypePart.ref("upperArc", "base")),
          upperBendPad: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("upperArc", "mid"), AutoMovieArchetypePart.ref("upperBendPad", "base")),
          upperLevel: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("upperArc", "end"), AutoMovieArchetypePart.ref("upperLevel", "base")),
          upperLandingSolid: AutoMovieArchetypePart.fixed(
            AutoMovieArchetypePart.ref("upperLevel", "landingMount"),
            AutoMovieArchetypePart.ref("upperLandingSolid", "origin"),
          ),
        },
        ports: {
          base: AutoMovieArchetypePart.ref("lowerArc", "base"),
          lowerBend: AutoMovieArchetypePart.ref("lowerBendPad", "lowerBend"),
          inclineFoot: AutoMovieArchetypePart.ref("inclineRun", "inclineFoot"),
          incline: AutoMovieArchetypePart.ref("inclineRun", "incline"),
          inclineHead: AutoMovieArchetypePart.ref("inclineRun", "inclineHead"),
          upperBend: AutoMovieArchetypePart.ref("upperBendPad", "upperBend"),
          upperCurve: AutoMovieArchetypePart.ref("upperLevel", "upperCurve"),
          upperRun: AutoMovieArchetypePart.ref("upperLevel", "upperRun"),
          upperLanding: AutoMovieArchetypePart.ref("upperLevel", "upperLanding"),
        },
        sites: {
          lowerBend: AutoMovieArchetypePart.ref("lowerBendPad", "lowerBend"),
          inclineFoot: AutoMovieArchetypePart.ref("inclineRun", "inclineFoot"),
          incline: AutoMovieArchetypePart.ref("inclineRun", "incline"),
          inclineHead: AutoMovieArchetypePart.ref("inclineRun", "inclineHead"),
          upperBend: AutoMovieArchetypePart.ref("upperBendPad", "upperBend"),
          upperCurve: AutoMovieArchetypePart.ref("upperLevel", "upperCurve"),
          upperRun: AutoMovieArchetypePart.ref("upperLevel", "upperRun"),
          upperLanding: AutoMovieArchetypePart.ref("upperLevel", "upperLanding"),
        },
      });
      const climbExports = {
        lowerBend: AutoMovieArchetypePart.ref("climbChain", "lowerBend"),
        inclineFoot: AutoMovieArchetypePart.ref("climbChain", "inclineFoot"),
        incline: AutoMovieArchetypePart.ref("climbChain", "incline"),
        inclineHead: AutoMovieArchetypePart.ref("climbChain", "inclineHead"),
        upperBend: AutoMovieArchetypePart.ref("climbChain", "upperBend"),
        upperCurve: AutoMovieArchetypePart.ref("climbChain", "upperCurve"),
        upperRun: AutoMovieArchetypePart.ref("climbChain", "upperRun"),
        upperLanding: AutoMovieArchetypePart.ref("climbChain", "upperLanding"),
      };
      const band = declarePassengerBand({
        name: "step",
        start: MEASURE.times(0.5, pitch),
        pitch,
        width,
        rail,
        handrail,
        railDiameter,
        shape: {
          type: "path",
          closed: true,
          turns: false,
          pieces: [
            level,
            ...slope,
            level,
            { radius: turn, turn: 180 },
            level,
            { radius: upperRadius, turn: MEASURE.times(-1, q.incline) },
            { length: climb },
            { radius: lowerRadius, turn: q.incline },
            level,
            { radius: turn, turn: 180 },
          ],
        },
        solid: {
          // The round riser lets the next step level out against it at a bend.
          shape: {
            type: "extrusion",
            outer: [
              {
                center: { x: 0, y: MEASURE.times(0.5, pitch) },
                radii: { x: pitch, y: pitch },
                from: -90,
                to: MEASURE.plus(-90, q.incline),
              },
              { x: plate, y: MEASURE.times(0.5, pitch) },
              { x: 0, y: MEASURE.times(0.5, pitch) },
            ],
            depth: width,
          },
          turn: facing("+z", "+x"),
          material: "steel",
          color: colors.steps,
          share: 0.4,
        },
      });

      return declareStandingBodies({
        base: "truss",
        totalKg: mass,
        bodies: {
          truss: {
            solids,
            sites,
          },
        },
        mounts: {
          ...band.mounts,
          climbChain: { body: "truss", part: climbChain, at: [0, 0, flat] },
        },
        exports: {
          ports: { ...band.exports?.ports, ...climbExports },
          sites: { ...band.exports?.sites, ...climbExports },
          controls: band.exports?.controls,
        },
      });
    },
  );
}
