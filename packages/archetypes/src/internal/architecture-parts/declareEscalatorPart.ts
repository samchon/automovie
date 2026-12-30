import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import { AutoMovieArchetypeContact as Contact } from "../../primitives/AutoMovieArchetypeContact";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { MEASURE as M } from "../authored-measures/MEASURE";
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
  const drop = M.plus(M.times(2, turn), pitch);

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
      const side = M.times(0.5, width);
      const rail = M.plus(side, railOffset);
      const across = M.times(2, rail);
      const slope = [
        { radius: lowerRadius, turn: M.times(-1, q.incline) },
        { length: climb },
        { radius: upperRadius, turn: q.incline },
      ] as const;
      const ascentPieces = [{ length: flat }, ...slope, { length: flat }] as const;
      // Only the tread edge reaches the comb. The rail and skirt continue to it.
      const level = { length: M.less(flat, M.times(0.5, pitch)) };
      const courseTurn = facing("+x", "-y");
      const sheetDress = (name: string) => dressOf(FIXTURE_DETAILS.conveyance, name);

      const solids: Record<string, IStandingBodies.Solid> = {
        lowerLanding: {
          shape: { type: "box", width: across, height: plate, depth: landing },
          at: [0, M.times(-0.5, plate), M.times(-0.5, landing)],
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
          at: [0, M.less(M.times(-1, drop), M.times(0.5, skirt.thickness)), M.times(-1, landing)],
          turn: courseTurn,
          material: "steel",
          color: colors.skirts,
          share: 3,
        },
      };

      const sites: Record<string, IStandingBodies.ISite> = {
        lowerLanding: padSite([width, landing], [0, 0, M.times(-0.5, landing)]),
        lowerRun: padSite([width, flat], [0, 0, M.times(0.5, flat)]),
        lowerCurve: pointSite([0, 0, flat]),
      };

      // Skirts, balustrades and handrails follow the same ascent course on left (+X) and right (-X).
      for (const [sideName, sign] of [
        ["left", 1 as const],
        ["right", -1 as const],
      ] as const) {
        const railX = M.times(sign, rail);
        const panelX = M.times(sign, M.less(rail, M.times(0.5, balustrade.thickness)));
        const skirtX = M.times(sign, M.plus(side, M.plus(skirt.gap, M.times(0.5, skirt.thickness))));
        solids[`${sideName}Rail`] = {
          shape: {
            type: "extrusion",
            outer: [
              {
                center: { x: 0, y: 0 },
                radii: { x: M.times(0.5, railDiameter), y: M.times(0.5, railDiameter) },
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
              M.less(handrail, skirt.above),
              balustrade.thickness,
            ),
            course: { along: { pieces: ascentPieces } },
          },
          at: [panelX, M.times(0.5, M.plus(skirt.above, handrail)), 0],
          turn: courseTurn,
          material: "glass",
          color: colors.panels,
          opacity: balustrade.opacity,
          share: 0.8,
        };
        solids[`${sideName}Skirt`] = {
          shape: {
            type: "extrusion",
            outer: rectangleOutline<string>(M.plus(skirt.above, drop), skirt.thickness),
            course: { along: { pieces: ascentPieces } },
          },
          at: [skirtX, M.times(0.5, M.less(skirt.above, drop)), 0],
          turn: courseTurn,
          material: "steel",
          color: colors.skirts,
          share: 1.5,
        };
        sites[`${sideName}Handrail`] = gripSite(
          flat,
          M.times(0.5, railDiameter),
          [railX, handrail, M.times(0.5, flat)],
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
      const climbChain: IAutoMoviePartAssembly = A.assemble({
        base: "lowerArc",
        uses: {
          lowerArc: A.use(
            A.frame({
              base: {
                frame: { xyz: [0, M.times(-1, lowerRadius), 0], xyzw: [0, 0, 0, 1] },
                accepts: "base",
              },
              mid: {
                frame: {
                  type: "turns",
                  xyz: [0, 0, 0],
                  turns: [{ axis: "x", degrees: M.times(-1, q.halfIncline) }],
                },
                accepts: "support",
              },
              end: {
                frame: {
                  type: "turns",
                  xyz: [0, 0, 0],
                  turns: [{ axis: "x", degrees: M.times(-1, q.incline) }],
                },
                accepts: "support",
              },
            }),
          ),
          lowerBendPad: A.use(
            A.frame(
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
                lowerBend: Contact.of({
                  frame: IDENTITY_FRAME,
                  shape: { type: "pad", width, depth: M.times(2, q.lowerHalfChord) },
                }),
              },
            ),
          ),
          inclineRun: A.use(
            A.frame(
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
                  frame: { xyz: [0, 0, M.times(0.5, climb)], xyzw: [0, 0, 0, 1] },
                  accepts: "support",
                },
                inclineHead: { frame: inclineHeadFrame, accepts: "support" },
              },
              {
                inclineFoot: { frame: inclineLevelFrame, surface: { type: "point" } },
                incline: Contact.of({
                  frame: { xyz: [0, 0, M.times(0.5, climb)], xyzw: [0, 0, 0, 1] },
                  shape: { type: "pad", width, depth: climb },
                }),
                inclineHead: { frame: inclineHeadFrame, surface: { type: "point" } },
              },
            ),
          ),
          upperArc: A.use(
            A.frame({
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
          upperBendPad: A.use(
            A.frame(
              {
                base: {
                  frame: {
                    xyz: [0, M.times(-1, q.upperApothem), 0],
                    xyzw: [0, 0, 0, 1],
                  },
                  accepts: "base",
                },
                upperBend: { frame: IDENTITY_FRAME, accepts: "support" },
              },
              {
                upperBend: Contact.of({
                  frame: IDENTITY_FRAME,
                  shape: { type: "pad", width, depth: M.times(2, q.upperHalfChord) },
                }),
              },
            ),
          ),
          upperLevel: A.use(
            A.frame(
              {
                base: {
                  frame: { xyz: [0, M.times(-1, upperRadius), 0], xyzw: [0, 0, 0, 1] },
                  accepts: "base",
                },
                landingMount: {
                  frame: {
                    xyz: [0, M.times(-0.5, plate), M.plus(flat, M.times(0.5, landing))],
                    xyzw: [0, 0, 0, 1],
                  },
                  accepts: "support",
                },
                upperCurve: { frame: IDENTITY_FRAME, accepts: "support" },
                upperRun: {
                  frame: { xyz: [0, 0, M.times(0.5, flat)], xyzw: [0, 0, 0, 1] },
                  accepts: "support",
                },
                upperLanding: {
                  frame: { xyz: [0, 0, M.plus(flat, M.times(0.5, landing))], xyzw: [0, 0, 0, 1] },
                  accepts: "support",
                },
              },
              {
                upperCurve: { frame: IDENTITY_FRAME, surface: { type: "point" } },
                upperRun: Contact.of({
                  frame: { xyz: [0, 0, M.times(0.5, flat)], xyzw: [0, 0, 0, 1] },
                  shape: { type: "pad", width, depth: flat },
                }),
                upperLanding: Contact.of({
                  frame: { xyz: [0, 0, M.plus(flat, M.times(0.5, landing))], xyzw: [0, 0, 0, 1] },
                  shape: { type: "pad", width, depth: landing },
                }),
              },
            ),
          ),
          upperLandingSolid: A.use(
            A.leaf({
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
          lowerBendPad: A.fixed(A.ref("lowerArc", "mid"), A.ref("lowerBendPad", "base")),
          inclineRun: A.fixed(A.ref("lowerArc", "end"), A.ref("inclineRun", "base")),
          upperArc: A.fixed(A.ref("inclineRun", "end"), A.ref("upperArc", "base")),
          upperBendPad: A.fixed(A.ref("upperArc", "mid"), A.ref("upperBendPad", "base")),
          upperLevel: A.fixed(A.ref("upperArc", "end"), A.ref("upperLevel", "base")),
          upperLandingSolid: A.fixed(
            A.ref("upperLevel", "landingMount"),
            A.ref("upperLandingSolid", "origin"),
          ),
        },
        ports: {
          base: A.ref("lowerArc", "base"),
          lowerBend: A.ref("lowerBendPad", "lowerBend"),
          inclineFoot: A.ref("inclineRun", "inclineFoot"),
          incline: A.ref("inclineRun", "incline"),
          inclineHead: A.ref("inclineRun", "inclineHead"),
          upperBend: A.ref("upperBendPad", "upperBend"),
          upperCurve: A.ref("upperLevel", "upperCurve"),
          upperRun: A.ref("upperLevel", "upperRun"),
          upperLanding: A.ref("upperLevel", "upperLanding"),
        },
        sites: {
          lowerBend: A.ref("lowerBendPad", "lowerBend"),
          inclineFoot: A.ref("inclineRun", "inclineFoot"),
          incline: A.ref("inclineRun", "incline"),
          inclineHead: A.ref("inclineRun", "inclineHead"),
          upperBend: A.ref("upperBendPad", "upperBend"),
          upperCurve: A.ref("upperLevel", "upperCurve"),
          upperRun: A.ref("upperLevel", "upperRun"),
          upperLanding: A.ref("upperLevel", "upperLanding"),
        },
      });
      const climbExports = {
        lowerBend: A.ref("climbChain", "lowerBend"),
        inclineFoot: A.ref("climbChain", "inclineFoot"),
        incline: A.ref("climbChain", "incline"),
        inclineHead: A.ref("climbChain", "inclineHead"),
        upperBend: A.ref("climbChain", "upperBend"),
        upperCurve: A.ref("climbChain", "upperCurve"),
        upperRun: A.ref("climbChain", "upperRun"),
        upperLanding: A.ref("climbChain", "upperLanding"),
      };
      const band = declarePassengerBand({
        name: "step",
        start: M.times(0.5, pitch),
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
            { radius: upperRadius, turn: M.times(-1, q.incline) },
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
                center: { x: 0, y: M.times(0.5, pitch) },
                radii: { x: pitch, y: pitch },
                from: -90,
                to: M.plus(-90, q.incline),
              },
              { x: plate, y: M.times(0.5, pitch) },
              { x: 0, y: M.times(0.5, pitch) },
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
