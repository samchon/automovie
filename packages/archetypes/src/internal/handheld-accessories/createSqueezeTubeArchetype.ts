import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSqueezeTube } from "../../models/props/container/AutoMovieArchetypeSqueezeTube";
import type { AutoMovieArchetypeCareItem } from "../../models/props/equipment/AutoMovieArchetypeCareItem";
import { touching } from "../contact-surfaces/touching";
import { GROOMING_PROP_DRAW_NAMES } from "./GROOMING_PROP_DRAW_NAMES";
import { SQUEEZE_TUBE_COLORS } from "./SQUEEZE_TUBE_COLORS";
import { drawCareItem } from "./drawCareItem";

/** A squeeze tube laid along `+Z` with its base end at Z zero. */
export function createSqueezeTubeArchetype(
  params: AutoMovieArchetypeSqueezeTube.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSqueezeTube.Affordance,
  AutoMovieArchetypeCareItem.Dimension
> {
  const colors = { ...SQUEEZE_TUBE_COLORS, ...params.colors };
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const mass = { dimension: "mass" } as const;
  const capLength = { dimension: "capLength" } as const;
  const capDiameter = { dimension: "capDiameter" } as const;
  const capTravel = { dimension: "capTravel" } as const;
  const body = { operator: "-", left: length, right: capLength } as const;
  const cap = { operator: "*", left: 0.5, right: capDiameter } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "careItem",
    name: GROOMING_PROP_DRAW_NAMES.tube,
    draw: drawCareItem("tube", params, seed),
    parts: [
      {
        id: "body",
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: width },
          from: { part: null },
          to: { part: null, offset: { z: body } },
        },
        color: colors.body,
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
      {
        id: "cap",
        shape: {
          type: "strut",
          radius: cap,
          from: { part: "body", align: { y: "max" } },
          to: { part: "body", align: { y: "max" }, offset: { y: capLength } },
        },
        color: colors.cap,
      },
    ],
    stands: true,
    joints: [
      {
        id: "cap",
        kind: "hinge",
        at: {
          part: "body",
          align: { y: "max" },
          axes: "model",
          offset: { z: { operator: "*", left: 0.5, right: capLength } },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        aperture: capDiameter,
        travel: capTravel,
        carries: ["cap"],
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "body",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: width,
        length: body,
      },
      {
        id: "face",
        at: {
          part: "body",
          align: { y: "max" },
          axes: "model",
          offset: { z: capLength },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
