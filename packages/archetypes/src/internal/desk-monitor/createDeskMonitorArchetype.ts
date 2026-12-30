import type { IAutoMovieCountedGroup, IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDeskMonitor } from "../../models/props/instrument/AutoMovieArchetypeDeskMonitor";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { countLimit } from "../authored-measures/countLimit";
import { difference } from "../authored-measures/difference";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { smaller } from "../authored-measures/smaller";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { roundPart } from "../device-parts/roundPart";
import { roundedOutline } from "../device-parts/roundedOutline";
import { MONITOR_BUILD } from "./MONITOR_BUILD";
import { MONITOR_COLORS } from "./MONITOR_COLORS";
import { MONITOR_UNITS } from "./MONITOR_UNITS";

type Dimension = AutoMovieArchetypeDeskMonitor.Dimension;

const SINGLE = [
  "panelWidth",
  "panelHeight",
  "panelThickness",
  "bezel",
  "standHeight",
  "sleeveHeight",
  "columnTravel",
  "columnWidth",
  "baseWidth",
  "baseDepth",
  "baseThickness",
  "tiltBack",
  "tiltForward",
  "buttonDiameter",
  "buttonTravel",
  "mass",
] as const;

/** The panels of each kind whose author does not count them. */
const PANELS: Readonly<Record<AutoMovieArchetypeDeskMonitor.Kind, number>> = {
  single: 1,
  dualStand: 2,
};

/** The names of what belongs to one panel. */
interface IPanelNames {
  readonly panel: string;
  readonly frame: string;
  readonly glass: string;
  readonly cap: string;
  readonly screen: string;
  readonly bezelGrip: string;
  readonly powerButton: string;
  readonly inlet: string;
}

const FIRST: IPanelNames = {
  panel: "panel",
  frame: "frame",
  glass: "glass",
  cap: "powerCap",
  screen: "face",
  bezelGrip: "bezelGrip",
  powerButton: "powerButton",
  inlet: "powerInlet",
};
const SECOND: IPanelNames = {
  panel: "secondPanel",
  frame: "secondFrame",
  glass: "secondGlass",
  cap: "secondPowerCap",
  screen: "secondFace",
  bezelGrip: "secondBezelGrip",
  powerButton: "secondPowerButton",
  inlet: "secondPowerInlet",
};

/**
 * Flat panels side by side, facing `+Z` on a tilt head, whose column slides in a
 * sleeve on a flat base. Several panels hang on one crossbar.
 */
export function createDeskMonitorArchetype(
  params: AutoMovieArchetypeDeskMonitor.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDeskMonitor.Affordance,
  Dimension
> {
  const build = { ...MONITOR_BUILD, ...params.build };
  const colors = { ...MONITOR_COLORS, ...params.colors };
  const { panel, edge } = build;
  const panelWidth = quantity<Dimension>("panelWidth");
  const panelHeight = quantity<Dimension>("panelHeight");
  const panelThickness = quantity<Dimension>("panelThickness");
  const bezel = quantity<Dimension>("bezel");
  const standHeight = quantity<Dimension>("standHeight");
  const columnWidth = quantity<Dimension>("columnWidth");
  const baseWidth = quantity<Dimension>("baseWidth");
  const baseDepth = quantity<Dimension>("baseDepth");
  const baseThickness = quantity<Dimension>("baseThickness");
  const buttonDiameter = quantity<Dimension>("buttonDiameter");
  const pitch = sum(panelWidth, quantity<Dimension>("screenGap"));

  const middle = sum(baseThickness, standHeight);
  const screenWidth = difference(panelWidth, scaled(2, bezel));
  const screenHeight = difference(panelHeight, scaled(2, bezel));
  /** Depth of a place this share of the panel's thickness before its back. */
  const depthAt = (share: IAutoMovieModelDeclaration.IBind<number, never>) =>
    sum(columnWidth, scaled(share, panelThickness));
  const outline = roundedOutline(panelWidth, panelHeight, bezel);
  const count: number = params.panels ?? PANELS[params.kind];
  const row = { operator: ">", left: count, right: 1 } as const;
  type Scope = Dimension | IAutoMovieCountedGroup.Index;
  const offset = (index: IAutoMovieModelDeclaration.IBind<number, Scope>) =>
    scaled<Scope>(difference<Scope>(scaled<never>(0.5, difference<never>(count, 1)), index), pitch);
  const panelAt = (ids: IPanelNames, x: IAutoMovieModelDeclaration.IBind<number, Scope>) => {
    return {
      parts: [
        extrudedPart<Dimension>(
          ids.panel,
          outline,
          scaled(panel.back, panelThickness),
          colors.panel,
        ),
        extrudedPart<Dimension>(
          ids.frame,
          outline,
          scaled(difference<never>(1, panel.back), panelThickness),
          colors.panel,
          [rectangleOutline(screenWidth, screenHeight)],
        ),
        extrudedPart<Dimension>(
          ids.glass,
          rectangleOutline(screenWidth, screenHeight),
          scaled(panel.glass, panelThickness),
          colors.screen,
        ),
        roundPart<Dimension>(
          ids.cap,
          scaled(0.5, buttonDiameter),
          scaled(build.cap, buttonDiameter),
          colors.button,
        ),
      ],
      connections: [
        placeAt<Scope>(ids.panel, { x, y: middle, z: depthAt(scaled<never>(0.5, panel.back)) }),
        placeAt<Scope>(ids.frame, { x, y: middle, z: depthAt(scaled<never>(0.5, sum<never>(1, panel.back))) }),
        placeAt<Scope>(ids.glass, { x, y: middle, z: depthAt(sum<never>(panel.back, scaled<never>(0.5, panel.glass))) }),
        placeAt<Scope>(
          ids.cap,
          {
            x: sum(x, scaled(build.button, panelWidth)),
            y: difference(middle, scaled(0.5, panelHeight)),
            z: depthAt(0.5),
          },
          undefined,
          { x: 180 },
        ),
      ],
      joints: [{
        id: ids.powerButton,
        kind: "slider" as const,
        axis: PRESSED,
        label: "button",
        at: {
          part: ids.cap,
          align: { y: "max" as const },
          axes: "model" as const,
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: quantity<Dimension>("buttonTravel"),
        carries: [ids.cap],
        rides: "tilt" as const,
      }],
      carries: { tilt: [ids.panel, ids.frame, ids.glass] },
      // Tipped either way and at either height, each panel clears the stand.
      relations: [{
        type: "apart",
        things: [ids.panel, ids.frame, ids.cap],
        from: ["base", "sleeve"],
      }],
      sites: touching([
        {
          id: ids.screen,
          at: {
            part: ids.glass,
            align: { z: "max" as const },
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
          },
          rides: "tilt" as const,
          width: screenWidth,
          depth: screenHeight,
        },
        {
          id: ids.bezelGrip,
          symmetry: "none" as const,
          at: {
            part: ids.panel,
            align: { y: "max" as const, z: "min" as const },
            offset: { z: scaled<Dimension>(0.5, panelThickness) },
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
          },
          rides: "tilt" as const,
          aperture: panelThickness,
          length: panelWidth,
        },
        {
          id: ids.inlet,
          at: {
            part: ids.panel,
            align: { z: "min" as const },
            offset: { y: scaled<Dimension>(scaled<never>(-1, build.inlet), panelHeight) },
            facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
          },
          rides: "tilt" as const,
        },
      ]),
    } satisfies IAutoMovieModelDeclaration.IGroupBody<Dimension>;
  };
  const second = panelAt(SECOND, offset(1));
  const panels = {
    name: "panels", value: count, least: 1, most: MOST_COPIES,
    reason: "The stand carries a panel.",
  };
  const upright = {
    out: { x: 0, y: 0, z: 1 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  const sizing = authoredKindDraw<Dimension, AutoMovieArchetypeDeskMonitor.Kind>(
    "deskMonitor",
    MONITOR_UNITS,
    { single: SINGLE, dualStand: SINGLE },
    params.kind,
    params,
    seed,
    [
      {
        terms: { panelWidth: 1, bezel: -2 },
        minimum: 0,
        reason: "The bezel leaves a screen across the panel.",
      },
      {
        terms: { panelHeight: 1, bezel: -2 },
        minimum: 0,
        reason: "The bezel leaves a screen down the panel.",
      },
      {
        terms: { sleeveHeight: 1, columnTravel: -1 },
        minimum: 0,
        reason: "The raised column stays in its sleeve.",
      },
      {
        terms: { standHeight: 1, sleeveHeight: -1, columnWidth: -0.5 },
        minimum: 0,
        reason: "The tilt head stands above the sleeve.",
      },
      {
        terms: { panelThickness: 1, buttonDiameter: -1 },
        minimum: 0,
        reason: "The power button fits the panel's edge.",
      },
      {
        terms: { buttonDiameter: build.cap, buttonTravel: -1 },
        minimum: 0,
        reason: "The pressed power button stays proud of the panel.",
      },
    ],
  );
  const draw = {
    ...sizing,
    units: { ...sizing.units, panels: "" as const },
    fixed: { ...sizing.fixed, panels: count },
    clauses: [{
      enabled: row,
      limits: { screenGap: authoredLimit<Dimension>("m", "Adjacent panels leave a gap.") },
    }],
    limits: {
      ...sizing.limits,
      panels: countLimit<Dimension>(1, "The stand carries a panel.", MOST_COPIES),
    },
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "monitor",
    name: "desk monitor",
    draw,
    stands: true,
    groups: [
      {
        index: "head",
        count: panels,
        enabled: difference<never>(1, row),
        atFirst: panelAt(FIRST, 0),
      },
      {
        index: "head",
        count: panels,
        enabled: row,
        atFirst: panelAt(FIRST, offset(0)),
        atSecond: {
          ...second,
          fits: [{ parts: ["tiltHead", "crossbar"], depth: scaled(build.bar.depth, columnWidth) }],
          parts: [
            bevelledBlock<Dimension>(
              "crossbar",
              {
                x: scaled(difference<never>(count, 1), pitch),
                y: scaled(build.bar.height, columnWidth),
                z: scaled(build.bar.depth, columnWidth),
              },
              scaled(edge.bar, columnWidth),
              colors.column,
            ),
            ...second.parts,
          ],
          connections: [
            placeAt<Dimension>("crossbar", { y: middle, z: columnWidth }, { z: "max" }),
            ...second.connections,
          ],
          carries: { tilt: ["crossbar", ...second.carries.tilt] },
          groups: [{
            index: "panel",
            count: panels,
            first: 3,
            extra: -2,
            each: panelAt(NUMBERED, offset({ dimension: "{panel.previous}" })),
          }],
        },
      },
    ],
    fits: [
      {
        parts: ["column", "tiltHead"],
        depth: smaller(
          scaled(scaled<never>(0.5, build.column), columnWidth),
          scaled(scaled<never>(0.5, build.head.height), columnWidth),
        ),
      },
    ],
    parts: [
      bevelledBlock(
        "base",
        { x: baseWidth, y: baseThickness, z: baseDepth },
        scaled(edge.base, baseThickness),
        colors.stand,
      ),
      roundPart(
        "sleeve",
        scaled(0.5, columnWidth),
        quantity<Dimension>("sleeveHeight"),
        colors.sleeve,
        scaled(scaled<never>(0.5, build.bore), columnWidth),
      ),
      roundPart(
        "column",
        scaled(scaled<never>(0.5, build.column), columnWidth),
        standHeight,
        colors.column,
      ),
      bevelledBlock(
        "tiltHead",
        {
          x: scaled(build.head.width, columnWidth),
          y: scaled(build.head.height, columnWidth),
          z: columnWidth,
        },
        scaled(edge.head, columnWidth),
        colors.stand,
      ),
    ],
    connections: [
      placeAt("base", {}, { y: "min" }),
      placeAt("sleeve", { y: baseThickness }),
      placeAt("column", { y: baseThickness }),
      placeAt("tiltHead", { y: middle }, { z: "min" }),
    ],
    joints: [
      {
        id: "height",
        kind: "slider",
        at: { part: "column", axes: "model", facing: upright },
        travel: quantity<Dimension>("columnTravel"),
        carries: ["column"],
        rides: null,
      },
      {
        id: "tilt",
        kind: "hinge",
        at: {
          part: "column",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: quantity<Dimension>("tiltForward"),
        reverse: quantity<Dimension>("tiltBack"),
        carries: ["tiltHead"],
        rides: "height",
      },
    ],
    sites: touching([
      {
        id: "baseSupport",
        at: {
          part: "base",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: baseWidth,
        depth: baseDepth,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}

/** Names from the third panel onward, in order from +X. */
const NUMBERED: IPanelNames = {
  panel: "panel{panel}",
  frame: "frame{panel}",
  glass: "glass{panel}",
  cap: "powerCap{panel}",
  screen: "face{panel}",
  bezelGrip: "bezelGrip{panel}",
  powerButton: "powerButton{panel}",
  inlet: "powerInlet{panel}",
};
