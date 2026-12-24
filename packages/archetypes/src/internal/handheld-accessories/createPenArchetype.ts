import type { StationeryDrawDimension } from "./StationeryDrawDimension";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypePen } from "../../models/props/equipment/AutoMovieArchetypePen";
import { touching } from "../contact-surfaces/touching";
import { STATIONERY_DRAW_NAMES } from "./STATIONERY_DRAW_NAMES";
import { drawStationery } from "./drawStationery";

/** An authored ballpoint's point and the hold behind its tip, metres. */
const POINT = { pointLength: 0.012, tipDiameter: 0.001, pinch: 0.03 } as const;

/**
 * A round pen lying along `+Z`, its writing tip at the far end. A click
 * pen adds the button, its joint and its share of the mass together.
 */
export function createPenArchetype(
  params: AutoMovieArchetypePen.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePen.Affordance,
  StationeryDrawDimension
> {
  const length = { dimension: "length" } as const;
  const thickness = { dimension: "thickness" } as const;
  const mass = { dimension: "mass" } as const;
  const { location, id, clickButton, ...barrel } = params;
  const draw = drawStationery(
    "pen",
    {
      ...POINT,
      ...barrel,
      clickLength: clickButton?.length,
      clickDiameter: clickButton?.diameter,
      clickTravel: clickButton?.travel,
    },
    seed,
  );
  const radius = { operator: "*", left: 0.5, right: thickness } as const;
  const tip = { part: "point", align: { y: "max" }, axes: "model" } as const;
  const pointLength = { dimension: "pointLength" } as const;
  const clicks = clickButton !== undefined;
  return {
    type: "model", location, id: id ?? "stationery",
    name: STATIONERY_DRAW_NAMES.pen,
    draw,
    parts: [
      {
        id: "barrel",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: {
            part: null,
            offset: {
              z: { operator: "-", left: length, right: pointLength },
            },
          },
        },
        color: "#2a4d8f",
      },
      {
        id: "point",
        shape: {
          type: "tube",
          segments: 16,
          stations: [
            { y: 0, outer: radius },
            {
              y: pointLength,
              outer: {
                operator: "*",
                left: 0.5,
                right: { dimension: "tipDiameter" },
              },
            },
          ],
        },
        color: "#c9ccd0",
      },
      ...(clicks
        ? [
            {
              id: "clickButton",
              shape: {
                type: "strut",
                radius: {
                  operator: "*",
                  left: 0.5,
                  right: { dimension: "clickDiameter" },
                },
                from: { part: "barrel", align: { y: "min" } },
                to: {
                  part: null,
                  offset: {
                    z: {
                      operator: "*",
                      left: -1,
                      right: { dimension: "clickLength" },
                    },
                  },
                },
              },
              color: "#c9ccd0",
            } as const,
          ]
        : []),
    ],
    connections: [
      {
        parent: { part: "barrel", align: { y: "max" } },
        child: { part: "point", align: { y: "min" } },
      },
    ],
    joints: clicks
      ? [
          {
            id: "clickButton",
            kind: "button",
            at: {
              part: "clickButton",
              align: { y: "max" },
              axes: "model",
              facing: { out: { x: 0, y: 0, z: -1 } },
            },
            travel: { dimension: "clickTravel" },
            carries: ["clickButton"],
            rides: null,
          },
        ]
      : [],
    stands: true,
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          ...tip,
          offset: {
            z: { operator: "*", left: -1, right: { dimension: "pinch" } },
          },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: thickness,
      },
      {
        id: "face",
        kind: "surface",
        direction: "along",
        at: { ...tip, facing: { out: { x: 0, y: 0, z: 1 } } },
      },
      ...(clicks
        ? [
            {
              id: "clickButtonPad",
              kind: "surface",
              at: {
                part: "clickButton",
                align: { y: "max" },
                axes: "model",
                facing: { out: { x: 0, y: 0, z: -1 } },
              },
              width: { dimension: "clickDiameter" },
              depth: { dimension: "clickDiameter" },
            } as const,
          ]
        : []),
    ]),
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
