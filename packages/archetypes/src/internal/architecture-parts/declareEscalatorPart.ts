import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { countLimit } from "../authored-measures/countLimit";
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
import { ESCALATOR_UNITS } from "../passenger-conveyance/ESCALATOR_UNITS";
import { dressOf } from "../sport-parts/dressOf";
import { gripSite } from "./gripSite";
import { padSite } from "./padSite";
import { pointSite } from "./pointSite";

type Dimension = AutoMovieArchetypeEscalator.Dimension;

/** Parameters for declaring an escalator as a reusable part. */
export interface IDeclareEscalatorPartParams
  extends Partial<Record<AutoMovieArchetypeEscalator.Drawn | "mass", PartMeasure>> {
  /** Inclination in degrees. Default `30`. */
  readonly incline?: number;

  /** KONE speed rating (`0.5`, `0.65`, `0.75` m/s) deciding EN 115-1 transitions when `transition` is omitted. */
  readonly speed?: AutoMovieArchetypeEscalator.Speed;

  /** Custom horizontal step count and upper/lower transition radii. */
  readonly transition?: AutoMovieArchetypeEscalator.ITransition;

  /** Landing plate thickness in metres. Default `0.05`. */
  readonly plate?: number;

  /** Landing depth along Z in metres. Default `1`. */
  readonly landing?: number;

  /** Lateral distance from step edge to handrail centre in metres. Default `0.1`. */
  readonly railOffset?: number;

  /** Handrail diameter in metres. Default `0.08`. */
  readonly railDiameter?: number;

  /** Step pitch, return radius, skirt and balustrade overrides over {@link ESCALATOR_BUILD}. */
  readonly build?: Partial<AutoMovieArchetypeEscalator.IBuild>;

  /** Color overrides over {@link ESCALATOR_COLORS}. */
  readonly colors?: Readonly<
    Partial<Record<AutoMovieArchetypeEscalator.Colored, string>>
  >;
}

function defaultTransition(
  riseNum: number,
  speed: AutoMovieArchetypeEscalator.Speed,
): AutoMovieArchetypeEscalator.ITransition {
  if (speed === 0.75) return { level: 4, upperRadius: 2.6, lowerRadius: 2 };
  if (speed === 0.65) return { level: 3, upperRadius: 1.5, lowerRadius: 1 };
  return riseNum > 6
    ? { level: 3, upperRadius: 1, lowerRadius: 1 }
    : { level: 2, upperRadius: 1, lowerRadius: 1 };
}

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
  const riseNum: number = typeof params.rise === "number" ? params.rise : 4;
  const trans = params.transition ?? defaultTransition(riseNum, params.speed ?? 0.5);
  const drop: number = 2 * turn + pitch;
  const sinInc: number = Math.sin((incline * Math.PI) / 180);
  const cosInc: number = Math.cos((incline * Math.PI) / 180);
  const fallen: number = cosInc - 1;

  return declareDrawnPart<Dimension>(
    {
      family: "escalator",
      units: ESCALATOR_UNITS,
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
      rise: params.rise ?? 4,
      width: params.width,
      handrail: params.handrail,
      mass: params.mass ?? 7500,
      incline,
      level: trans.level,
      flat: trans.level * pitch,
      upperRadius: trans.upperRadius,
      lowerRadius: trans.lowerRadius,
    },
    (q) => {
      const { rise, width, handrail, flat, upperRadius, lowerRadius, mass } = q;
      const side = M.times(0.5, width);
      const rail = M.plus(side, railOffset);
      const across = M.times(2, rail);
      const climbLiftLower = M.times(1 - cosInc, lowerRadius);
      const climbAlongLower = M.times(sinInc, lowerRadius);
      const climbLiftUpper = M.times(1 - cosInc, upperRadius);
      const climbAlongUpper = M.times(sinInc, upperRadius);
      const climb = M.over(
        M.less(rise, M.plus(climbLiftLower, climbLiftUpper)),
        sinInc,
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

      // Visible top-band steps along the escalator profile.
      const estClimb: number = Math.max(
        pitch,
        (riseNum - (1 - cosInc) * (trans.lowerRadius + trans.upperRadius)) / sinInc,
      );
      const estTotalLen: number = 2 * trans.level * pitch + estClimb +
        (incline * Math.PI / 180) * (trans.lowerRadius + trans.upperRadius);
      const visibleSteps: number = Math.max(6, Math.min(48, Math.round(estTotalLen / pitch)));
      const sites: Record<string, IStandingBodies.ISite> = {
        lowerLanding: padSite([width, landing], [0, 0, -landing / 2]),
        upperLanding: padSite([width, landing], [0, rise, M.plus(endZ, landing / 2)]),
        lowerRun: padSite([width, flat], [0, 0, M.times(0.5, flat)]),
        lowerBend: padSite(
          [width, M.times(2 * Math.sin((incline * Math.PI) / 360), lowerRadius)],
          [0, M.times(0.5, climbLiftLower), M.plus(flat, M.times(0.5, climbAlongLower))],
          turnedFrame("x", -incline / 2),
        ),
        incline: padSite(
          [width, climb],
          [
            0,
            M.plus(climbLiftLower, M.times(0.5 * sinInc, climb)),
            M.plus(inclineFootZ, M.times(0.5 * cosInc, climb)),
          ],
          turnedFrame("x", -incline),
        ),
        upperBend: padSite(
          [width, M.times(2 * Math.sin((incline * Math.PI) / 360), upperRadius)],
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

      for (let i = 0; i < visibleSteps; i += 1) {
        const t = (i + 0.5) / visibleSteps;
        const stepZ = M.times(t, endZ);
        const stepY = M.times(t, rise);
        solids[`step-${i}`] = {
          shape: { type: "box", width, height: plate, depth: pitch },
          at: [0, M.less(stepY, plate / 2), stepZ],
          material: "steel",
          color: colors.steps,
          share: 0.4,
        };
        sites[`step${i}`] = padSite([width, pitch], [0, stepY, stepZ]);
        sites[`leftGrip${i}`] = gripSite(
          pitch,
          railDiameter / 2,
          [rail, M.plus(stepY, handrail), stepZ],
          facing("+y", "+z"),
        );
        sites[`rightGrip${i}`] = gripSite(
          pitch,
          railDiameter / 2,
          [M.times(-1, rail), M.plus(stepY, handrail), stepZ],
          facing("+y", "+z"),
        );
      }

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
        exports: {
          controls: {
            run: { channel: "run" },
          },
        },
        rig: {
          channels: [{ id: "run", unit: "m", range: null, rest: 0 }],
        },
      });
    },
  );
}
