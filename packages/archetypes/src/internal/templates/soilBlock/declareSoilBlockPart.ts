import { SOIL_BLOCK_REFERENCE } from "./SOIL_BLOCK_REFERENCE";
import { SOIL_BLOCK_COLOR } from "./SOIL_BLOCK_COLOR";
import { SOIL_BLOCK_BUILD } from "./SOIL_BLOCK_BUILD";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeSoilBlock } from "../../../templates/nature/AutoMovieArchetypeSoilBlock";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** One block of loose soil on a massless foot, free to leave when the soil gives way. */
export function declareSoilBlockPart(
  input: AutoMovieArchetypeSoilBlock.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeSoilBlock.REFERENCE = SOIL_BLOCK_REFERENCE;
  const defaultColor: typeof AutoMovieArchetypeSoilBlock.COLOR = SOIL_BLOCK_COLOR;
  const build: typeof AutoMovieArchetypeSoilBlock.BUILD = SOIL_BLOCK_BUILD;
  const width: M = input.width ?? reference.width;
  const height: M = input.height ?? reference.height;
  const depth: M = input.depth ?? reference.depth;
  const block = AutoMovieArchetypeBlock.part({
    width,
    height,
    depth,
    by: "bottom",
    matter: {
      material: input.material ?? "stone",
      color: input.color ?? defaultColor,
      roughness: 0.9,
      weight: input.kg !== undefined
        ? { type: "measured", kg: input.kg }
        : { type: "density", kgPerM3: input.densityKgPerM3 ?? build.densityKgPerM3 },
    },
    ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  return AutoMovieArchetypePart.assemble({
    base: "ground",
    uses: {
      ground: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: { frame: identity, accepts: "both" },
      })),
      soil: AutoMovieArchetypePart.use(block),
    },
    joins: {
      soil: AutoMovieArchetypePart.slide(
        AutoMovieArchetypePart.ref("ground", "base"),
        AutoMovieArchetypePart.ref("soil", "base"),
        [0, 0],
      ),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("ground", "base"),
      bottom: AutoMovieArchetypePart.ref("soil", "bottom"),
      top: AutoMovieArchetypePart.ref("soil", "top"),
      front: AutoMovieArchetypePart.ref("soil", "front"),
      back: AutoMovieArchetypePart.ref("soil", "back"),
      left: AutoMovieArchetypePart.ref("soil", "left"),
      right: AutoMovieArchetypePart.ref("soil", "right"),
    },
    rig: { loose: [{ type: "joints", id: "looseSoil", joints: ["soil"] }] },
  });
}
