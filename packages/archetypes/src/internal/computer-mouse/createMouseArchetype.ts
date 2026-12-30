import type {
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeComputerMouse } from "../../models/props/instrument/AutoMovieArchetypeComputerMouse";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { roundedOutline } from "../device-parts/roundedOutline";
import { MOUSE_BUILD } from "./MOUSE_BUILD";
import { MOUSE_COLORS } from "./MOUSE_COLORS";
import { MOUSE_UNITS } from "./MOUSE_UNITS";

/** A mouse whose buttons and wheel point `+Z`, or the flat pad it slides on. */
export function createMouseArchetype(
  params: AutoMovieArchetypeComputerMouse.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeComputerMouse.Affordance,
  Dimension
> {
  const {
    heel,
    plates,
    nose,
    flank,
    hold,
    palm,
    slide,
    wheel,
    corner,
  } = {
    ...MOUSE_BUILD,
    ...params.build,
  };
  const colors = { ...MOUSE_COLORS, ...params.colors };
  const { thickness, finger } = plates;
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
        terms: { height: thickness, clickTravel: -1 },
        minimum: 0,
        reason: "A click is shorter than the button plate is thick.",
      },
      {
        terms: { width: finger.across, wheelWidth: scaled<never>(-0.5, wheel.slot) },
        minimum: 0,
        reason: "The wheel leaves a button on each side of it.",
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
          roundedOutline(padWidth, padDepth, scaled(corner, padDepth)),
          padThickness,
          colors.pad,
        ),
      ],
      connections: [
        placeAt("pad", { y: scaled(0.5, padThickness) }, undefined, { x: 90 }),
      ],
      sites: touching([
        {
          id: "padTop",
          at: {
            part: "pad",
            align: { z: "min" },
            axes: "model",
            facing: up,
          },
          width: padWidth,
          depth: padDepth,
        },
      ]),
      physics: { mass, material: "composite", acoustic: "plastic" },
    };

  const shell = [...heel, plates.back, plates.front, nose];
  const across = (share: Bind): Bind => scaled(share, width);
  const plateInner = scaled(0.5, scaled(wheel.slot, wheelWidth));
  /** Half round of the plate from its wheel side to its outer side. */
  const plateSection = (
    side: 1 | -1,
    { z, top, height: share }: AutoMovieArchetypeComputerMouse.ISection,
  ): readonly Point[] => {
    const low = sum(scaled(share, height), clickTravel);
    const thick = scaled(thickness, height);
    const middle = sum(low, scaled(0.5, thick));
    const high = sum(low, thick);
    const point = (x: Bind, y: Bind): Point => ({
      x: scaled(side, x),
      y,
      z: scaled(z, length),
    });
    return [
      point(plateInner, low),
      point(across(top), low),
      point(across(top), middle),
      point(across(plates.shoulder), high),
      point(plateInner, high),
    ];
  };
  /** The place on a part's top straight below a point over the mouse. */
  const onTop = (part: string, x: Bind, z: number) => ({
    part,
    axes: "model" as const,
    cast: {
      from: {
        part: null,
        offset: { x: across(x), y: scaled(2, height), z: scaled(z, length) },
      },
      toward: { x: 0, y: -1, z: 0 },
    },
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "mouse",
    name: "computer mouse",
    draw,
    // The wheel turns clear of the desk. The shell starts on it, at height zero:
    // `stands` would lift the mouse onto a wheel that reaches lower.
    relations: [{ type: "above", things: ["wheelRim"] }],
    fits: [
      {
        parts: ["body", "wheelRim"],
        depth: {
          operator: "max",
          left: 0,
          right: difference(
            difference(scaled(2, wheelRadius), scaled(wheel.proud, wheelRadius)),
            sum(scaled(thickness, height), clickTravel),
          ),
        },
      },
    ],
    parts: [
      {
        id: "body",
        shape: {
          type: "loft",
          outer: shell.map(({ z, side, top, height: share }) => {
            const right = [
              ...flank.map((at) => ({
                x: sum(scaled(at.side, across(side)), scaled(at.top, across(top))),
                y: at.height,
              })),
              { x: across(top), y: 1 },
            ];
            return [
              ...right,
              ...right.map(({ x, y }) => ({ x: scaled(-1, x), y })).reverse(),
            ].map(
              ({ x, y }): Point => ({
                x,
                y: scaled(y, scaled(share, height)),
                z: scaled(z, length),
              }),
            );
          }),
        },
        color: colors.body,
      },
      ...(["left", "right"] as const).map((side) => ({
        id: `${side}ButtonPlate`,
        shape: {
          type: "loft" as const,
          outer: [plates.back, plates.front].map((end) =>
            plateSection(side === "left" ? 1 : -1, end),
          ),
        },
        color: colors.button,
      })),
      roundPart("wheelRim", wheelRadius, wheelWidth, colors.wheel),
    ],
    connections: [
      {
        parent: {
          ...onTop("leftButtonPlate", finger.across, wheel.along),
          offset: {
            x: across(scaled<never>(-1, finger.across)),
            y: difference(scaled(wheel.proud, wheelRadius), wheelRadius),
          },
          turn: { z: 90 },
        },
        child: { part: "wheelRim", align: { y: "center" } },
      },
    ],
    joints: [
      ...(["left", "right"] as const).map((side) => ({
        id: `${side}Button` as const,
        kind: "slider" as const,
        axis: PRESSED,
        label: "button",
        at: {
          ...onTop(
            `${side}ButtonPlate`,
            side === "left" ? finger.across : scaled<never>(-1, finger.across),
            finger.along,
          ),
          facing: up,
        },
        travel: clickTravel,
        carries: [`${side}ButtonPlate`],
        rides: null,
      })),
      {
        id: "scrollWheel",
        kind: "hinge",
        endless: true,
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
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: {
          ...onTop("body", 0, hold.along),
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: width,
        length: scaled(hold.length, length),
      },
      {
        id: "palmRest",
        at: {
          ...onTop("body", 0, palm.along),
          facing: up,
        },
        width: across(palm.width),
        depth: scaled(palm.length, length),
      },
      {
        id: "baseSlide",
        at: {
          part: "body",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: across(slide.width),
        depth: scaled(slide.length, length),
      },
    ]),
    rig: { symmetries: sidesAlike([["leftButton", "rightButton"]]) },
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
type Dimension = AutoMovieArchetypeComputerMouse.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Point = IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, Dimension>;
