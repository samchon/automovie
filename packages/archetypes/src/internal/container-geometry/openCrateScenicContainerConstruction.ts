import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { ICreateScenicContainerParams } from "./ICreateScenicContainerParams";
import type { CreateScenicContainerDimension } from "./CreateScenicContainerDimension";

import { drawScenicContainerConstruction } from "./drawScenicContainerConstruction";
import type { ScenicContainerConstructionShapeWriter } from "./ScenicContainerConstructionShapeWriter";
import { surfaceScenicContainerConstruction } from "./surfaceScenicContainerConstruction";

/**
 * Build an open molded crate with a stacking footprint inside the rim.
 */
export function openCrateScenicContainerConstruction(
  params: Omit<ICreateScenicContainerParams, "kind">,
  seed?: number,
): AutoMovieArchetype<"inside", CreateScenicContainerDimension> {
  const { builder, dimensions }: ReturnType<typeof drawScenicContainerConstruction<"inside">> =
    drawScenicContainerConstruction<"inside">("moldedCrate", params, seed);
  const {
    width,
    depth,
    height,
    mass,
  }: Record<CreateScenicContainerDimension, number> = dimensions;
  crate(builder, width, depth, height);
  return builder.build(mass);
}

/**
 * An uninterrupted floor and ribbed open walls represent a molded dairy crate.
 */
function crate(
  builder: Pick<ScenicContainerConstructionShapeWriter<"inside">, CrateWriter>,
  width: number,
  depth: number,
  height: number,
): void {
  const floor: number = height * 0.12;
  const rail: number = height * 0.1;
  const wall: number = Math.min(width, depth) * 0.06;
  const insideHeight: number = height - rail - floor;
  const color: string = "#435b64";
  const stride: number = 5;
  const insideDepth: number = depth - 2 * wall;

  builder.box(
    "floor",
    AutoMovieEngineVector3.create(width, floor, depth),
    AutoMovieEngineVector3.create(0, floor / 2, 0),
    { color },
  );
  for (const sign of [-1, 1]) {
    const x: number = (sign * (width - wall)) / 2;
    const z: number = (sign * (depth - wall)) / 2;
    builder.box(
      `rim-x-${sign}`,
      AutoMovieEngineVector3.create(width, rail, wall),
      AutoMovieEngineVector3.create(0, height - rail / 2, z),
      { color },
    );
    builder.box(
      `rim-z-${sign}`,
      AutoMovieEngineVector3.create(wall, rail, insideDepth),
      AutoMovieEngineVector3.create(x, height - rail / 2, 0),
      { color },
    );
    for (let step: number = 0; step <= stride; step++) {
      const across: number = step / stride - 0.5;
      const y: number = floor + insideHeight / 2;
      builder.box(
        `rib-x-${sign}-${step}`,
        AutoMovieEngineVector3.create(wall, insideHeight, wall),
        AutoMovieEngineVector3.create(across * (width - wall), y, z),
        { color },
      );
      if (step !== 0 && step !== stride)
        builder.box(
          `rib-z-${sign}-${step}`,
          AutoMovieEngineVector3.create(wall, insideHeight, wall),
          AutoMovieEngineVector3.create(x, y, across * (depth - wall)),
          { color },
        );
    }
  }
  surfaceScenicContainerConstruction(builder, "inside", floor, width - 2 * wall, insideDepth);
}

/**
 * The builder methods crate uses to add its parts and contacts.
 */
type CrateWriter = "box" | "affordance";
