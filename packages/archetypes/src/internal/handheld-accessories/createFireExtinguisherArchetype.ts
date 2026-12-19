import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeFireExtinguisher } from "../../models/props/equipment/AutoMovieArchetypeFireExtinguisher";
import { combine } from "../model-laws/combine";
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
const FREE: number = combine([0.5, HANDLE], [-1, HANDLE_AT], [-0.5, VALVE]);

/** The heights of the carrying handle's and the lever's middles, and each one's
 * thickness. */
const GRIP_AT: number = 0.045;
const GRIP: number = 0.012;
const LEVER_AT: number = 0.07;
const LEVER: number = 0.01;

/** From the carrying handle's underside to the lever's top, what one hand
 * squeezes together. */
const SQUEEZED: number = combine(
  [1, LEVER_AT],
  [0.5, LEVER],
  [-1, GRIP_AT],
  [0.5, GRIP],
);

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
            radius: combine([0.5, diameter]),
            height: combine([1, height], [-1, HEAD]),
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
          shape: { type: "box", width: 0.025, height: GRIP, depth: HANDLE },
          color: BLACK,
        },
        {
          id: "lever",
          shape: { type: "box", width: 0.025, height: LEVER, depth: HANDLE },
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
          parent: { ...shoulder, offset: { y: GRIP_AT, z: HANDLE_AT } },
          child: { part: "handle" },
        },
        {
          parent: { ...shoulder, offset: { y: LEVER_AT, z: HANDLE_AT } },
          child: { part: "lever" },
        },
      ],
      joints: [
        {
          id: "lever",
          kind: "hinge",
          at: {
            ...shoulder,
            offset: { y: LEVER_AT, z: 0.015 },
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
          // One hand squeezes the lever to the carrying handle, the palm on the
          // lever and the fingers under the handle, clear of the valve and the
          // pin's ring: Buckeye's and Amerex's operating steps squeeze the lever
          // of the valve's handle pair to discharge (Amerex owner's manual
          // 05602). The point is the middle of the pair.
          id: "handle",
          kind: "handle",
          symmetry: "none",
          at: {
            part: "handle",
            align: { y: "min", z: "min" },
            offset: { y: combine([0.5, SQUEEZED]), z: combine([0.5, FREE]) },
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
          },
          grip: "power",
          aperture: SQUEEZED,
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
