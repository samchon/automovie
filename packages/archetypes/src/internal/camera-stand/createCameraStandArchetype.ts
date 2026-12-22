import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCameraStand } from "../../models/props/equipment/AutoMovieArchetypeCameraStand";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";
import { CAMERA_STAND_UNITS } from "./CAMERA_STAND_UNITS";

type Dimension = AutoMovieArchetypeCameraStand.Dimension;

/** Head travel, degrees; authored, not measured. */
const PAN = 180;
const TILT_UP = 45;
const TILT_DOWN = 60;

/**
 * A telescoping tripod with a phone or camera plate on a pan and tilt head,
 * facing `+Z`, optionally ringed by a light.
 */
export function createCameraStandArchetype(
  params: AutoMovieArchetypeCameraStand.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCameraStand.Affordance,
  Dimension
> {
  const spread = { dimension: "spread" } as const;
  const hubHeight = { dimension: "hubHeight" } as const;
  const legDiameter = { dimension: "legDiameter" } as const;
  const columnDiameter = { dimension: "columnDiameter" } as const;
  const columnHeight = { dimension: "columnHeight" } as const;
  const columnTravel = { dimension: "columnTravel" } as const;
  const overlap = { dimension: "overlap" } as const;
  const plateWidth = { dimension: "plateWidth" } as const;
  const plateDepth = { dimension: "plateDepth" } as const;
  const plateThickness = { dimension: "plateThickness" } as const;
  const switchDiameter = { dimension: "switchDiameter" } as const;
  const switchTravel = { dimension: "switchTravel" } as const;
  const ringDiameter = { dimension: "ringDiameter" } as const;
  const ringThickness = { dimension: "ringThickness" } as const;
  const mass = { dimension: "mass" } as const;
  const common = [
    "spread",
    "hubHeight",
    "legDiameter",
    "columnDiameter",
    "columnHeight",
    "columnTravel",
    "overlap",
    "plateWidth",
    "plateDepth",
    "plateThickness",
    "switchDiameter",
    "switchTravel",
    "mass",
  ] as const;
  const ringed = params.kind === "ringLightStand";
  const draw = authoredKindDraw<Dimension, AutoMovieArchetypeCameraStand.Kind>(
    "cameraStand",
    CAMERA_STAND_UNITS,
    { tripod: common, ringLightStand: [...common, "ringDiameter", "ringThickness"] },
    params.kind,
    params,
    seed,
    [
      {
        terms: { columnHeight: 1, overlap: -2, hubHeight: -1 },
        minimum: 0,
        reason: "The sleeve keeps its overlap above the hub.",
      },
      {
        terms: { columnTravel: -1, overlap: 1 },
        minimum: 0,
        reason: "The raised column keeps its overlap in the sleeve.",
      },
    ],
  );
  const headY = add(columnHeight, mul(0.5, columnDiameter));
  const plateTop = add(headY, plateThickness);
  const collarY = sub(columnHeight, overlap);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "cameraStand",
    name: ringed ? "ring light stand" : "camera tripod",
    draw,
    stands: true,
    parts: [
      {
        id: "leg",
        shape: {
          type: "strut",
          radius: mul(0.5, legDiameter),
          from: { part: null, offset: { y: hubHeight } },
          to: { part: null, offset: { y: mul(0.5, legDiameter) }, reach: { z: mul(0.5, spread) } },
          round: true,
        },
        color: "#2b2b2e",
      },
      {
        id: "sleeve",
        shape: {
          type: "tube",
          segments: 20,
          stations: [
            { y: hubHeight, outer: mul(0.6, columnDiameter), inner: mul(0.5, columnDiameter) },
            { y: collarY, outer: mul(0.6, columnDiameter), inner: mul(0.5, columnDiameter) },
          ],
        },
        color: "#3a3d42",
      },
      {
        id: "column",
        shape: {
          type: "strut",
          radius: mul(0.45, columnDiameter),
          from: { part: null, offset: { y: sub(collarY, overlap) } },
          to: { part: null, offset: { y: columnHeight } },
        },
        color: "#55595f",
      },
      {
        id: "head",
        shape: { type: "sphere", radius: mul(0.5, columnDiameter) },
        color: "#2b2b2e",
      },
      boxPart("plate", plateWidth, plateThickness, plateDepth, "#1c1c1f"),
      boxPart("powerKnob", switchDiameter, switchDiameter, mul(0.3, switchDiameter), "#8a8f96"),
      ...(ringed
        ? [
            {
              id: "ring",
              shape: {
                type: "torus" as const,
                radius: mul<Dimension>(0.5, ringDiameter),
                tube: mul<Dimension>(0.5, ringThickness),
                segments: 40,
              },
              color: "#f2efe4",
            },
          ]
        : []),
    ],
    repeats: [
      { parts: ["leg"], at: { part: null, turn: { y: 180 } }, course: { type: "circle" }, count: 3 },
    ],
    connections: [
      placeAt("head", { y: columnHeight }),
      placeAt("plate", { y: headY }, { y: "min" }),
      placeAt(
        "powerKnob",
        { y: sub(collarY, mul(0.5, switchDiameter)), z: add(mul(0.6, columnDiameter), mul(0.15, switchDiameter)) },
      ),
      ...(ringed
        ? [placeAt<Dimension>("ring", { y: add(plateTop, mul(0.5, ringDiameter)) }, undefined, { x: 90 })]
        : []),
    ],
    joints: [
      {
        id: "height",
        kind: "slider",
        at: {
          part: "column",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: columnTravel,
        carries: ["column", "head"],
        rides: null,
      },
      {
        id: "pan",
        kind: "knob",
        at: {
          part: "head",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: PAN,
        reverse: PAN,
        carries: [],
        rides: "height",
      },
      {
        id: "tilt",
        kind: "hinge",
        at: {
          part: "head",
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: TILT_DOWN,
        reverse: TILT_UP,
        carries: ringed ? ["plate", "ring"] : ["plate"],
        rides: "pan",
      },
      {
        id: "powerSwitch",
        kind: "button",
        at: {
          part: "powerKnob",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: switchTravel,
        carries: ["powerKnob"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "mountSocket",
        kind: "socket",
        at: {
          part: "plate",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "lensTarget",
        kind: "socket",
        at: {
          part: "plate",
          align: { y: "max", z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "heightCollar",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "sleeve",
          align: { y: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: mul(1.2, columnDiameter),
        length: overlap,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
