import { STAGE_BLADE_LENGTHS } from "./STAGE_BLADE_LENGTHS";
import { STAGE_BLADE_UNITS } from "./STAGE_BLADE_UNITS";
import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStageBladeProp";
import { authoredLimit } from "../authored-measures/authoredLimit";
import type { IStageBladeProfile } from "./IStageBladeProfile";
import { STAGE_BLADE_GUARD_DEPTH } from "./STAGE_BLADE_GUARD_DEPTH";
import { STAGE_BLADE_PROFILES } from "./STAGE_BLADE_PROFILES";
import { STAGE_PRACTICE_SWORD_PROP_EDGE } from "./STAGE_PRACTICE_SWORD_PROP_EDGE";

/**
 * A padded blade standing on its handle's end: a grip, a round shaft and a ball
 * at the tip. A longsword has a crossguard and every other silhouette a round
 * one, with a knuckle bow on the sabre and a binding on the shinai.
 */
export function createStageBladePropArchetype(
  params: AutoMovieArchetypeStageBladeProp.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageBladeProp.Affordance,
  AutoMovieArchetypeStageBladeProp.Dimension
> {
  const { kind, length } = params;
  const draw = {
    family: "stageBladeProp", units: STAGE_BLADE_UNITS, seed,
    fixed: { length, mass: params.mass },
    limits: {
      length: authoredLimit<AutoMovieArchetypeStageBladeProp.Dimension>(
        "m",
        "Authored length from the handle's end to the tip.",
      ),
      mass: authoredLimit<AutoMovieArchetypeStageBladeProp.Dimension>(
        "kg",
        "Weigh the complete padded prop.",
      ),
    },
    choices: { kind: {
      value: kind,
      options: Object.fromEntries(Object.keys(STAGE_BLADE_LENGTHS).map((key) => [key, {}])),
    } },
  } as const;
  const identity = {
    type: "model", location: params.location, id: params.id ?? "stageBladeProp",
    name: "padded " + kind + " stage prop", draw,
  } as const;
  const profile: IStageBladeProfile = STAGE_BLADE_PROFILES[kind];
  const lengthRef = { dimension: "length" } as const;
  const scaled = (factor: number) =>
    ({ operator: "*", left: factor, right: lengthRef }) as const;
  const grip = { operator: "min", left: 0.016, right: scaled(0.021) } as const;
  const handle = scaled(profile.grip);
  const shaft = scaled(profile.shaft);
  const guard = scaled(profile.guard);
  const depth = scaled(STAGE_BLADE_GUARD_DEPTH);
  const top = { part: "grip", align: { y: "max" } } as const;

  return {
    ...identity,
    parts: [
      {
        id: "grip",
        color: "#45465e",
        shape: {
          type: "cylinder",
          radius: grip,
          height: handle,
        },
      },
      {
        id: "shaft",
        color: profile.color,
        shape: {
          type: "strut",
          radius: shaft,
          from: top,
          to: { part: "endCap" },
        },
      },
      {
        id: "endCap",
        color: "#fff0b2",
        shape: { type: "sphere", radius: scaled(profile.cap) },
      },
      kind === "longsword"
        ? {
            id: "guard",
            color: "#6f6687",
            shape: {
              type: "strut",
              radius: depth,
              round: true,
              from: { ...top, offset: { x: { operator: "*", left: -1, right: guard } } },
              to: { ...top, offset: { x: guard } },
            },
          }
        : {
            id: "guard",
            color: "#6f6687",
            shape: { type: "cylinder", radius: guard, height: depth },
          },
      ...(kind === "sabre"
        ? ([
            {
              id: "guardBow",
              color: "#6f6687",
              shape: {
                type: "strut",
                radius: depth,
                round: true,
                from: { ...top, offset: { x: { operator: "*", left: 0.82, right: guard } } },
                to: { part: null, offset: { x: { operator: "*", left: 0.45, right: guard }, y: depth } },
              },
            },
          ] as const)
        : []),
      ...(kind === "shinai"
        ? ([
            {
              id: "binding",
              color: "#fff0b2",
              shape: {
                type: "strut",
                radius: { operator: "+", left: shaft, right: 0.003 },
                from: {
                  part: null,
                  offset: { y: scaled(STAGE_PRACTICE_SWORD_PROP_EDGE[0] - 0.03) },
                },
                to: {
                  part: null,
                  offset: { y: scaled(STAGE_PRACTICE_SWORD_PROP_EDGE[0]) },
                },
              },
            },
          ] as const)
        : []),
    ],
    connections: [
      { parent: { part: null }, child: { part: "grip", align: { y: "min" } } },
      {
        parent: { part: null, offset: { y: lengthRef } },
        child: { part: "endCap", align: { y: "max" } },
      },
      ...(kind === "longsword"
        ? []
        : ([
            { parent: top, child: { part: "guard", align: { y: "min" } } },
          ] as const)),
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "grip",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: profile.hold,
        aperture: { operator: "*", left: 2, right: grip },
        length: handle,
      },
      {
        id: "point",
        kind: "surface",
        direction: "along",
        at: { part: "endCap", align: { y: "max" } },
      },
      ...(profile.edge === undefined
        ? []
        : ([
            {
              id: "edge",
              kind: "ledge",
              direction: "normal",
              at: {
                part: null,
                offset: {
                  y: scaled(0.5 * (profile.edge[0] + profile.edge[1])),
                  z: shaft,
                },
                facing: {
                  out: { x: 0, y: 0, z: 1 },
                  along: { x: 0, y: 1, z: 0 },
                },
              },
              length: scaled(profile.edge[1] - profile.edge[0]),
            },
          ] as const)),
    ],
    physics: { mass: { dimension: "mass" }, material: "foam" },
  };
}
