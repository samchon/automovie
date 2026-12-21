import { STAGE_SHAFT_HEIGHT } from "./STAGE_SHAFT_HEIGHT";
import { STAGE_SHAFT_DISPLAY_HEIGHTS } from "./STAGE_SHAFT_DISPLAY_HEIGHTS";
import { STAGE_SHAFT_UNITS } from "./STAGE_SHAFT_UNITS";
import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import type { IStageWeaponHead } from "./IStageWeaponHead";
import { declareStageHammerHead } from "./declareStageHammerHead";
import { declareStageLinkedHead } from "./declareStageLinkedHead";
import { declareStageMaceHead } from "./declareStageMaceHead";
import { declareStagePoleBladeHead } from "./declareStagePoleBladeHead";
import { declareStageShaftHead } from "./declareStageShaftHead";

/** A padded form of one round shaft on its foot and the head of its kind. */
export function createStageWeaponPropArchetype(
  params: AutoMovieArchetypeStageWeaponProp.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageWeaponProp.Affordance,
  AutoMovieArchetypeStageWeaponProp.Dimension
> {
  const { kind, height } = params;
  const draw = {
    family: "stageWeaponProp", units: STAGE_SHAFT_UNITS, seed,
    fixed: { height, mass: params.mass },
    limits: {
      height: { ...STAGE_SHAFT_HEIGHT, required: true },
      mass: { unit: "kg", minimum: 0, maximum: null, open: "minimum", required: true,
        source: "Weigh the complete padded prop." },
    },
    choices: { kind: {
      value: kind,
      options: Object.fromEntries(Object.keys(STAGE_SHAFT_DISPLAY_HEIGHTS).map((key) => [key, {}])),
    } },
  } as const;
  const identity = {
    type: "model", location: params.location, id: params.id ?? "stageWeaponProp",
    name: "padded " + kind + " stage prop", draw,
  } as const;
  if (!Object.hasOwn(STAGE_SHAFT_DISPLAY_HEIGHTS, kind)) return { ...identity, parts: [], physics: null };
  const heightRef = { dimension: "height" } as const;
  const radius = {
    operator: "min",
    left: 0.02,
    right: { operator: "*", left: 0.03, right: heightRef },
  } as const;
  const head: IStageWeaponHead =
    kind === "mace"
      ? declareStageMaceHead()
      : kind === "linked"
        ? declareStageLinkedHead(radius)
        : kind === "offsetHammer"
          ? declareStageHammerHead()
          : kind === "pike" || kind === "shuo" || kind === "halberd"
            ? declareStageShaftHead(kind)
            : declareStagePoleBladeHead(kind, radius);

  return {
    ...identity,
    parts: [
      {
        id: "shaft",
        color: kind === "mace" ? "#795137" : "#55516d",
        shape: {
          type: "cylinder",
          radius,
          height: { operator: "*", left: head.shaft, right: heightRef },
        },
      },
      ...head.parts,
    ],
    connections: [
      { parent: { part: null }, child: { part: "shaft", align: { y: "min" } } },
      ...(head.connections ?? []),
    ],
    joints: head.joints ?? [],
    sites: [
      ...(head.sites ?? []),
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "shaft",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: {
          operator: "min",
          left: 0.04,
          right: { operator: "*", left: 0.06, right: heightRef },
        },
        length: {
          operator: "min",
          left: 0.14,
          right: { operator: "*", left: 0.22, right: heightRef },
        },
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "foam" },
  };
}
