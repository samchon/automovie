import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShavingRazor } from "../../models/props/tool/AutoMovieArchetypeShavingRazor";
import { touching } from "../contact-surfaces/touching";
import { GROOMING_PROP_DRAW_NAMES } from "./GROOMING_PROP_DRAW_NAMES";
import type { GroomingPropDrawDimension } from "./GroomingPropDrawDimension";
import { SHAVING_RAZOR_BUILD } from "./SHAVING_RAZOR_BUILD";
import { SHAVING_RAZOR_COLORS } from "./SHAVING_RAZOR_COLORS";
import { drawCareItem } from "./drawCareItem";

/**
 * A razor lying along `+Z` from its butt on a round handle, the cartridge's
 * shaving face up. The cartridge tilts back about its near lower edge.
 */
export function createShavingRazorArchetype(
  params: AutoMovieArchetypeShavingRazor.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShavingRazor.Affordance,
  GroomingPropDrawDimension
> {
  const length = { dimension: "length" } as const;
  const mass = { dimension: "mass" } as const;
  const width = { dimension: "width" } as const;
  const headLength = { dimension: "headLength" } as const;
  const headHeight = { dimension: "headHeight" } as const;
  const headWidth = { dimension: "headWidth" } as const;
  const handle = { operator: "-", left: length, right: headLength } as const;
  const radius = { operator: "*", left: 0.5, right: width } as const;
  const bladeRise = { dimension: "bladeRise" } as const;
  const blades: number = params.blades ?? BLADES;
  const build = { ...SHAVING_RAZOR_BUILD, ...params.build };
  const colors = { ...SHAVING_RAZOR_COLORS, ...params.colors };
  return {
    type: "model", location: params.location, id: params.id ?? "careItem",
    name: GROOMING_PROP_DRAW_NAMES.razor,
    draw: drawCareItem("razor", { pivot: PIVOT, bladeRise: BLADE_RISE, ...params }, seed),
    parts: [
      {
        id: "handle",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { y: radius } },
          to: {
            part: null,
            offset: { y: radius, z: handle },
          },
        },
        color: colors.handle,
      },
      {
        id: "head",
        shape: {
          type: "box",
          width: headWidth,
          height: headHeight,
          depth: headLength,
        },
        color: colors.cartridge,
      },
    ],
    groups: [{
      index: "blade",
      count: { name: "blades", value: blades, least: 1, reason: "The cartridge has a cutting edge." },
      atFirst: {
        parts: [
          {
            id: "blade",
            shape: {
              type: "box",
              width: { operator: "*", left: build.bladeLength, right: headWidth },
              height: bladeRise,
              depth: { operator: "*", left: build.bladeDepth, right: headLength },
            },
            color: colors.blades,
          },
        ],
        repeats: [
          {
            parts: ["blade"],
            at: { part: "head", align: { y: "max" } },
            course: {
              type: "line", along: "z", align: "center", space: "around",
              length: { operator: "*", left: build.bladeField, right: headLength },
            },
            count: blades,
          },
        ],
        connections: [{ parent: { part: null }, child: { part: "blade", align: { y: "min" } } }],
      },
      each: { carries: { pivot: ["blade-{blade}"] } },
    }],
    joints: [
      {
        // A staging turns the cartridge back when it leaves the skin.
        id: "pivot",
        kind: "hinge",
        at: {
          part: "head",
          align: { y: "min", z: "min" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: { dimension: "pivot" },
        carries: ["head"],
        rides: null,
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { z: length } },
        child: { part: "head", align: { y: "min", z: "max" } },
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: width,
        length: handle,
      },
      {
        id: "face",
        // At the blades' edges, which stand out of the cartridge.
        at: { part: "head", align: { y: "max" }, offset: { y: bladeRise } },
        width: headWidth,
        depth: headLength,
      },
    ]),
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
/** An estimated tilt and rise of a cartridge's blades, and their number. */
const PIVOT: number = 40;
const BLADE_RISE: number = 0.0003;

const BLADES: number = 3;
