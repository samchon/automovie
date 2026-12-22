import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import { authoredLimits } from "../household-geometry/authoredLimits";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { sum } from "../household-geometry/sum";
import { HAIR_CARE_UNITS } from "./HAIR_CARE_UNITS";

type Dimension = AutoMovieArchetypeHairCare.Dimension;
type Affordance = AutoMovieArchetypeHairCare.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const BRISTLE: string = "#201c1a";
const BODY: string = "#5a2a3a";

/** A paddle or round hairbrush lying along `+Z` on its handle. */
export function createHairbrush(
  params: AutoMovieArchetypeHairCare.IBrushParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, head, location, id, ...fixed } = params;
  const handleLength = quantity<Dimension>("handleLength");
  const handleThickness = quantity<Dimension>("handleThickness");
  const headLength = quantity<Dimension>("headLength");
  const headWidth = quantity<Dimension>("headWidth");
  const bristleLength = quantity<Dimension>("bristleLength");
  const radius = scaled(0.5, headWidth);
  const axis =
    head === "paddle"
      ? scaled(0.5, handleThickness)
      : sum<Dimension>(radius, bristleLength);
  const middle = sum<Dimension>(handleLength, scaled(0.5, headLength));
  const handle: Node<IAutoMovieModelElement> = {
    id: "handle",
    shape: {
      type: "oval",
      across: scaled(0.5, quantity<Dimension>("handleWidth")),
      along: scaled(0.5, handleThickness),
      sides: 16,
      latitudes: 3,
      from: { part: null, offset: { y: axis } },
      to: { part: null, offset: { y: axis, z: handleLength } },
      start: scaled(0.5, handleThickness),
    },
    color: BODY,
    surface: "plastic",
  };
  const parts: Node<IAutoMovieModelElement>[] = [handle];
  const connections: Node<IAutoMovieModelConnection>[] = [];
  let top: Node<IAutoMovieModelSite<Affordance>>;
  if (head === "paddle") {
    const headThickness = quantity<Dimension>("headThickness");
    const bristleTop = sum<Dimension>(
      scaled(0.5, headThickness),
      bristleLength,
    );
    parts.push(
      {
        id: "head",
        shape: {
          type: "extrusion",
          outer: [
            {
              center: { x: 0, y: 0 },
              radii: { x: radius, y: scaled(0.5, headLength) },
              from: 0,
              to: 360,
              segments: 24,
            },
          ],
          depth: headThickness,
        },
        color: BODY,
        surface: "plastic",
      },
      {
        id: "cushion",
        shape: {
          type: "ellipsoid",
          radii: {
            x: scaled(0.42, headWidth),
            y: scaled(0.5, headThickness),
            z: scaled(0.42, headLength),
          },
          latitudes: 6,
          longitudes: 20,
        },
        color: "#c9899b",
        surface: "rubber",
      },
    );
    connections.push(
      {
        parent: { part: null, offset: { y: axis, z: middle }, turn: { x: 90 } },
        child: { part: "head" },
      },
      {
        parent: {
          part: null,
          offset: { y: sum(axis, scaled(0.5, headThickness)), z: middle },
        },
        child: { part: "cushion" },
      },
    );
    for (const column of [-1, 0, 1])
      for (const row of [-2, -1, 0, 1, 2]) {
        const foot = {
          x: scaled(column * 0.22, headWidth),
          z: scaled(row * 0.13, headLength),
        };
        parts.push({
          id: `bristle-${column + 1}-${row + 2}`,
          shape: {
            type: "strut",
            radius: 0.001,
            round: true,
            from: { part: "cushion", offset: foot },
            to: { part: "cushion", offset: { ...foot, y: bristleTop } },
          },
          color: BRISTLE,
          surface: "plastic",
        });
      }
    top = {
      id: "bristleFace",
      kind: "surface",
      direction: "normal",
      at: { part: "cushion", offset: { y: bristleTop } },
      width: scaled(0.7, headWidth),
      depth: scaled(0.7, headLength),
    };
  } else {
    const barrelRadius = radius;
    parts.push({
      id: "barrel",
      shape: {
        type: "strut",
        radius: barrelRadius,
        from: { part: null, offset: { y: axis, z: handleLength } },
        to: {
          part: null,
          offset: { y: axis, z: sum(handleLength, headLength) },
        },
      },
      color: "#9a6b4a",
      surface: "wood",
    });
    const reach = sum<Dimension>(barrelRadius, bristleLength);
    const ways = [
      { x: 1, y: 0 },
      { x: -1, y: 0 },
      { x: 0, y: 1 },
      { x: 0, y: -1 },
    ] as const;
    for (const station of [1, 2, 3, 4, 5]) {
      const z = sum<Dimension>(handleLength, scaled(station / 6, headLength));
      ways.forEach((way, index) => {
        parts.push({
          id: `bristle-${station}-${index}`,
          shape: {
            type: "strut",
            radius: 0.001,
            from: { part: null, offset: { y: axis, z } },
            to: {
              part: null,
              offset: {
                x: scaled(way.x, reach),
                y: sum(axis, scaled(way.y, reach)),
                z,
              },
            },
          },
          color: BRISTLE,
          surface: "plastic",
        });
      });
    }
    top = {
      id: "bristleFace",
      kind: "surface",
      direction: "normal",
      at: { part: null, offset: { y: sum(axis, reach), z: middle } },
      width: headWidth,
      depth: headLength,
    };
  }
  const reasons: Partial<Record<Dimension, string>> = {
    handleLength: "The handle has a positive length.",
    handleWidth: "The handle has a positive width.",
    handleThickness: "The handle has a positive thickness.",
    headLength: "The head has a positive length.",
    headWidth: "The head has a positive width.",
    bristleLength: "The bristles have a positive length.",
    mass: "The brush has a positive mass.",
  };
  if (head === "paddle")
    reasons.headThickness = "The paddle head has a positive thickness.";
  return {
    type: "model",
    location,
    id: id ?? "hairCare",
    name: `${head} hairbrush`,
    draw: {
      family: "hairCare",
      units: HAIR_CARE_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "hairbrush",
          options: {
            hairbrush: { limits: authoredLimits(HAIR_CARE_UNITS, reasons) },
            hairdryer: {},
          },
        },
      },
    },
    parts,
    connections,
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "handle",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        grip: "power",
        aperture: handleThickness,
        length: handleLength,
      },
      top,
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
      rests: "plastic",
    },
  };
}
