import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import type { IStagePoleBladePropBlade } from "./IStagePoleBladePropBlade";
import type { IStageWeaponHead } from "./IStageWeaponHead";
import { STAGE_POLE_BLADE_PROP_BLADES } from "./STAGE_POLE_BLADE_PROP_BLADES";
import { declareStageHammerHead } from "./declareStageHammerHead";
import { declareStageLinkedHead } from "./declareStageLinkedHead";
import { declareStageMaceHead } from "./declareStageMaceHead";
import { declareStagePoleBladeHead } from "./declareStagePoleBladeHead";
import { declareStageShaftHead } from "./declareStageShaftHead";
import { STAGE_WEAPON_COLORS } from "./STAGE_WEAPON_COLORS";

/** One round padded shaft on its foot and the head of its form. */
export function declareStageWeaponProp(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeStageWeaponProp.IParams,
  form: AutoMovieArchetypeStageWeaponProp.IForm,
  axe: Readonly<AutoMovieArchetypeStageWeaponProp.IAxe>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageWeaponProp.Affordance,
  Dimension
> {
  const { kind } = params;
  const dim = quantity<Dimension>;
  const colors = {
    shaft: form.color,
    ...STAGE_WEAPON_COLORS,
    ...params.colors,
  };
  const head = headOf(kind, form, colors, axe);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "stageWeaponProp",
    name: `padded ${kind} stage prop`,
    draw,
    parts: [
      {
        id: "shaft",
        color: colors.shaft,
        shape: {
          type: "cylinder",
          radius: scaled(0.5, dim("shaftDiameter")),
          height: dim("shaftLength"),
        },
      },
      ...head.parts,
    ],
    fits: head.fits ?? [],
    connections: [
      { parent: { part: null }, child: { part: "shaft", align: { y: "min" } } },
      ...(head.connections ?? []),
    ],
    joints: head.joints ?? [],
    sites: touching([
      ...(head.sites ?? []),
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "shaft",
          align: { y: "min" },
          offset: { y: dim("gripHeight") },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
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
  { head, axe, sideBlade }: AutoMovieArchetypeStageWeaponProp.IForm,
  colors: Readonly<Record<AutoMovieArchetypeStageWeaponProp.Colored, string>>,
  outline: Readonly<AutoMovieArchetypeStageWeaponProp.IAxe>,
): IStageWeaponHead => {
  switch (head) {
    case "ball":
      return declareStageMaceHead(colors.head);
    case "links":
      return declareStageLinkedHead(colors);
    case "block":
      return declareStageHammerHead(colors.head);
    case "upright":
      return declareStageShaftHead(axe ? outline : undefined, colors.head);
    case "blade":
      return declareStagePoleBladeHead(
        OUTLINES[kind]!,
        sideBlade,
        colors.head,
      );
  }
};

/** The outline of each kind whose head is a blade. */
const OUTLINES: Readonly<
  Partial<
    Record<AutoMovieArchetypeStageWeaponProp.Kind, IStagePoleBladePropBlade>
  >
> = STAGE_POLE_BLADE_PROP_BLADES;
