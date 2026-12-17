import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeFireExtinguisher } from "../../props/equipment/AutoMovieArchetypeFireExtinguisher";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";
import { FIRE_EXTINGUISHER_SIZE } from "./FIRE_EXTINGUISHER_SIZE";

/** The valve's and the levers' height above the cylinder's shoulder. */
const HEAD: number = 0.08;

/** The valve's depth along `Z`. */
const VALVE: number = 0.04;

/** The length of the carrying handle, the lever above it, and their middle. */
const HANDLE: number = 0.11;
const HANDLE_AT: number = -0.035;

/** How far the carrying handle runs behind the valve, free for the hand. */
const FREE: number = HANDLE / 2 - HANDLE_AT - VALVE / 2;

const BLACK: string = "#2a2a2a";

/**
 * A stored-pressure fire extinguisher standing on its base: a cylinder, a valve
 * on its shoulder, the carrying handle and the lever behind the valve, the
 * safety pin across it and the horn ahead of it.
 */
export function createFireExtinguisherArchetype(
  params: AutoMovieArchetypeFireExtinguisher.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeFireExtinguisher.Affordance,
  AutoMovieArchetypeFireExtinguisher.Dimension
> {
  const { height, diameter, mass, lever, pin } = FIRE_EXTINGUISHER_SIZE;
  const shoulder = { part: "cylinder", align: { y: "max" } } as const;
  return readArchetypeOperation(
    AutoMovieArchetype.compile({
      id: params.id ?? "extinguisher",
      name: "fire extinguisher",
      dimensions: {
        family: "fireExtinguisher",
        values: { height, diameter, mass },
        choices: {},
        bands: {},
        figures: {},
        units: { height: "m", diameter: "m", mass: "kg" },
      },
      parts: [
        {
          id: "cylinder",
          shape: {
            type: "cylinder",
            radius: diameter / 2,
            height: height - HEAD,
          },
          color: "#b3201b",
        },
        {
          id: "valve",
          shape: { type: "box", width: 0.03, height: 0.04, depth: VALVE },
          color: "#3a3a3a",
        },
        {
          id: "handle",
          shape: { type: "box", width: 0.025, height: 0.012, depth: HANDLE },
          color: BLACK,
        },
        {
          id: "lever",
          shape: { type: "box", width: 0.025, height: 0.01, depth: HANDLE },
          color: BLACK,
        },
        {
          id: "pin",
          shape: {
            type: "strut",
            radius: 0.003,
            from: { ...shoulder, offset: { x: -0.02, y: 0.055, z: 0.01 } },
            to: { ...shoulder, offset: { x: 0.02, y: 0.055, z: 0.01 } },
          },
          color: "#c9ccd0",
        },
        {
          id: "horn",
          shape: {
            type: "strut",
            radius: 0.01,
            from: { ...shoulder, offset: { y: 0.04, z: 0.02 } },
            to: { ...shoulder, offset: { y: 0.03, z: 0.09 } },
          },
          color: BLACK,
        },
      ],
      connections: [
        {
          parent: { part: null },
          child: { part: "cylinder", align: { y: "min" } },
        },
        { parent: shoulder, child: { part: "valve", align: { y: "min" } } },
        {
          parent: { ...shoulder, offset: { y: 0.045, z: HANDLE_AT } },
          child: { part: "handle" },
        },
        {
          parent: { ...shoulder, offset: { y: 0.07, z: HANDLE_AT } },
          child: { part: "lever" },
        },
      ],
      joints: [
        {
          id: "lever",
          kind: "hinge",
          at: {
            ...shoulder,
            offset: { y: 0.07, z: 0.015 },
            facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } },
          },
          travel: lever,
          carries: ["lever"],
        },
        {
          // The lever's free end, pressed with it.
          id: "leverTip",
          kind: "button",
          at: { ...shoulder, offset: { y: 0.075, z: -0.08 } },
          carries: [],
          rides: "lever",
        },
        {
          id: "pin",
          kind: "slider",
          at: { ...shoulder, offset: { x: 0.02, y: 0.055, z: 0.01 } },
          travel: pin,
          carries: ["pin"],
        },
      ],
      sites: [
        {
          // The hand closes on the handle clear of the valve and the pin's ring.
          id: "handle",
          kind: "handle",
          symmetry: "none",
          at: {
            part: "handle",
            align: { y: "min", z: "min" },
            offset: { z: FREE / 2 },
            facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
          },
          grip: "power",
          aperture: 0.03,
          length: FREE,
        },
        {
          id: "ring",
          kind: "handle",
          symmetry: "round",
          at: { ...shoulder, offset: { x: 0.035, y: 0.055, z: 0.01 } },
          rides: "pin",
          grip: "precision",
          aperture: 0.025,
          length: 0.025,
        },
        {
          id: "nozzle",
          kind: "socket",
          at: {
            part: "horn",
            align: { y: "max" },
            axes: "model",
            facing: { out: { x: 0, y: 0, z: 1 } },
          },
        },
      ],
      physics: { mass, material: "steel" },
    }),
  );
}
