import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { countLimit } from "../authored-measures/countLimit";
import { difference } from "../authored-measures/difference";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { turnedFrame } from "../part-templates/turnedFrame";
import { ESCALATOR_BANDS } from "../passenger-conveyance/ESCALATOR_BANDS";
import { ESCALATOR_BUILD } from "../passenger-conveyance/ESCALATOR_BUILD";
import { ESCALATOR_COLORS } from "../passenger-conveyance/ESCALATOR_COLORS";
import { ESCALATOR_TRANSITIONS as runs } from "../passenger-conveyance/ESCALATOR_TRANSITIONS";
import { ESCALATOR_UNITS } from "../passenger-conveyance/ESCALATOR_UNITS";
import { dressOf } from "../sport-parts/dressOf";
import type { IDeclareEscalatorPartParams } from "./IDeclareEscalatorPartParams";
import { declarePassengerBand } from "./declarePassengerBand";
import { gripSite } from "./gripSite";
import { padSite } from "./padSite";
import { pointSite } from "./pointSite";

type Dimension = AutoMovieArchetypeEscalator.Dimension;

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
  const speed = params.speed ?? 0.5;
  const trans = params.transition ?? (speed !== 0.5
    ? runs[speed]
    : typeof rise === "number" && rise > runs.threshold ? runs.high : runs.low);
  const bound = params.transition === undefined && speed === 0.5 && typeof rise !== "number";
  const drop: number = 2 * turn + pitch;
  const sinInc = M.sine(incline);
  const cosInc = M.cosine(incline);
  const halfSinInc = M.sine(incline / 2);
  const fallen = difference<never>({ function: "cos", of: incline }, 1);

  return declareDrawnPart<Dimension>(
    {
      family: "escalator",
      units: ESCALATOR_UNITS,
      ...(bound ? {
        laws: {
          level: {
            source: "KONE planning guide 5.7, horizontal steps at 0.5 m/s",
            inputs: [{ dimension: "rise", unit: "m" }],
            value: {
              operator: "+",
              left: runs.low.level,
              right: { operator: ">", left: { dimension: "rise" }, right: runs.threshold },
            },
            unit: "",
          },
          flat: {
            source: "Horizontal run of the level treads at the declared pitch",
            inputs: [{ dimension: "level", unit: "" }],
            value: { operator: "*", left: { dimension: "level" }, right: pitch },
            unit: "m",
          },
        },
      } : {}),
      bands: {
        width: ESCALATOR_BANDS.width,
        handrail: ESCALATOR_BANDS.handrail,
      },
      limits: {
        rise: authoredLimit("m", "The upper floor lies above the lower one."),
        incline: {
          ...authoredLimit("degrees", "The steps rise from level to less than upright."),
          maximum: 90,
          open: "both",
        },
        level: countLimit(1, "At least one level step lies before each comb."),
        flat: authoredLimit("m", "The level steps have a run."),
        upperRadius: authoredLimit("m", "The upper transition has a radius."),
        lowerRadius: authoredLimit("m", "The lower transition has a radius."),
        mass: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "kg",
          source: "Installed escalator mass.",
        },
      },
      constraints: [
        {
          terms: { rise: 1, upperRadius: fallen, lowerRadius: fallen },
          minimum: 0,
          reason: "The two transitions leave an incline between them.",
        },
        {
          terms: { handrail: 1 },
          minimum: skirt.above,
          open: "minimum",
          reason: "The handrail runs above the deck beside the steps.",
        },
      ],
    },
    {
      rise,
      width: params.width,
      handrail: params.handrail,
      mass: params.mass ?? 7500,
      incline,
      level: bound ? undefined : trans.level,
      flat: bound ? undefined : trans.level * pitch,
      upperRadius: trans.upperRadius,
      lowerRadius: trans.lowerRadius,
    },
    (q) => {
      const { rise, width, handrail, flat, upperRadius, lowerRadius, mass } = q;
      const side = M.times(0.5, width);
      const rail = M.plus(side, railOffset);
      const across = M.times(2, rail);
      const oneMinusCos = M.less(1, cosInc);
      const climbLiftLower = M.times(oneMinusCos, lowerRadius);
      const climbAlongLower = M.times(sinInc, lowerRadius);
      const climbLiftUpper = M.times(oneMinusCos, upperRadius);
      const climbAlongUpper = M.times(sinInc, upperRadius);
      const climb = M.times(
        M.over(1, sinInc),
        M.less(rise, M.plus(climbLiftLower, climbLiftUpper)),
      );
      const inclineFootZ = M.plus(flat, climbAlongLower);
      const inclineHeadZ = M.plus(inclineFootZ, M.times(cosInc, climb));
      const headZ = M.plus(inclineHeadZ, climbAlongUpper);
      const endZ = M.plus(headZ, flat);

      const sheetDress = (name: string) => dressOf(FIXTURE_DETAILS.conveyance, name);
      const railDress = dressOf(FIXTURE_DETAILS.conveyance, "leftlowerRail");

      const waypoints: readonly (readonly [PartMeasure, PartMeasure])[] = [
        [0, 0],
        [0, flat],
        [climbLiftLower, inclineFootZ],
        [M.less(rise, climbLiftUpper), inclineHeadZ],
        [rise, headZ],
        [rise, endZ],
      ];

      const solids: Record<string, IStandingBodies.Solid> = {
        lowerLanding: {
          shape: { type: "box", width: across, height: plate, depth: landing },
          at: [0, -plate / 2, -landing / 2],
          material: "steel",
          color: colors.landings,
          share: 2,
          drawing: sheetDress("lowerLanding"),
        },
        upperLanding: {
          shape: { type: "box", width: across, height: plate, depth: landing },
          at: [0, M.less(rise, plate / 2), M.plus(endZ, landing / 2)],
          material: "steel",
          color: colors.landings,
          share: 2,
          drawing: sheetDress("upperLanding"),
        },
        soffit: {
          shape: {
            type: "path",
            points: [
              { x: 0, y: -(drop + skirt.thickness / 2), z: -landing },
              ...waypoints.map(([y, z]) => ({
                x: 0,
                y: M.less(y, drop + skirt.thickness / 2),
                z,
              })),
              { x: 0, y: M.less(rise, drop + skirt.thickness / 2), z: M.plus(endZ, landing) },
            ],
            section: {
              width: across,
              thickness: skirt.thickness,
              across: { x: 1, y: 0, z: 0 },
            },
          },
          material: "steel",
          color: colors.skirts,
          share: 3,
        },
      };

      const sites: Record<string, IStandingBodies.ISite> = {
        lowerLanding: padSite([width, landing], [0, 0, -landing / 2]),
        upperLanding: padSite([width, landing], [0, rise, M.plus(endZ, landing / 2)]),
        lowerRun: padSite([width, flat], [0, 0, M.times(0.5, flat)]),
        lowerBend: padSite(
          [width, M.times(M.times(2, halfSinInc), lowerRadius)],
          [0, M.times(0.5, climbLiftLower), M.plus(flat, M.times(0.5, climbAlongLower))],
          turnedFrame("x", -incline / 2),
        ),
        incline: padSite(
          [width, climb],
          [
            0,
            M.plus(climbLiftLower, M.times(M.times(0.5, sinInc), climb)),
            M.plus(inclineFootZ, M.times(M.times(0.5, cosInc), climb)),
          ],
          turnedFrame("x", -incline),
        ),
        upperBend: padSite(
          [width, M.times(M.times(2, halfSinInc), upperRadius)],
          [
            0,
            M.less(rise, M.times(0.5, climbLiftUpper)),
            M.less(headZ, M.times(0.5, climbAlongUpper)),
          ],
          turnedFrame("x", -incline / 2),
        ),
        upperRun: padSite([width, flat], [0, rise, M.plus(headZ, M.times(0.5, flat))]),
        lowerCurve: pointSite([0, 0, flat]),
        inclineFoot: pointSite([0, climbLiftLower, inclineFootZ]),
        inclineHead: pointSite([0, M.less(rise, climbLiftUpper), inclineHeadZ]),
        upperCurve: pointSite([0, rise, headZ]),
      };

      // Skirts, balustrades, decks, and handrails on left (+X) and right (-X).
      for (const [sideName, sign] of [
        ["left", 1 as const],
        ["right", -1 as const],
      ] as const) {
        const railX = M.times(sign, rail);
        const panelX = M.times(sign, M.less(rail, balustrade.thickness / 2));
        const skirtX = M.times(sign, M.plus(side, skirt.gap + skirt.thickness / 2));
        for (let k = 0; k < waypoints.length - 1; k += 1) {
          const [y0, z0] = waypoints[k]!;
          const [y1, z1] = waypoints[k + 1]!;
          solids[`${sideName}Rail${k}`] = {
            shape: {
              type: "strut",
              radius: railDiameter / 2,
              from: { part: null, offset: { x: railX, y: M.plus(y0, handrail), z: z0 } },
              to: { part: null, offset: { x: railX, y: M.plus(y1, handrail), z: z1 } },
            },
            material: "rubber",
            color: colors.rails,
            share: 0.2,
            drawing: railDress,
          };
        }
        solids[`${sideName}Panel`] = {
          shape: {
            type: "path",
            points: waypoints.map(([y, z]) => ({
              x: panelX,
              y: M.plus(y, M.times(0.5, M.plus(skirt.above, handrail))),
              z,
            })),
            section: {
              width: balustrade.thickness,
              thickness: M.less(handrail, skirt.above),
              across: { x: 1, y: 0, z: 0 },
            },
          },
          material: "glass",
          color: colors.panels,
          share: 0.8,
        };
        solids[`${sideName}Skirt`] = {
          shape: {
            type: "path",
            points: waypoints.map(([y, z]) => ({
              x: skirtX,
              y: M.plus(y, (skirt.above - drop) / 2),
              z,
            })),
            section: {
              width: skirt.thickness,
              thickness: skirt.above + drop,
              across: { x: 1, y: 0, z: 0 },
            },
          },
          material: "steel",
          color: colors.skirts,
          share: 1.5,
        };
        sites[`${sideName}Handrail`] = gripSite(
          flat,
          railDiameter / 2,
          [railX, handrail, M.times(0.5, flat)],
          facing("+y", "+z"),
        );
      }

      return declareStandingBodies({
        base: "truss",
        totalKg: mass,
        bodies: {
          truss: {
            solids,
            sites,
          },
        },
        ...declarePassengerBand({
          name: "step", pitch, width, rail, handrail, railDiameter,
          shape: {
            type: "path", closed: true, turns: false,
            pieces: [
              { length: flat },
              { radius: lowerRadius, turn: -incline },
              { length: climb },
              { radius: upperRadius, turn: incline },
              { length: flat },
              { radius: turn, turn: 180 },
              { length: flat },
              { radius: upperRadius, turn: -incline },
              { length: climb },
              { radius: lowerRadius, turn: incline },
              { length: flat },
              { radius: turn, turn: 180 },
            ],
          },
          solid: {
            // The round riser lets the next step level out against it at a bend.
            shape: {
              type: "convex",
              points: [M.times(-1, side), side].flatMap((y) => [
                ...[0, 0.25, 0.5, 0.75, 1].map((share) => ({
                  x: M.times(pitch, M.sine(share * incline)),
                  y,
                  z: M.times(pitch, M.less(0.5, M.cosine(share * incline))),
                })),
                { x: 0, y, z: pitch / 2 },
                { x: plate, y, z: pitch / 2 },
              ]),
            },
            material: "steel", color: colors.steps, share: 0.4,
          },
        }),
      });
    },
  );
}
