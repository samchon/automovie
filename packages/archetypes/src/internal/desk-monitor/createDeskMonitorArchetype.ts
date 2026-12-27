import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDeskMonitor } from "../../models/props/instrument/AutoMovieArchetypeDeskMonitor";
import { difference } from "../authored-measures/difference";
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

/** The sizes of several panels on one crossbar. */
const ROW: readonly Dimension[] = [...SINGLE, "screenGap"];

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
  readonly screen: AutoMovieArchetypeDeskMonitor.Affordance;
  readonly bezelGrip: AutoMovieArchetypeDeskMonitor.Affordance;
  readonly powerButton: AutoMovieArchetypeDeskMonitor.Affordance;
  readonly inlet: AutoMovieArchetypeDeskMonitor.Affordance;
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
  const depthAt = (share: number) =>
    sum(columnWidth, scaled(share, panelThickness));
  const outline = roundedOutline(panelWidth, panelHeight, bezel);
  const count: number = params.panels ?? PANELS[params.kind];
  const screens = Array.from({ length: count }, (_, index) => {
    /** Its middle from the row's, in pitches. */
    const place: number = (count - 1) / 2 - index;
    return {
      ids: panelNames(index),
      // A panel by itself has no gap beside it, so no pitch.
      x: place === 0 ? 0 : scaled(place, pitch),
    };
  });
  const barred: boolean = count > 1;
  const upright = {
    out: { x: 0, y: 0, z: 1 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "monitor",
    name: "desk monitor",
    draw: authoredKindDraw<Dimension, AutoMovieArchetypeDeskMonitor.Kind>(
      "deskMonitor",
      MONITOR_UNITS,
      // The kind that is not chosen names the gap, which one panel alone then reports.
      { single: ROW, dualStand: ROW, [params.kind]: barred ? ROW : SINGLE },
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
    ),
    stands: true,
    // Tipped either way and at either height, the panels clear the stand.
    relations: [
      {
        type: "apart",
        things: screens.flatMap(({ ids }) => [ids.panel, ids.frame, ids.cap]),
        from: ["base", "sleeve"],
      },
    ],
    fits: [
      {
        parts: ["column", "tiltHead"],
        depth: smaller(
          scaled(build.column / 2, columnWidth),
          scaled(build.head.height / 2, columnWidth),
        ),
      },
      ...(barred
        ? [{ parts: ["tiltHead", "crossbar"], depth: scaled(build.bar.depth, columnWidth) }]
        : []),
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
        scaled(build.bore / 2, columnWidth),
      ),
      roundPart(
        "column",
        scaled(build.column / 2, columnWidth),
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
      ...(barred
        ? [
            bevelledBlock<Dimension>(
              "crossbar",
              {
                x: scaled(count - 1, pitch),
                y: scaled(build.bar.height, columnWidth),
                z: scaled(build.bar.depth, columnWidth),
              },
              scaled(edge.bar, columnWidth),
              colors.column,
            ),
          ]
        : []),
      ...screens.flatMap(({ ids }) => [
        extrudedPart<Dimension>(
          ids.panel,
          outline,
          scaled(panel.back, panelThickness),
          colors.panel,
        ),
        extrudedPart<Dimension>(
          ids.frame,
          outline,
          scaled(1 - panel.back, panelThickness),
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
      ]),
    ],
    connections: [
      placeAt("base", {}, { y: "min" }),
      placeAt("sleeve", { y: baseThickness }),
      placeAt("column", { y: baseThickness }),
      placeAt("tiltHead", { y: middle }, { z: "min" }),
      ...(barred
        ? [
            placeAt<Dimension>(
              "crossbar",
              { y: middle, z: columnWidth },
              { z: "max" },
            ),
          ]
        : []),
      ...screens.flatMap(({ ids, x }) => [
        placeAt<Dimension>(ids.panel, { x, y: middle, z: depthAt(panel.back / 2) }),
        placeAt<Dimension>(ids.frame, { x, y: middle, z: depthAt((1 + panel.back) / 2) }),
        placeAt<Dimension>(ids.glass, { x, y: middle, z: depthAt(panel.back + panel.glass / 2) }),
        placeAt<Dimension>(
          ids.cap,
          {
            x: sum(x, scaled(build.button, panelWidth)),
            y: difference(middle, scaled(0.5, panelHeight)),
            z: depthAt(0.5),
          },
          undefined,
          { x: 180 },
        ),
      ]),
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
        carries: [
          "tiltHead",
          ...(barred ? ["crossbar"] : []),
          ...screens.flatMap(({ ids }) => [ids.panel, ids.frame, ids.glass]),
        ],
        rides: "height",
      },
      ...screens.map(({ ids }) => ({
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
      })),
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
      ...screens.flatMap(({ ids }) => [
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
            offset: { y: scaled<Dimension>(-build.inlet, panelHeight) },
            facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
          },
          rides: "tilt" as const,
        },
      ]),
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}

/** The names of a panel by its order from `+X`; from the third on they are counted. */
function panelNames(index: number): IPanelNames {
  if (index === 0) return FIRST;
  if (index === 1) return SECOND;
  const count = index + 1;
  return {
    panel: `panel${count}`,
    frame: `frame${count}`,
    glass: `glass${count}`,
    cap: `powerCap${count}`,
    screen: `face${count}`,
    bezelGrip: `bezelGrip${count}`,
    powerButton: `powerButton${count}`,
    inlet: `powerInlet${count}`,
  };
}
