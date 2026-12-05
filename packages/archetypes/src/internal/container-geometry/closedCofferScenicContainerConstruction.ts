import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { ICreateScenicContainerParams } from "./ICreateScenicContainerParams";
import type { CreateScenicContainerDimension } from "./CreateScenicContainerDimension";

import { drawScenicContainerConstruction } from "./drawScenicContainerConstruction";
import type { ScenicContainerConstructionShapeWriter } from "./ScenicContainerConstructionShapeWriter";
import { surfaceScenicContainerConstruction } from "./surfaceScenicContainerConstruction";

/**
 * Build a closed plank coffer with a stacking footprint on its lid.
 */
export function closedCofferScenicContainerConstruction(
  params: Omit<ICreateScenicContainerParams, "kind">,
  seed?: number,
): AutoMovieArchetype<"top", CreateScenicContainerDimension> {
  const { builder, dimensions }: ReturnType<typeof drawScenicContainerConstruction<"top">> = drawScenicContainerConstruction<"top">(
    "plankCoffer",
    params,
    seed,
  );
  const {
    width,
    depth,
    height,
    mass,
  }: Record<CreateScenicContainerDimension, number> = dimensions;
  coffer(builder, width, depth, height);
  return builder.build(mass);
}

/**
 * An overhanging plank lid and three differently toned planks define the closed
 * wooden chest.
 */
function coffer(
  builder: Pick<ScenicContainerConstructionShapeWriter<"top">, CofferWriter>,
  width: number,
  depth: number,
  height: number,
): void {
  const lid: number = height * 0.15;
  const plank: number = (height - lid) / 3;
  for (const [index, color] of ["#72543b", "#927051", "#816043"].entries())
    builder.box(
      `plank-${index}`,
      AutoMovieEngineVector3.create(width * 0.94, plank, depth * 0.9),
      AutoMovieEngineVector3.create(0, plank * (index + 0.5), 0),
      { color },
    );
  builder.box(
    "lid",
    AutoMovieEngineVector3.create(width, lid, depth),
    AutoMovieEngineVector3.create(0, height - lid / 2, 0),
    {
      color: "#614834",
    },
  );
  surfaceScenicContainerConstruction(builder, "top", height, width, depth);
}

/**
 * The builder methods coffer uses to add its parts and contacts.
 */
type CofferWriter = "box" | "affordance";
