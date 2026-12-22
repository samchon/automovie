import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeSpectacles } from "../../models/props/equipment/AutoMovieArchetypeSpectacles";
import { drawWearable } from "./drawWearable";

/** Lens swatch and opacity of each declared style. */
const LOOKS: Readonly<
  Record<AutoMovieArchetypeSpectacles.Style, { color: string; opacity: number }>
> = {
  eyeglasses: { color: "#1d1f22", opacity: 0.32 },
  sunglasses: { color: "#11151b", opacity: 0.85 },
};

/**
 * Spectacles standing on their lenses' lower edge, the front at Z zero and a
 * hinged temple back from each end of it.
 *
 * A short end piece joins each front corner to its hinge on the old temple
 * line; the temple itself turns from the hinge backward. The two hinges stand
 * half and one and a half temple thicknesses behind the front so folded
 * temples lie one behind the other.
 */
export function createSpectaclesArchetype(
  params: AutoMovieArchetypeSpectacles.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSpectacles.Affordance,
  AutoMovieArchetypeSpectacles.Dimension
> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;
  const thickness = { dimension: "thickness" } as const;
  const radius = { operator: "*", left: 0.5, right: thickness } as const;
  const temple = { operator: "*", left: 0.5, right: { operator: "-", left: width, right: thickness } } as const;
  const rear = { operator: "*", left: -1, right: depth } as const;
  const middle = { operator: "*", left: 0.7, right: height } as const;
  const half = { operator: "*", left: -0.5, right: thickness } as const;
  const threeHalves = { operator: "*", left: -1.5, right: thickness } as const;
  const look = LOOKS[params.style ?? "eyeglasses"];
  const temples = [
    {
      id: "leftTemple",
      end: "leftTempleEnd",
      hinge: "leftHinge",
      x: temple,
      hingeZ: half,
      axis: { x: 0, y: 1, z: 0 },
      out: { x: 1, y: 0, z: 0 },
    },
    {
      id: "rightTemple",
      end: "rightTempleEnd",
      hinge: "rightHinge",
      x: { operator: "*", left: -1, right: temple },
      hingeZ: threeHalves,
      axis: { x: 0, y: -1, z: 0 },
      out: { x: -1, y: 0, z: 0 },
    },
  ] as const;
  return {
    type: "model", id: params.id ?? "wearable", location: params.location,
    name: "spectacles",
    draw: drawWearable("spectacles", params, seed),
    parts: [
      {
        id: "front",
        shape: { type: "box", width, height, depth: thickness },
        color: look.color, opacity: look.opacity,
      },
      ...temples.flatMap(
        ({ id, end, hingeZ, x }) =>
          [
            {
              id: end,
              shape: {
                type: "strut",
                radius,
                from: {
                  part: "front",
                  align: { y: "min", z: "min" },
                  offset: { x, y: middle },
                },
                to: {
                  part: "front",
                  align: { y: "min", z: "min" },
                  offset: { x, y: middle, z: hingeZ },
                },
              },
              color: "#1d1f22",
            },
            {
              id,
              shape: {
                type: "strut",
                radius,
                from: { part: null, offset: { x, y: middle, z: hingeZ } },
                to: { part: null, offset: { x, y: middle, z: rear } },
              },
              color: "#1d1f22",
            },
          ] as const,
      ),
    ],
    connections: [
      { parent: { part: null }, child: { part: "front", align: { y: "min", z: "min" } } },
    ],
    joints: temples.map(
      ({ hinge, id, axis, x, hingeZ }) =>
        ({
          id: hinge,
          kind: "hinge",
          at: {
            part: "front",
            align: { y: "min", z: "min" },
            offset: { x, y: middle, z: hingeZ },
            axes: "model",
            facing: { out: axis, along: { x: 0, y: 0, z: -1 } },
          },
          travel: 90,
          carries: [id],
          rides: null,
        }) as const,
    ),
    sites: [
      {
        id: "hold",
        kind: "handle",
        symmetry: "none",
        at: { part: "front", facing: { out: { x: 0, y: 0, z: 1 } } },
        grip: "precision",
        aperture: thickness,
      },
      {
        id: "wear",
        kind: "socket",
        at: {
          part: "front",
          align: { y: "min", z: "min" },
          offset: { y: { operator: "*", left: 0.4, right: height } },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
      {
        id: "bridge",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "front",
          align: { y: "min", z: "max" },
          offset: { y: { operator: "*", left: 0.75, right: height } },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
      },
      {
        id: "rimLeft",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "front",
          align: { x: "max", y: "center" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
      },
      {
        id: "rimRight",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "front",
          align: { x: "min", y: "center" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
      },
      ...temples.flatMap(
        ({ id, hinge, out }) =>
          [
            {
              id: id === "leftTemple" ? "templeLeft" : "templeRight",
              kind: "handle",
              symmetry: "round",
              at: {
                part: id,
                align: { y: "center" },
                axes: "model",
                facing: { out, along: { x: 0, y: 0, z: -1 } },
              },
              grip: "precision",
              aperture: thickness,
              rides: hinge,
            },
            {
              id: id === "leftTemple" ? "templeTipLeft" : "templeTipRight",
              kind: "handle",
              symmetry: "round",
              at: {
                part: id,
                align: { y: "max" },
                axes: "model",
                facing: { out, along: { x: 0, y: 0, z: -1 } },
              },
              grip: "precision",
              aperture: thickness,
              rides: hinge,
            },
          ] as const,
      ),
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
