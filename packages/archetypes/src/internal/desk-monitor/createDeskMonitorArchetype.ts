import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDeskMonitor } from "../../models/props/instrument/AutoMovieArchetypeDeskMonitor";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";
import { MONITOR_UNITS } from "./MONITOR_UNITS";

type Dimension = AutoMovieArchetypeDeskMonitor.Dimension;

/** How far the panels tip back and forward, degrees; authored, not measured. */
const TILT_BACK = 20;
const TILT_FORWARD = 5;

/**
 * One or two flat panels on a height and tilt stand, facing `+Z`, on a flat
 * base.
 */
export function createDeskMonitorArchetype(
  params: AutoMovieArchetypeDeskMonitor.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDeskMonitor.Affordance,
  Dimension
> {
  const panelWidth = { dimension: "panelWidth" } as const;
  const panelHeight = { dimension: "panelHeight" } as const;
  const panelThickness = { dimension: "panelThickness" } as const;
  const bezel = { dimension: "bezel" } as const;
  const standHeight = { dimension: "standHeight" } as const;
  const columnTravel = { dimension: "columnTravel" } as const;
  const columnWidth = { dimension: "columnWidth" } as const;
  const baseWidth = { dimension: "baseWidth" } as const;
  const baseDepth = { dimension: "baseDepth" } as const;
  const baseThickness = { dimension: "baseThickness" } as const;
  const buttonDiameter = { dimension: "buttonDiameter" } as const;
  const buttonTravel = { dimension: "buttonTravel" } as const;
  const screenGap = { dimension: "screenGap" } as const;
  const mass = { dimension: "mass" } as const;
  const dual = params.kind === "dualStand";
  const single = [
    "panelWidth",
    "panelHeight",
    "panelThickness",
    "bezel",
    "standHeight",
    "columnTravel",
    "columnWidth",
    "baseWidth",
    "baseDepth",
    "baseThickness",
    "buttonDiameter",
    "buttonTravel",
    "mass",
  ] as const;
  const draw = authoredKindDraw<Dimension, AutoMovieArchetypeDeskMonitor.Kind>(
    "deskMonitor",
    MONITOR_UNITS,
    { single, dualStand: [...single, "screenGap"] },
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
        terms: { standHeight: 2, panelHeight: -1, baseThickness: -2 },
        minimum: 0,
        reason: "The panel clears the base.",
      },
    ],
  );
  const halfColumn = mul(0.5, standHeight);
  const columnTop = add(baseThickness, standHeight);
  const panelZ = add(mul(0.5, columnWidth), mul(0.5, panelThickness));
  const faceZ = add(mul(0.5, columnWidth), panelThickness);
  const screens = dual
    ? ([
        { prefix: "", x: mul(0.5, add(panelWidth, screenGap)) },
        { prefix: "second", x: mul(-0.5, add(panelWidth, screenGap)) },
      ] as const)
    : ([{ prefix: "", x: 0 }] as const);
  const panelId = (prefix: string): string => (prefix ? "secondPanel" : "panel");
  const buttonId = (prefix: string): "powerButton" | "secondPowerButton" =>
    prefix ? "secondPowerButton" : "powerButton";
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "monitor",
    name: "desk monitor",
    draw,
    stands: true,
    parts: [
      boxPart("base", baseWidth, baseThickness, baseDepth, "#2b2d31"),
      boxPart("lowerColumn", columnWidth, halfColumn, columnWidth, "#3a3d42"),
      boxPart("upperColumn", mul(0.7, columnWidth), halfColumn, mul(0.7, columnWidth), "#55595f"),
      ...(dual
        ? [boxPart<Dimension>("crossbar", add(panelWidth, screenGap), mul(0.5, columnWidth), mul(0.5, columnWidth), "#55595f")]
        : []),
      ...screens.flatMap(({ prefix }) => [
        boxPart<Dimension>(panelId(prefix), panelWidth, panelHeight, panelThickness, "#1c1e22"),
        {
          id: prefix ? "secondGlass" : "glass",
          shape: {
            type: "sheet" as const,
            outline: [
              { x: sub(mul<Dimension>(0.5, bezel), mul<Dimension>(0.5, panelWidth)), y: sub(mul<Dimension>(0.5, bezel), mul<Dimension>(0.5, panelHeight)) },
              { x: sub(mul<Dimension>(0.5, panelWidth), mul<Dimension>(0.5, bezel)), y: sub(mul<Dimension>(0.5, bezel), mul<Dimension>(0.5, panelHeight)) },
              { x: sub(mul<Dimension>(0.5, panelWidth), mul<Dimension>(0.5, bezel)), y: sub(mul<Dimension>(0.5, panelHeight), mul<Dimension>(0.5, bezel)) },
              { x: sub(mul<Dimension>(0.5, bezel), mul<Dimension>(0.5, panelWidth)), y: sub(mul<Dimension>(0.5, panelHeight), mul<Dimension>(0.5, bezel)) },
            ],
          },
          color: "#3b5b8c",
        },
        boxPart<Dimension>(`${buttonId(prefix)}Cap`, buttonDiameter, mul(0.5, buttonDiameter), mul(0.5, panelThickness), "#8a8f96"),
      ]),
    ],
    connections: [
      placeAt<Dimension>("base", { y: 0 }, { y: "min" }),
      placeAt<Dimension>("lowerColumn", { y: baseThickness }, { y: "min" }),
      placeAt<Dimension>("upperColumn", { y: columnTop }, { y: "max" }),
      ...(dual
        ? [placeAt<Dimension>("crossbar", { y: columnTop, z: mul(0.35, columnWidth) })]
        : []),
      ...screens.flatMap(({ prefix, x }) => [
        placeAt<Dimension>(panelId(prefix), { x, y: columnTop, z: panelZ }),
        placeAt<Dimension>(prefix ? "secondGlass" : "glass", { x, y: columnTop, z: faceZ }),
        placeAt<Dimension>(
          `${buttonId(prefix)}Cap`,
          { x: add(x, mul(0.35, panelWidth)), y: sub(columnTop, mul(0.5, panelHeight)), z: panelZ },
          { y: "max" },
        ),
      ]),
    ],
    joints: [
      {
        id: "height",
        kind: "slider",
        at: {
          part: "upperColumn",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: columnTravel,
        carries: ["upperColumn"],
        rides: null,
      },
      {
        id: "tilt",
        kind: "hinge",
        at: {
          part: "upperColumn",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: TILT_FORWARD,
        reverse: TILT_BACK,
        carries: [
          ...screens.flatMap(({ prefix }) => [
            panelId(prefix),
            prefix ? "secondGlass" : "glass",
          ]),
          ...(dual ? ["crossbar"] : []),
        ],
        rides: "height",
      },
      ...screens.map(({ prefix }) => ({
        id: buttonId(prefix),
        kind: "button" as const,
        at: {
          part: `${buttonId(prefix)}Cap`,
          align: { y: "min" as const },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: buttonTravel,
        carries: [`${buttonId(prefix)}Cap`],
        rides: "tilt" as const,
      })),
    ],
    sites: [
      {
        id: "baseSupport",
        kind: "surface",
        direction: "normal",
        at: {
          part: "base",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: baseWidth,
        depth: baseDepth,
      },
      ...screens.flatMap(({ prefix }) => [
        {
          id: prefix ? ("secondScreen" as const) : ("screen" as const),
          kind: "surface" as const,
          direction: "normal" as const,
          at: {
            part: panelId(prefix),
            align: { z: "max" as const },
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
          },
          width: sub<Dimension>(panelWidth, mul(2, bezel)),
          depth: sub<Dimension>(panelHeight, mul(2, bezel)),
        },
        {
          id: prefix ? ("secondBezelGrip" as const) : ("bezelGrip" as const),
          kind: "handle" as const,
          symmetry: "none" as const,
          at: {
            part: panelId(prefix),
            align: { y: "max" as const },
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
          },
          grip: "precision" as const,
          aperture: panelThickness,
          length: mul<Dimension>(0.5, panelWidth),
        },
      ]),
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
