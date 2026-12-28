import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { countLimit } from "../authored-measures/countLimit";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import { ROUNDABOUT_UNITS } from "../mounted-fixtures/ROUNDABOUT_UNITS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { repeatedRow } from "../part-templates/repeatedRow";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressOf } from "../sport-parts/dressOf";
import type { IDeclareRoundaboutPartParams } from "./IDeclareRoundaboutPartParams";
import { gripSite } from "./gripSite";

type Dimension = AutoMovieArchetypeRoundabout.Dimension | "bars";

const REF = {
  height: 0.2,
  radius: 1.5,
  mass: 290,
  discMass: 235,
  spindleRadius: 0.06,
  deck: 0.03,
  inboard: 0.1,
  barHeight: 0.8,
  barDiameter: 0.03,
  gripLength: 0.2,
} as const;

/** How far two things that meet may miss each other, metres. */
const TOUCH: number = 1e-6;

/**
 * Declare a playground roundabout with fixed spindle, endless rotating `disc`
 * hinge about `+Y`, round `platform` deck site and `bar0..bar{N-1}` upright grab bars.
 *
 * Each bar stands with its whole `foot0..foot{N-1}` on the platform and apart from the others.
 */
export function declareRoundaboutPart(
  params: IDeclareRoundaboutPartParams = {},
): IAutoMoviePartAssembly {
  const colors = { ...FIXTURE_COLORS.roundabout, ...params.colors };

  return declareDrawnPart<Dimension>(
    {
      family: "roundabout",
      units: { ...ROUNDABOUT_UNITS, bars: "" },
      laws: {
        barReach: {
          operator: "-",
          left: { dimension: "radius" },
          right: { dimension: "inboard" },
        },
      },
      limits: {
        bars: countLimit(1, "A roundabout has a bar to hold.", MOST_COPIES),
        ...authoredLimits<AutoMovieArchetypeRoundabout.Dimension>(ROUNDABOUT_UNITS, {
          radius: "Disc radius.",
          height: "Platform height.",
          deck: "Deck thickness.",
          spindleRadius: "Spindle radius.",
          inboard: "Bar inset from rim.",
          barHeight: "Grab bar height.",
          barDiameter: "Grab bar diameter.",
          gripLength: "Grab grip length.",
          mass: "Total roundabout mass.",
          discMass: "Rotating disc mass.",
        }),
      },
      constraints: [
        {
          terms: { height: 1, deck: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The platform turns above the ground.",
        },
        {
          terms: { radius: 1, spindleRadius: -1 },
          minimum: 0,
          reason: "The spindle stands inside the platform.",
        },
        {
          terms: { radius: 1, inboard: -1 },
          minimum: 0,
          reason: "The grab bars stand on their own side of the spindle.",
        },
        {
          terms: { barHeight: 1, gripLength: -1 },
          minimum: 0,
          reason: "A hand's hold lies on its bar.",
        },
        {
          terms: { mass: 1, discMass: -1 },
          minimum: 0,
          reason: "The disc is a part of the roundabout's mass.",
        },
      ],
    },
    {
      radius: params.radius ?? REF.radius,
      height: params.height ?? REF.height,
      deck: params.deck ?? REF.deck,
      spindleRadius: params.spindleRadius ?? REF.spindleRadius,
      inboard: params.inboard ?? REF.inboard,
      barHeight: params.barHeight ?? REF.barHeight,
      barDiameter: params.barDiameter ?? REF.barDiameter,
      gripLength: params.gripLength ?? REF.gripLength,
      mass: params.mass ?? REF.mass,
      discMass: params.discMass ?? REF.discMass,
      bars: params.bars ?? 4,
    },
    (q) => {
      const {
        radius,
        height,
        deck,
        spindleRadius,
        barHeight,
        barDiameter,
        gripLength,
        barReach,
        mass,
        discMass,
        bars,
      } = q;
      const spindleH = M.less(height, deck);
      const across = M.times(2, radius);
      const barR = M.times(0.5, barDiameter);
      const spindleMass = M.less(mass, discMass);

      const contacts = {
        bar: { use: "bars", name: "bar", each: "copy" as const },
        foot: { use: "bars", name: "foot", each: "copy" as const },
      };
      const foot: IStandingBodies.Point = [0, 0, barReach];
      const bar = declareStandingBodies({
        base: "bar",
        bodies: {
          bar: {
            solids: {
              post: {
                shape: { type: "cylinder", radius: barR, height: barHeight },
                at: [0, M.times(0.5, barHeight), barReach],
                material: "steel",
                color: colors.bar,
                share: 0.4,
                drawing: dressOf(FITTING_DETAILS.roundabout, "bar"),
              },
            },
            sites: {
              bar: gripSite(
                gripLength,
                barR,
                [0, M.less(barHeight, M.times(0.5, gripLength)), barReach],
                facing("+z", "+y"),
              ),
              foot: { at: foot, surface: { type: "round", radius: barR } },
            },
          },
        },
      });
      return declareStandingBodies({
        base: "spindle",
        totalKg: mass,
        bodies: {
          spindle: {
            solids: {
              spindle: {
                shape: {
                  type: "cylinder",
                  radius: spindleRadius,
                  height: spindleH,
                },
                at: [0, M.times(0.5, spindleH), 0],
                material: "steel",
                color: colors.spindle,
                weight: { type: "measured", kg: spindleMass },
                drawing: dressOf(FITTING_DETAILS.roundabout, "spindle"),
              },
            },
          },
          disc: {
            solids: {
              platform: {
                shape: { type: "cylinder", radius, height: deck },
                at: [0, M.less(height, M.times(0.5, deck)), 0],
                material: "steel",
                color: colors.platform,
                share: 6,
                drawing: dressOf(FITTING_DETAILS.roundabout, "platform"),
              },
            },
            sites: {
              platform: {
                at: [0, height, 0],
                surface: { type: "round", radius },
                width: across,
                depth: across,
              },
            },
          },
        },
        mounts: {
          // The row turns each copy about the spindle, so one bar stands at its own reach.
          bars: {
            body: "disc",
            at: [0, height, 0],
            part: repeatedRow("disc/bar", bar, {
              shape: { type: "circle" },
              count: bars,
              // The limit of `bars` already reports a count that it refuses.
              least: 0,
              first: 0,
            }, ["bar", "foot"], {
              relations: [{
                type: "apart",
                id: "barsApart",
                a: ["disc/bar"],
                b: ["disc/bar"],
                gap: 0,
                tolerance: TOUCH,
              }],
            }),
          },
        },
        exports: { ports: contacts, sites: contacts },
        rig: {
          relations: [{
            type: "covered",
            id: "barsStand",
            of: "foot",
            on: "platform",
            tolerance: TOUCH,
          }],
        },
        joints: {
          disc: {
            type: "hinge",
            parent: "spindle",
            child: "disc",
            at: [0, 0, 0],
            range: "endless",
          },
        },
      });
    },
  );
}
