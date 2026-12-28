import { AutoMovieGeometryMath } from "@automovie/geometry";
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
): IAutoMovieResult<IHumanRings, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, IHumanRings | null> {
  const names: Set<string> = new Set();
  const invalid = new Set<string>();
  const errors: ReturnType<typeof humanFinding>[] = [];
  for (const [i, bone] of bones.entries()) {
    if (!bone.bone.trim() || names.has(bone.bone) || !(bone.radius > 0 && bone.radius < Infinity) ||
        bone.position.length !== 3 || !bone.position.every(Number.isFinite) ||
        (bone.tip !== null && (bone.tip.length !== 3 || !bone.tip.every(Number.isFinite)))) {
      invalid.add(bone.bone);
      errors.push(humanFinding(
        "human.rings", "range", ["bones", i], "unique names, finite points and a positive radius",
        `Invalid ring module input for ${bone.bone}.`, bone.bone,
      ));
    }
    names.add(bone.bone);
  }
  // Neither duplicate is an unambiguous frame for this joint.
  const usable = invalid.size ? bones.filter(({ bone }) => !invalid.has(bone)) : bones;
  if (!usable.length && errors.length) return { success: false, value: null, errors };
  let modules: ReturnType<typeof resolveRingModules>;
  try {
    modules = resolveRingModules(usable);
  } catch (error) {
    errors.push(humanFinding(
      "human.rings", "uncertain", ["bones"], "ordered nondegenerate ring sections",
      error instanceof Error ? error.message : "Cannot resolve the bind sections.",
    ));
    return { success: false, value: null, errors };
  }
  let kept = 0;
  for (const module of modules) {
    if (module.rings.some((ring) =>
      !(ring.breadth > 0 && ring.depth > 0) || ring.points.length < 3 ||
      !Number.isFinite(ring.breadth + ring.depth) ||
      ring.points.some(({ x, y, z }) => !Number.isFinite(AutoMovieGeometryMath.hypot(x, y, z))))) {
      errors.push(humanFinding(
        "human.rings", "uncertain", ["bones"], "ordered nondegenerate ring sections",
        `Invalid surface section for ${module.bone}.`, module.bone,
      ));
      continue;
    }
    modules[kept++] = module;
  }
  modules.length = kept;
  const value = { modules, parts: HUMAN_FIGURE_PARTS, give: HUMANOID_SKIN_GIVE };
  return errors.length
    ? { success: false, value: kept ? value : null, errors }
    : { success: true, value };
}
