import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import { WOODWORKING_TOOLS_BANDS } from "./WOODWORKING_TOOLS_BANDS";
import { WOODWORKING_TOOLS_OPTIONS } from "./WOODWORKING_TOOLS_OPTIONS";
import { WOODWORKING_TOOLS_UNITS } from "./WOODWORKING_TOOLS_UNITS";
import { add, chamferedXZ, mul, sub } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeWoodworkingTool.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Point = Readonly<{ x: Value; y: Value; z: Value }>;

/**
 * A retractable measuring tape standing on its narrow side along `+Z`.
 *
 * The case has a rounded back and the mouth at the bottom of its front, with
 * the curved blade rigid: a longer draw is another `extension`. The
 * `bladeExtension` slide draws the blade out further by `travel`, and the top
 * `bladeLock` button presses along `-Y`. The palm lies on the case's `+X`
 * side for `caseGrip`. A blade that unrolls during a shot is not declared.
 */
export function createMeasuringTape(
  params: AutoMovieArchetypeWoodworkingTool.IMeasuringTapeParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWoodworkingTool.Affordance,
  Dimension
> {
  const { kind: _kind, location, id, ...fixed } = params;
  const caseLength = { dimension: "caseLength" } as const;
  const caseWidth = { dimension: "caseWidth" } as const;
  const caseHeight = { dimension: "caseHeight" } as const;
  const extension = { dimension: "extension" } as const;
  const travel = { dimension: "travel" } as const;
  const bladeWidth = { dimension: "bladeWidth" } as const;
  const bladeThickness = { dimension: "bladeThickness" } as const;
  const bladeCurve = { dimension: "bladeCurve" } as const;
  const hookDrop = { dimension: "hookDrop" } as const;
  const lockWidth = { dimension: "lockWidth" } as const;
  const lockLength = { dimension: "lockLength" } as const;
  const buttonRise = { dimension: "buttonRise" } as const;
  const lockTravel = { dimension: "lockTravel" } as const;
  const mass = { dimension: "mass" } as const;

  const half = (right: Value): Value => mul(0.5, right);
  const halfWidth = half(caseWidth);
  const halfBladeWidth = half(bladeWidth);
  const lockCenterZ = mul(0.8, caseLength);
  const bladeDepth = add(extension, travel);
  const bladeCenterOffset = half(sub(extension, travel));
  const curveQuarter = mul(0.25, bladeCurve);
  const curveBack = sub(bladeCurve, bladeThickness);
  const curveQuarterBack = sub(curveQuarter, bladeThickness);
  const lowered = mul(-1, bladeThickness);
  const bladeOutline: readonly { readonly x: Value; readonly y: Value }[] = [
    { x: mul(-1, halfBladeWidth), y: bladeCurve },
    { x: mul(-1, half(halfBladeWidth)), y: curveQuarter },
    { x: 0, y: 0 },
    { x: half(halfBladeWidth), y: curveQuarter },
    { x: halfBladeWidth, y: bladeCurve },
    { x: halfBladeWidth, y: curveBack },
    { x: half(halfBladeWidth), y: curveQuarterBack },
    { x: 0, y: lowered },
    { x: mul(-1, half(halfBladeWidth)), y: curveQuarterBack },
    { x: mul(-1, halfBladeWidth), y: curveBack },
  ];
  const caseYHigh = mul(0.88, caseHeight);
  const caseYLow = mul(0.12, caseHeight);
  const backRound = mul(0.2, caseLength);
  const backDeep = mul(0.05, caseLength);
  const frontCorner = mul(0.94, caseLength);
  const caseSection = (x: Value): readonly Point[] => [
    { x, y: 0, z: backRound },
    { x, y: mul(0.14, caseHeight), z: backDeep },
    { x, y: mul(0.5, caseHeight), z: 0 },
    { x, y: mul(0.86, caseHeight), z: backDeep },
    { x, y: caseHeight, z: backRound },
    { x, y: caseHeight, z: frontCorner },
    { x, y: caseYHigh, z: caseLength },
    { x, y: caseYLow, z: caseLength },
    { x, y: 0, z: frontCorner },
  ];

  return {
    type: "model",
    location,
    id: id ?? "measuringTape",
    name: "measuring tape",
    draw: {
      family: "woodworkingTool",
      units: WOODWORKING_TOOLS_UNITS,
      seed,
      fixed,
      bands: WOODWORKING_TOOLS_BANDS.measuringTape,
      choices: {
        kind: { value: "measuringTape", options: WOODWORKING_TOOLS_OPTIONS },
      },
      constraints: [
        {
          terms: { caseLength: 1, travel: -1 },
          minimum: 0,
          reason: "The retracting blade tail fits inside the case behind the mouth.",
        },
        {
          terms: { buttonRise: 1, lockTravel: -1 },
          minimum: 0,
          reason: "The pressed lock button does not sink below the case top.",
        },
        {
          terms: { caseWidth: 1, bladeWidth: -1 },
          minimum: 0,
          reason: "The blade fits inside the case width.",
        },
        {
          terms: { caseWidth: 1, lockWidth: -1 },
          minimum: 0,
          reason: "The lock button fits on the case width.",
        },
        {
          terms: { caseLength: 1, lockLength: -1 },
          minimum: 0,
          reason: "The lock button fits on the case length.",
        },
        {
          terms: { lockLength: 1, lockWidth: -0.28 },
          minimum: 0,
          reason: "The lock button is long enough for its cut corners.",
        },
      ],
    },
    parts: [
      {
        id: "case",
        shape: {
          type: "loft",
          outer: [
            caseSection(mul(-1, halfWidth)),
            caseSection(halfWidth),
          ],
        },
        color: "#d7b52c",
      },
      {
        id: "blade",
        shape: {
          type: "extrusion",
          outer: bladeOutline,
          depth: bladeDepth,
        },
        color: "#d8dce0",
      },
      {
        id: "hook",
        shape: {
          type: "extrusion",
          outer: [
            { x: mul(-1, halfBladeWidth), y: 0 },
            { x: halfBladeWidth, y: 0 },
            { x: halfBladeWidth, y: mul(-1, hookDrop) },
            { x: mul(-1, halfBladeWidth), y: mul(-1, hookDrop) },
          ],
          depth: bladeThickness,
        },
        color: "#b9bec4",
      },
      {
        id: "lockButton",
        shape: {
          type: "loft",
          outer: [
            chamferedXZ(lockWidth, lockLength, 0),
            chamferedXZ(
              mul(0.86, lockWidth),
              mul(0.86, lockLength),
              buttonRise,
            ),
          ],
        },
        color: "#2f3338",
      },
    ],
    connections: [
      {
        parent: {
          part: "case",
          align: { y: "min", z: "max" },
          offset: { y: hookDrop, z: bladeCenterOffset },
        },
        child: { part: "blade", align: { y: "min", z: "center" } },
      },
      {
        parent: { part: "blade", align: { y: "min", z: "max" } },
        child: { part: "hook", align: { y: "max", z: "min" } },
      },
      {
        parent: {
          part: "case",
          align: { y: "max", z: "min" },
          offset: { z: lockCenterZ },
        },
        child: { part: "lockButton", align: { y: "min", z: "center" } },
      },
    ],
    joints: [
      {
        id: "bladeExtension",
        kind: "slider",
        at: {
          part: "case",
          align: { y: "min", z: "max" },
          offset: { y: hookDrop },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel,
        carries: ["blade", "hook"],
      },
      {
        id: "bladeLock",
        kind: "button",
        at: {
          part: "case",
          align: { y: "max", z: "min" },
          offset: { z: lockCenterZ },
        },
        travel: lockTravel,
        carries: ["lockButton"],
      },
    ],
    sites: [
      {
        id: "caseGrip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "case",
          align: { x: "max", y: "center", z: "center" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: caseWidth,
        length: caseLength,
      },
      {
        id: "hookTip",
        kind: "hook",
        at: {
          part: "hook",
          align: { y: "min", z: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        rides: "bladeExtension",
      },
    ],
    physics: {
      mass,
      material: "plastic",
    },
  };
}
