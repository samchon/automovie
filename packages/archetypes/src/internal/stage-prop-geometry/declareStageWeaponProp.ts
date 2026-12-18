import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageWeaponProp } from "../../props/equipment/AutoMovieArchetypeStageWeaponProp";
import type { IStageWeaponHead } from "./IStageWeaponHead";
import { declareStageHammerHead } from "./declareStageHammerHead";
import { declareStageLinkedHead } from "./declareStageLinkedHead";
import { declareStageMaceHead } from "./declareStageMaceHead";
import { declareStagePoleBladeHead } from "./declareStagePoleBladeHead";
import { declareStageShaftHead } from "./declareStageShaftHead";

/** A padded form of one round shaft on its foot and the head of its kind. */
export function declareStageWeaponProp(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStageWeaponProp.Dimension,
    { kind: AutoMovieArchetypeStageWeaponProp.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageWeaponProp.Affordance,
  AutoMovieArchetypeStageWeaponProp.Dimension
> {
  const { kind } = dimensions.choices;
  const { height } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStageWeaponProp.Dimension, number>
  >;
  /** A share of the prop's height, in metres, no more than `most`. */
  const share = (factor: number, most?: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { height: 1 } }], most },
      { height },
    );
  const radius: number = share(0.03, 0.02);
  const head: IStageWeaponHead =
    kind === "mace"
      ? declareStageMaceHead(height)
      : kind === "linked"
        ? declareStageLinkedHead(height, radius)
        : kind === "offsetHammer"
          ? declareStageHammerHead(height)
          : kind === "pike" || kind === "shuo" || kind === "halberd"
            ? declareStageShaftHead(kind, height)
            : declareStagePoleBladeHead(kind, height, radius);

  return {
    id,
    name: `padded ${kind} stage prop`,
    dimensions,
    parts: [
      {
        id: "shaft",
        color: kind === "mace" ? "#795137" : "#55516d",
        shape: { type: "cylinder", radius, height: share(head.shaft) },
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
        aperture: share(0.06, 0.04),
        length: share(0.22, 0.14),
      },
    ],
    physics: { mass: 0.2, material: "foam" },
  };
}
