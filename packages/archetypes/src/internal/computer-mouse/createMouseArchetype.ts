import type {
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeComputerMouse } from "../../models/props/instrument/AutoMovieArchetypeComputerMouse";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { roundedOutline } from "../device-parts/roundedOutline";
import { MOUSE_UNITS } from "./MOUSE_UNITS";

type Dimension = AutoMovieArchetypeComputerMouse.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Point = IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, Dimension>;

/** The button plates' two ends, and the shell's height below each. */
const PLATE = [
  { z: 0.11, height: 0.75 },
  { z: 0.49, height: 0.37 },
] as const;

/**
 * Cross sections of the shell from the heel to the nose, as shares of the
 * length, half width and height.
 *
 * The top rises to the palm, steps down where the buttons begin and falls under
 * them. A section stands at each end of the plates, so they lie on the shell.
 */
const SHELL = [
  { z: -0.5, side: 0.3, top: 0.14, height: 0.4 },
  { z: -0.4, side: 0.43, top: 0.2, height: 0.8 },
  { z: -0.15, side: 0.5, top: 0.22, height: 1 },
  { z: 0.08, side: 0.48, top: 0.22, height: 0.92 },
  { z: 0.1, side: 0.47, top: 0.43, height: 0.76 },
  ...PLATE.map(({ z, height }) => ({ z, side: 0.47, top: 0.43, height })),
  { z: 0.5, side: 0.47, top: 0.43, height: 0.36 },
] as const;

/** A mouse whose buttons and wheel point `+Z`, or the flat pad it slides on. */
export function createMouseArchetype(
  params: AutoMovieArchetypeComputerMouse.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeComputerMouse.Affordance,
  Dimension
> {
  const width = quantity<Dimension>("width");
  const length = quantity<Dimension>("length");
  const height = quantity<Dimension>("height");
  const wheelRadius = quantity<Dimension>("wheelRadius");
  const wheelWidth = quantity<Dimension>("wheelWidth");
  const clickTravel = quantity<Dimension>("clickTravel");
  const padWidth = quantity<Dimension>("padWidth");
  const padDepth = quantity<Dimension>("padDepth");
  const padThickness = quantity<Dimension>("padThickness");
  const mass = quantity<Dimension>("mass");
  const draw = authoredKindDraw<Dimension, AutoMovieArchetypeComputerMouse.Kind>(
    "computerMouse",
    MOUSE_UNITS,
    {
      mouse: [
        "width",
        "length",
        "height",
        "wheelRadius",
        "wheelWidth",
        "clickTravel",
        "mass",
      ],
      mousepad: ["padWidth", "padDepth", "padThickness", "mass"],
    },
    params.kind,
    params,
    seed,
    [
      {
        terms: { height: 0.12, clickTravel: -1 },
        minimum: 0,
        reason: "A click is shorter than the button plate is thick.",
      },
      {
        terms: { width: 0.3, wheelWidth: -1 },
        minimum: 0,
        reason: "The wheel leaves a button on each side of it.",
      },
      {
        terms: { height: 0.73, clickTravel: 1, wheelRadius: -1.75 },
        minimum: 0,
        reason: "The wheel turns above the desk.",
      },
    ],
  );
  const up = {
    out: { x: 0, y: 1, z: 0 },
    along: { x: 1, y: 0, z: 0 },
  } as const;
  if (params.kind === "mousepad")
    return {
      type: "model",
      location: params.location,
      id: params.id ?? "mousepad",
      name: "mousepad",
      draw,
      stands: true,
      parts: [
        extrudedPart(
          "pad",
          roundedOutline(padWidth, padDepth, scaled(0.06, padDepth)),
          padThickness,
          "#25282d",
        ),
      ],
      connections: [
        placeAt("pad", { y: scaled(0.5, padThickness) }, undefined, { x: 90 }),
      ],
      sites: [
        {
          id: "padSurface",
          kind: "surface",
          direction: "normal",
          at: {
            part: "pad",
            align: { z: "min" },
            axes: "model",
            facing: up,
          },
          width: padWidth,
          depth: padDepth,
        },
      ],
      physics: { mass, material: "composite", acoustic: "plastic" },
    };

  const across = (share: number): Bind => scaled(share, width);
  const plateInner = scaled(0.7, wheelWidth);
  /** Half round of the plate from its wheel side to its outer side. */
  const plateSection = (
    side: 1 | -1,
    { z, height: share }: (typeof PLATE)[number],
  ): readonly Point[] => {
    const low = sum(scaled(share, height), clickTravel);
    const middle = sum(scaled(share + 0.06, height), clickTravel);
    const high = sum(scaled(share + 0.12, height), clickTravel);
    const point = (x: Bind, y: Bind): Point => ({
      x: scaled(side, x),
      y,
      z: scaled(z, length),
    });
    return [
      point(plateInner, low),
      point(across(0.43), low),
      point(across(0.43), middle),
      point(across(0.37), high),
      point(plateInner, high),
    ];
  };
  const wheelHeight = difference(
    sum(scaled(0.73, height), clickTravel),
    scaled(0.75, wheelRadius),
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "mouse",
    name: "computer mouse",
    draw,
    stands: true,
    parts: [
      {
        id: "body",
        shape: {
          type: "loft",
          outer: SHELL.map(({ z, side, top, height: share }) => {
            const flank = [
              { x: 0.88 * side, y: 0 },
              { x: side, y: 0.3 },
              { x: 0.97 * side, y: 0.65 },
              { x: 0.3 * side + 0.7 * top, y: 0.9 },
              { x: top, y: 1 },
            ];
            return [
              ...flank,
              ...flank.map(({ x, y }) => ({ x: -x, y })).reverse(),
            ].map(
              ({ x, y }): Point => ({
                x: across(x),
                y: scaled(y * share, height),
                z: scaled(z, length),
              }),
            );
          }),
        },
        color: "#2c2f33",
      },
      ...(["left", "right"] as const).map((side) => ({
        id: `${side}ButtonPlate`,
        shape: {
          type: "loft" as const,
          outer: PLATE.map((end) => plateSection(side === "left" ? 1 : -1, end)),
        },
        color: "#44484f",
      })),
      roundPart("wheelRim", wheelRadius, wheelWidth, "#8a8f96"),
    ],
    connections: [
      placeAt(
        "wheelRim",
        { y: wheelHeight, z: scaled(0.25, length) },
        { y: "center" },
        { z: 90 },
      ),
    ],
    joints: [
      ...(["left", "right"] as const).map((side) => ({
        id: `${side}Button` as const,
        kind: "button" as const,
        at: {
          part: `${side}ButtonPlate`,
          offset: {
            x: across(side === "left" ? 0.24 : -0.24),
            y: sum(scaled(0.62, height), clickTravel),
            z: scaled(0.36, length),
          },
          facing: up,
        },
        travel: clickTravel,
        carries: [`${side}ButtonPlate`],
        rides: null,
      })),
      {
        id: "scrollWheel",
        kind: "crank",
        at: {
          part: "wheelRim",
          align: { y: "center" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          axes: "model",
        },
        radius: wheelRadius,
        carries: ["wheelRim"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "bodyGrip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "body",
          offset: { y: height, z: scaled(-0.1, length) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: width,
        length: scaled(0.5, length),
      },
      {
        id: "palmRest",
        kind: "surface",
        direction: "normal",
        at: {
          part: "body",
          offset: { y: height, z: scaled(-0.15, length) },
          facing: up,
        },
        width: across(0.44),
        depth: scaled(0.3, length),
      },
      {
        id: "baseSlide",
        kind: "surface",
        direction: "normal",
        at: {
          part: "body",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: across(0.7),
        depth: scaled(0.8, length),
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
