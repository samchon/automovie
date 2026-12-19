import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeHoseLine } from "../../models/props/equipment/AutoMovieArchetypeHoseLine";
import { combine } from "../model-laws/combine";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";
import { HOSE_LINE_SIZE } from "./HOSE_LINE_SIZE";

/** The nozzle's radius and the length of it the operator holds, metres. */
const NOZZLE: number = 0.035;
const HOLD: number = 0.1;

/** The bail's bar above the nozzle's axis and behind its tip, metres. */
const BAIL_HEIGHT: number = 0.06;
const BAIL_SETBACK: number = 0.08;

/** The run of hose the backup member holds, metres. */
const BACKUP: number = 0.3;

const CANVAS: string = "#d8c9a3";

/**
 * A straight run of charged hose along `+Z` ending in a nozzle.
 *
 * The operator holds the nozzle's rear, clear behind the bail the free hand
 * hooks. The line bends at that hold: about the vertical and, riding that, about
 * the level across. The nozzle so aims while the run behind it, with the
 * backup's grip, keeps its place.
 */
export function createHoseLineArchetype(
  params: AutoMovieArchetypeHoseLine.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeHoseLine.Affordance,
  AutoMovieArchetypeHoseLine.Dimension
> {
  const { bore, outer, length, nozzle, spacing, flex, bail, mass } =
    HOSE_LINE_SIZE;
  const start: number = combine([1, length], [-1, nozzle]);
  const bend = {
    part: null,
    offset: { z: combine([1, start], [0.5, HOLD]) },
  } as const;
  const radius: number = combine([0.5, outer]);
  const level = {
    out: { x: 0, y: 1, z: 0 },
    along: { x: 0, y: 0, z: 1 },
  } as const;
  const across = {
    out: { x: 1, y: 0, z: 0 },
    along: { x: 0, y: 0, z: 1 },
  } as const;
  // The nozzle's two ends, read in the model's axes.
  const muzzle = { part: "nozzle", align: { y: "max" }, axes: "model" } as const;
  const shutoff = { part: "nozzle", align: { y: "min" }, axes: "model" } as const;
  return readArchetypeOperation(
    AutoMovieArchetype.compile({
      id: params.id ?? "hose",
      name: "hose line",
      dimensions: {
        family: "hoseLine",
        values: { bore, length, mass },
        choices: {},
        bands: {},
        figures: {},
        units: { bore: "m", length: "m", mass: "kg" },
      },
      parts: [
        {
          id: "hose",
          shape: {
            type: "strut",
            radius,
            from: { part: null },
            to: bend,
          },
          color: CANVAS,
        },
        {
          id: "lead",
          shape: {
            type: "strut",
            radius,
            from: bend,
            to: { part: null, offset: { z: start } },
          },
          color: CANVAS,
        },
        {
          id: "knuckle",
          shape: { type: "sphere", radius },
          color: CANVAS,
        },
        {
          id: "nozzle",
          shape: {
            type: "strut",
            radius: NOZZLE,
            from: { part: "lead", align: { y: "max" } },
            to: { part: null, offset: { z: length } },
          },
          color: "#3d3d3d",
        },
        {
          id: "bailBar",
          shape: { type: "box", width: 0.09, height: 0.01, depth: 0.01 },
          color: "#b8b8b8",
        },
      ],
      connections: [
        { parent: bend, child: { part: "knuckle" } },
        {
          parent: {
            ...muzzle,
            offset: { y: BAIL_HEIGHT, z: -BAIL_SETBACK },
            facing: { out: { x: 0, y: 1, z: 0 } },
          },
          child: { part: "bailBar" },
        },
      ],
      joints: [
        {
          id: "flex",
          kind: "wheel",
          at: bend,
          travel: flex,
          carries: ["knuckle"],
        },
        {
          id: "flexPitch",
          kind: "wheel",
          at: { ...bend, facing: across },
          travel: flex,
          carries: ["hose"],
          rides: "flex",
        },
        {
          id: "bail",
          kind: "hinge",
          at: {
            ...muzzle,
            offset: { y: NOZZLE, z: -BAIL_SETBACK },
            facing: across,
          },
          travel: bail,
          carries: ["bailBar"],
        },
      ],
      sites: [
        {
          id: "nozzle",
          kind: "handle",
          symmetry: "round",
          at: { ...bend, facing: level },
          grip: "power",
          aperture: combine([2, NOZZLE]),
          length: HOLD,
        },
        {
          id: "bailTip",
          kind: "handle",
          symmetry: "none",
          at: { part: "bailBar" },
          grip: "hook",
          aperture: 0.01,
          length: 0.09,
        },
        {
          id: "backup",
          kind: "handle",
          symmetry: "round",
          at: { ...shutoff, offset: { z: -spacing }, facing: level },
          rides: "flexPitch",
          grip: "power",
          aperture: outer,
          length: BACKUP,
        },
        {
          id: "tip",
          kind: "socket",
          at: { ...muzzle, facing: { out: { x: 0, y: 0, z: 1 } } },
        },
      ],
      physics: { mass, material: "rubber" },
    }),
  );
}
