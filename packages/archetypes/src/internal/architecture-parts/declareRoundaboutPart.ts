import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";
import { MEASURE } from "../authored-measures/MEASURE";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { countLimit } from "../authored-measures/countLimit";
import { ROUNDABOUT_FIT } from "../mounted-fixtures/ROUNDABOUT_FIT";
import { ROUNDABOUT_REFERENCE } from "../mounted-fixtures/ROUNDABOUT_REFERENCE";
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
      laws: ROUNDABOUT_FIT.laws,
      limits: {
        bars: countLimit(1, "A roundabout has a bar to hold.", MOST_COPIES),
        ...authoredLimits<AutoMovieArchetypeRoundabout.Dimension>(ROUNDABOUT_UNITS, {
          radius: "Disc radius.",
          height: "Platform height.",
          deck: "Deck thickness.",
          spindleRadius: "Spindle radius.",
          inboard: "Bar inset from rim.",
          barReach: "The grab bars stand away from the spindle axis.",
          barHeight: "Grab bar height.",
          barDiameter: "Grab bar diameter.",
          gripLength: "Grab grip length.",
          mass: "Total roundabout mass.",
          discMass: "Rotating disc mass.",
        }),
      },
      constraints: ROUNDABOUT_FIT.constraints,
    },
    {
      radius: params.radius ?? ROUNDABOUT_REFERENCE.radius,
      height: params.height ?? ROUNDABOUT_REFERENCE.height,
      deck: params.deck ?? ROUNDABOUT_REFERENCE.deck,
      spindleRadius: params.spindleRadius ?? ROUNDABOUT_REFERENCE.spindleRadius,
      inboard: params.inboard ?? ROUNDABOUT_REFERENCE.inboard,
      barHeight: params.barHeight ?? ROUNDABOUT_REFERENCE.barHeight,
      barDiameter: params.barDiameter ?? ROUNDABOUT_REFERENCE.barDiameter,
      gripLength: params.gripLength ?? ROUNDABOUT_REFERENCE.gripLength,
      mass: params.mass ?? ROUNDABOUT_REFERENCE.mass,
      discMass: params.discMass ?? ROUNDABOUT_REFERENCE.discMass,
      bars: params.bars ?? ROUNDABOUT_FIT.bars,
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
      const spindleH = MEASURE.less(height, deck);
      const across = MEASURE.times(2, radius);
      const barR = MEASURE.times(0.5, barDiameter);
      const spindleMass = MEASURE.less(mass, discMass);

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
                at: [0, MEASURE.times(0.5, barHeight), barReach],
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
                [0, MEASURE.less(barHeight, MEASURE.times(0.5, gripLength)), barReach],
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
                at: [0, MEASURE.times(0.5, spindleH), 0],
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
                at: [0, MEASURE.less(height, MEASURE.times(0.5, deck)), 0],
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
                // Touching is allowed. Omit tolerance to use the compiler's placement accuracy.
                gap: 0,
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
