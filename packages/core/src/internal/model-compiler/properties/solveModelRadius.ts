import type {
  IAutoMovieModelElement,
  IAutoMovieModelShapeStrut,
} from "@automovie/interface";

import type { IModelContext } from "../IModelContext";
import type { IModelMember } from "../IModelMember";
import { findModelMember } from "../findModelMember";
import { nameModelSolids } from "./nameModelSolids";

/**
 * The radius of a round bar with flat ends, read from its weight where that is
 * what was measured.
 *
 * The bar is the cylinder whose `GetVolume` in MuJoCo `da8449a12f`
 * (`mjCGeom::GetVolume`, `src/user/user_objects.cc`) times the density is the
 * mass, solved for the radius at a fixed length or a fixed length over radius.
 * What other parts leave of the total is shared as `mj_setTotalmass`
 * (`src/engine/engine_support.c`) keeps the whole at its stated mass.
 *
 * @param length The bar's length in metres, or over its radius.
 * @throws {Error} If the weight gives no positive radius, or the model states no
 *   total to take it from.
 */
export function solveModelRadius(
  context: IModelContext,
  member: IModelMember,
  radius: number | IAutoMovieModelShapeStrut.IWeight,
  length: number | IAutoMovieModelShapeStrut.ILength,
): number {
  if (typeof radius === "number") return radius;
  const { density, minimum = 0 } = radius;
  if (!(density > 0 && density < Infinity && minimum >= 0))
    throw new Error(
      `a density of ${density} kg/m3 and a least radius of ${minimum} m give no bar`,
    );
  const mass: number =
    radius.mass ?? shareModelRest(context, member, density, radius.after ?? []);
  const volume: number = mass / density;
  const solved: number =
    typeof length === "number"
      ? Math.sqrt(volume / (Math.PI * length))
      : Math.cbrt(volume / (Math.PI * length.radii));
  // A total that the other parts use up leaves the least radius.
  const bounded: number =
    minimum > 0 && !(solved > minimum) ? minimum : solved;
  if (!(bounded > 0 && bounded < Infinity))
    throw new Error(
      `its ${mass} kg at ${density} kg/m3 give a bar no positive radius`,
    );
  return bounded;
}

/** An even share, kilograms, of what the named parts leave of the total. */
function shareModelRest(
  context: IModelContext,
  member: IModelMember,
  density: number,
  after: readonly string[],
): number {
  const { physics, parts } = context.declaration;
  const total: number | undefined = physics?.mass;
  if (total === undefined)
    throw new Error(
      "a bar takes its mass from the model's stated one, so state either",
    );
  const own: number = readDensity(member.element!);
  let rest: number = total;
  for (const name of nameModelSolids(context, after, "what it weighs after")) {
    const { element, line, form }: IModelMember = findModelMember(
      context,
      name,
    ).member;
    if ((element ?? line)!.share !== undefined)
      throw new Error(`"${name}" states a share, which waits for this radius`);
    let volume: number = 0;
    for (const solid of form!.solids) volume += solid.volume;
    rest -=
      element?.mass ??
      (volume * density * readDensity((element ?? line)!)) / own;
  }
  return Math.max(0, rest) / parts.filter(sharesModelRest).length;
}

/** Whether a bar takes its mass from what others leave. */
function sharesModelRest({ shape }: IAutoMovieModelElement): boolean {
  return (
    shape.type === "strut" &&
    typeof shape.radius === "object" &&
    shape.radius.mass === undefined
  );
}

function readDensity({
  density = 1,
}: Pick<IAutoMovieModelElement, "density">): number {
  if (typeof density !== "number")
    throw new Error("a bar sized by its mass compares stated densities only");
  return density;
}
