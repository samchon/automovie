import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRetailCheckout } from "../../models/furniture/AutoMovieArchetypeRetailCheckout";
import { touching } from "../contact-surfaces/touching";
import { RETAIL_CHECKOUT_COLORS } from "./RETAIL_CHECKOUT_COLORS";
import { drawRetailCheckout } from "./drawRetailCheckout";

/** A retail checkout counter with belt, scanner glass, customer ledge and bagging hook. */
export function createCheckoutCounterArchetype(
  params: AutoMovieArchetypeRetailCheckout.ICheckoutCounterParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRetailCheckout.Affordance,
  AutoMovieArchetypeRetailCheckout.Dimension
> {
  const painted = { ...RETAIL_CHECKOUT_COLORS, ...params.colors };
  const length = { dimension: "length" } as const;
  const depth = { dimension: "depth" } as const;
  const height = { dimension: "height" } as const;
  const topThickness = { dimension: "topThickness" } as const;
  const inlayProud = { dimension: "inlayProud" } as const;
  const toeKick = { dimension: "toeKick" } as const;
  const toeRecess = { dimension: "toeRecess" } as const;
  const beltLength = { dimension: "beltLength" } as const;
  const beltWidth = { dimension: "beltWidth" } as const;
  const beltThickness = { dimension: "beltThickness" } as const;
  const scannerLength = { dimension: "scannerLength" } as const;
  const scannerWidth = { dimension: "scannerWidth" } as const;
  const packingLength = { dimension: "packingLength" } as const;
  const ledgeDepth = { dimension: "ledgeDepth" } as const;
  const baggingReach = { dimension: "baggingReach" } as const;
  const baggingRadius = { dimension: "baggingRadius" } as const;
  const halfLength = { operator: "/", left: length, right: 2 } as const;
  const halfWire = {
    operator: "/",
    left: { dimension: "wireDiameter" },
    right: 2,
  } as const;
  const beltRadius = { operator: "/", left: beltThickness, right: 2 } as const;
  const beltRun = {
    operator: "-",
    left: { operator: "/", left: beltLength, right: 2 },
    right: beltRadius,
  } as const;
  const beltLap = {
    operator: "+",
    left: {
      operator: "*",
      left: 2,
      right: { operator: "-", left: beltLength, right: beltThickness },
    },
    right: { operator: "*", left: Math.PI, right: beltThickness },
  } as const;
  const plateTop = { operator: "-", left: height, right: inlayProud } as const;
  const plateBottom = {
    operator: "-",
    left: plateTop,
    right: topThickness,
  } as const;
  const hookY = {
    operator: "-",
    left: { operator: "-", left: plateBottom, right: baggingRadius },
    right: halfWire,
  } as const;
  const curlX = {
    operator: "-",
    left: { operator: "+", left: halfLength, right: baggingReach },
    right: baggingRadius,
  } as const;
  // The handles hang on the straight run of the wire, before its curl.
  const hangX = {
    operator: "+",
    left: halfLength,
    right: {
      operator: "/",
      left: { operator: "-", left: baggingReach, right: baggingRadius },
      right: 2,
    },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "retailCheckout",
    name: "checkout counter",
    draw: drawRetailCheckout(params, seed),
    parts: [
      {
        id: "plinth",
        shape: {
          type: "box",
          width: { operator: "-", left: length, right: { operator: "*", left: 2, right: toeRecess } },
          height: toeKick,
          depth: { operator: "-", left: depth, right: { operator: "*", left: 2, right: toeRecess } },
        },
        color: painted.plinth,
      },
      {
        id: "body",
        shape: {
          type: "box",
          width: length,
          height: { operator: "-", left: plateBottom, right: toeKick },
          depth,
        },
        color: painted.body,
      },
      {
        id: "top",
        shape: { type: "box", width: length, height: topThickness, depth },
        color: painted.top,
      },
      {
        id: "belt",
        shape: {
          type: "extrusion",
          outer: [
            {
              center: { x: beltRun, y: 0 },
              radii: { x: beltRadius, y: beltRadius },
              from: -90,
              to: 90,
            },
            {
              center: { x: { operator: "*", left: -1, right: beltRun }, y: 0 },
              radii: { x: beltRadius, y: beltRadius },
              from: 90,
              to: 270,
            },
          ],
          depth: beltWidth,
        },
        surface: "rubber",
        color: painted.belt,
      },
      {
        id: "belt-rib",
        drawn: true,
        // In the copy's frame on the oval: +X points into the belt, +Y across
        // its width toward -Z and +Z along its travel toward +X.
        shape: {
          type: "box",
          width: BELT_RIB.height,
          height: beltWidth,
          depth: beltRadius,
        },
        surface: "rubber",
        color: painted.belt,
      },
      {
        id: "scanner-bed",
        shape: {
          type: "box",
          width: scannerLength,
          height: inlayProud,
          depth: scannerWidth,
        },
        surface: "glass",
        color: painted.scannerBed,
      },
      {
        id: "ledge",
        shape: {
          type: "box",
          width: length,
          height: { dimension: "ledgeThickness" },
          depth: ledgeDepth,
        },
        surface: "wood",
        color: painted.ledge,
      },
      {
        id: "bagging-hook",
        shape: {
          type: "path",
          radius: halfWire,
          round: true,
          points: [
            { x: halfLength, y: hookY, z: 0 },
            {
              center: { x: curlX, y: { operator: "+", left: hookY, right: baggingRadius } },
              radii: { x: baggingRadius, y: baggingRadius },
              from: -90,
              to: 0,
            },
          ],
        },
        surface: "steel",
        color: painted.hook,
      },
    ],
    // The belt is let into the top plate.
    fits: [{ parts: ["top", "belt"], depth: beltThickness }],
    connections: [
      {
        parent: { part: null },
        child: { part: "plinth", align: { y: "min" } },
      },
      {
        parent: { part: "plinth", align: { y: "max" } },
        child: { part: "body", align: { y: "min" } },
      },
      {
        parent: { part: "body", align: { y: "max" } },
        child: { part: "top", align: { y: "min" } },
      },
      // From the bagging end: the packing area, the scanner glass, then the belt.
      {
        parent: {
          part: "top",
          align: { x: "max", y: "max", z: "center" },
          offset: { x: { operator: "*", left: -1, right: packingLength }, y: inlayProud },
        },
        child: { part: "scanner-bed", align: { x: "max", y: "max", z: "center" } },
      },
      {
        parent: { part: "scanner-bed", align: { x: "min", y: "max", z: "center" } },
        child: { part: "belt", align: { x: "max", y: "max", z: "center" } },
      },
      {
        parent: { part: "top", align: { x: "center", y: "min", z: "max" } },
        child: { part: "ledge", align: { x: "center", y: "max", z: "min" } },
      },
      {
        parent: { part: null },
        child: { part: "belt-rib", align: { x: "min" } },
      },
    ],
    repeats: [
      {
        parts: ["belt-rib"],
        at: {
          part: "belt",
          align: { x: "center", y: "center", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: -1, z: 0 } },
        },
        course: {
          type: "oval",
          radius: beltRadius,
          lap: beltLap,
        },
        // Equal steps over the whole way round, by a hair closer than their pitch.
        spacing: { most: BELT_RIB.pitch },
        travels: { id: "band", by: { of: "run" }, step: BELT_RIB.pitch },
        sites: touching([
          {
            id: "slat",
            at: {
              part: null,
              facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
            },
            width: BELT_RIB.pitch,
            depth: beltWidth,
          },
        ]),
      },
    ],
    relations: [
      { type: "on", things: ["scanner-bed"], of: "top" },
      { type: "on", things: ["ledge"], of: "body" },
      // The belt is let into the top plate alone.
      { type: "apart", things: ["belt"], from: ["body"] },
    ],
    stands: true,
    sites: touching([
      {
        id: "belt",
        at: {
          part: "belt",
          align: { x: "center", y: "max", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: beltLength,
        depth: beltWidth,
      },
      {
        id: "scannerTop",
        at: {
          part: "scanner-bed",
          align: { x: "center", y: "max", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: scannerLength,
        depth: scannerWidth,
      },
      {
        id: "baggingHook",
        at: {
          part: "bagging-hook",
          axes: "model",
          offset: { x: hangX, y: { operator: "+", left: hookY, right: halfWire } },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "customerEdge",
        at: {
          part: "ledge",
          align: { x: "center", y: "max", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: length,
        depth: ledgeDepth,
      },
    ]),
    rig: { channels: [{ id: "run", unit: "m", range: null, rest: 0 }] },
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}

/** Pitch and raised height of the belt's moulded grip ribs, metres (estimated). */
const BELT_RIB = { pitch: 0.1, height: 0.001 } as const;
