import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeEarbuds } from "../../models/props/instrument/AutoMovieArchetypeEarbuds";
import { wornScale } from "../worn-shared/wornScale";
import { wornSection } from "../worn-shared/wornSection";
import { wornSize } from "../worn-shared/wornSize";
import { wornSub } from "../worn-shared/wornSub";
import { EARBUDS_LIMITS } from "./EARBUDS_LIMITS";
import { EARBUDS_UNITS } from "./EARBUDS_UNITS";

type Dimension = AutoMovieArchetypeEarbuds.Dimension;
type Affordance = AutoMovieArchetypeEarbuds.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const CASE: string = "#eceeee";

/** A rounded case with a hollow lid on a back hinge and two bud slots. */
export function createEarbudCase(
  params: AutoMovieArchetypeEarbuds.ICaseParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const caseWidth = wornSize("caseWidth");
  const caseHeight = wornSize("caseHeight");
  const caseDepth = wornSize("caseDepth");
  const lidHeight = wornSize("lidHeight");
  const slotDiameter = wornSize("slotDiameter");
  const halfWidth = wornScale(0.5, caseWidth);
  const halfDepth = wornScale(0.5, caseDepth);
  const chamfer = wornScale(0.25, caseDepth);
  const seam = wornSub(caseHeight, lidHeight);
  const wall = wornScale(0.25, lidHeight);
  const inner = wornSub(halfWidth, wall);
  const innerDepth = wornSub(halfDepth, wall);
  const slot = (side: "left" | "right"): Node<IAutoMovieModelElement> => ({
    id: `${side}SlotRim`,
    shape: {
      type: "torus",
      radius: wornScale(0.5, slotDiameter),
      tube: wornScale(0.125, lidHeight),
    },
    color: "#8a8d91",
  });
  const slotSite = (
    side: "leftSlot" | "rightSlot",
    x: 1 | -1,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id: side,
    kind: "socket",
    at: {
      part: null,
      offset: { x: wornScale(0.25 * x, caseWidth), y: seam },
      facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
  });
  return {
    type: "model",
    location,
    id: id ?? "earbudCase",
    name: "earbud case",
    draw: {
      family: "earbuds",
      units: EARBUDS_UNITS,
      seed,
      fixed,
      choices: { kind: { value: "chargingCase", options: EARBUDS_LIMITS } },
      constraints: [
        {
          terms: { caseHeight: 1, lidHeight: -2 },
          minimum: 0,
          reason: "The base is at least as tall as the lid.",
        },
        {
          terms: { caseWidth: 0.5, slotDiameter: -1, lidHeight: -0.5 },
          minimum: 0,
          reason: "Both slot rims lie inside the case and apart.",
        },
        {
          terms: { caseDepth: 0.5, slotDiameter: -0.5, lidHeight: -0.5 },
          minimum: 0,
          reason: "A slot rim lies inside the case's depth.",
        },
      ],
    },
    parts: [
      {
        id: "base",
        shape: {
          type: "loft",
          outer: [
            wornSection(0, halfWidth, halfDepth, chamfer),
            wornSection(seam, halfWidth, halfDepth, chamfer),
          ],
        },
        color: CASE,
        surface: "plastic",
      },
      slot("left"),
      slot("right"),
      {
        id: "lidWall",
        shape: {
          type: "loft",
          closed: true,
          outer: [
            wornSection(seam, halfWidth, halfDepth, chamfer),
            wornSection(wornSub(caseHeight, wall), halfWidth, halfDepth, chamfer),
          ],
          inner: [
            wornSection(seam, inner, innerDepth, wornScale(0.5, chamfer)),
            wornSection(wornSub(caseHeight, wall), inner, innerDepth, wornScale(0.5, chamfer)),
          ],
        },
        color: CASE,
        surface: "plastic",
      },
      {
        id: "lidTop",
        shape: {
          type: "loft",
          outer: [
            wornSection(wornSub(caseHeight, wall), halfWidth, halfDepth, chamfer),
            wornSection(caseHeight, inner, innerDepth, wornScale(0.5, chamfer)),
          ],
        },
        color: CASE,
        surface: "plastic",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { x: wornScale(0.25, caseWidth), y: seam } },
        child: { part: "leftSlotRim" },
      },
      {
        parent: { part: null, offset: { x: wornScale(-0.25, caseWidth), y: seam } },
        child: { part: "rightSlotRim" },
      },
    ],
    joints: [
      {
        id: "lid",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: seam, z: wornScale(-1, halfDepth) },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: wornSize("lidAngle"),
        carries: ["lidWall", "lidTop"],
        rides: null,
      },
    ],
    stands: true,
    sites: [
      {
        id: "caseGrip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: null,
          offset: { y: wornScale(0.5, seam) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: caseDepth,
        length: halfWidth,
      },
      slotSite("leftSlot", 1),
      slotSite("rightSlot", -1),
    ],
    physics: { mass: wornSize("mass"), material: "composite", acoustic: "plastic" },
  };
}
