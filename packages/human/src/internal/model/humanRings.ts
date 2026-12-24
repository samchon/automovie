import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieFigureBone,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMANOID_SKIN_GIVE } from "../humanoid-surfaces/HUMANOID_SKIN_GIVE";
import { resolveRingModules } from "../ring-modules/resolveRingModules";
import { HUMAN_FIGURE_PARTS } from "./HUMAN_FIGURE_PARTS";
import type { IHumanRings } from "./IHumanRings";
import { humanFinding } from "./humanFinding";

/** Resolve the drawing sections and their contact allowance from one bind. */
export function humanRings(
  bones: readonly IAutoMovieFigureBone[],
): IAutoMovieResult<IHumanRings, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  const names: Set<string> = new Set();
  for (const [i, bone] of bones.entries()) {
    if (!bone.bone.trim() || names.has(bone.bone) || !Number.isFinite(bone.radius) || bone.radius <= 0 ||
        bone.position.length !== 3 || !bone.position.every(Number.isFinite) ||
        (bone.tip !== null &&
          (bone.tip.length !== 3 ||
          !bone.tip.every(Number.isFinite))))
      return { success: false, value: null, errors: [humanFinding(
        "human.rings", "range", ["bones", i], "unique names, finite points and a positive radius",
        "Invalid ring module input.", bone.bone,
      )] };
    names.add(bone.bone);
  }
  try {
    const modules = resolveRingModules(bones);
    for (const module of modules)
      for (const ring of module.rings)
        if (!(ring.breadth > 0 && ring.depth > 0) || ring.points.length < 3 ||
            !Number.isFinite(ring.breadth + ring.depth) ||
            ring.points.some(({ x, y, z }) => !Number.isFinite(Math.hypot(x, y, z))))
          throw new RangeError(`Invalid surface section for ${module.bone}.`);
    return {
      success: true,
      value: {
        modules,
        parts: HUMAN_FIGURE_PARTS,
        give: HUMANOID_SKIN_GIVE,
      },
    };
  } catch (error) {
    return {
      success: false,
      value: null,
      errors: [
        humanFinding(
          "human.rings",
          "uncertain",
          ["bones"],
          "ordered nondegenerate ring sections",
          error instanceof Error
            ? error.message
            : "Cannot resolve the bind sections.",
        ),
      ],
    };
  }
}
