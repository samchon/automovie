import type { IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeSoilBlock } from "../../models/nature/AutoMovieArchetypeSoilBlock";
import { AutoMovieArchetypeBlock } from "../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";

const UP = [0, 0, 0, 1] as const;

function port(): IAutoMoviePartPort {
  return { frame: { xyz: [0, 0, 0], xyzw: UP }, accepts: "both" };
}

/** One block of loose soil on a massless foot, free to leave when the soil gives way. */
export function declareSoilBlockPart(
  input: AutoMovieArchetypeSoilBlock.IPartParams,
  reference: typeof AutoMovieArchetypeSoilBlock.REFERENCE,
): IAutoMoviePartAssembly {
  const block = AutoMovieArchetypeBlock.part({
    width: input.width ?? reference.width,
    height: input.height ?? reference.height,
    depth: input.depth ?? reference.depth,
    by: "bottom",
    matter: {
      material: input.material ?? "stone",
      color: input.color ?? AutoMovieArchetypeSoilBlock.COLOR,
      roughness: 0.9,
      weight:
        input.kg !== undefined
          ? { type: "measured" as const, kg: input.kg }
          : {
              type: "density" as const,
              kgPerM3: input.densityKgPerM3 ?? AutoMovieArchetypeSoilBlock.BUILD.densityKgPerM3,
            },
    },
    ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
  });
  return AutoMovieArchetypePart.assemble({
    base: "ground",
    uses: {
      ground: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ base: port() })),
      soil: AutoMovieArchetypePart.use(block),
    },
    joins: {
      soil: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("ground", "base"), AutoMovieArchetypePart.ref("soil", "base"), [0, 0]),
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
    rig: {
      loose: [{ type: "joints", id: "soil", joints: ["soil"] }],
    },
  });
}
