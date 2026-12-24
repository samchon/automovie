import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import type { IStageWeaponHead } from "./IStageWeaponHead";
import { declareStageHammerHead } from "./declareStageHammerHead";
import { declareStageLinkedHead } from "./declareStageLinkedHead";
import { declareStageMaceHead } from "./declareStageMaceHead";
import { declareStagePoleBladeHead } from "./declareStagePoleBladeHead";
import { declareStageShaftHead } from "./declareStageShaftHead";

/** One round padded shaft on its foot and the head of its kind. */
export function declareStageWeaponProp(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeStageWeaponProp.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageWeaponProp.Affordance,
  Dimension
> {
  const { kind } = params;
  const dim = quantity<Dimension>;
  const head = headOf(kind);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "stageWeaponProp",
    name: `padded ${kind} stage prop`,
    draw,
    parts: [
      {
        id: "shaft",
        color: kind === "mace" ? "#795137" : "#55516d",
        shape: {
          type: "cylinder",
          radius: scaled(0.5, dim("shaftDiameter")),
          height: dim("shaftLength"),
        },
      },
      ...head.parts,
    ],
    connections: [
      { parent: { part: null }, child: { part: "shaft", align: { y: "min" } } },
      ...(head.connections ?? []),
    ],
    joints: head.joints ?? [],
    sites: touching([
      ...(head.sites ?? []),
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "shaft",
          align: { y: "min" },
          offset: { y: dim("gripHeight") },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: dim("shaftDiameter"),
        length: dim("gripLength"),
      },
    ]),
    physics: { mass: dim("mass"), material: "foam" },
  };
}

type Dimension = AutoMovieArchetypeStageWeaponProp.Dimension;

const headOf = (
  kind: AutoMovieArchetypeStageWeaponProp.Kind,
): IStageWeaponHead => {
  if (kind === "mace") return declareStageMaceHead();
  if (kind === "linked") return declareStageLinkedHead();
  if (kind === "offsetHammer") return declareStageHammerHead();
  if (kind === "pike" || kind === "shuo" || kind === "halberd")
    return declareStageShaftHead(kind);
  return declareStagePoleBladeHead(kind);
};
