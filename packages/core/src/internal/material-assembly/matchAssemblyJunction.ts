import type {
  IAutoMovieAssemblyBreak,
  IAutoMovieAssemblyContinuity,
  IAutoMovieAssemblyJunction,
  IAutoMovieMatchAssemblyJunction,
} from "@automovie/interface";

import type { IRoleSpan } from "./IRoleSpan";
import { rolesOf } from "./rolesOf";

export function matchAssemblyJunction(
  props: IAutoMovieMatchAssemblyJunction.IProps,
): IAutoMovieAssemblyJunction {
  if (props.tolerance < 0) throw new Error("junction tolerance must be >= 0");
  const left: Map<string, IRoleSpan> = rolesOf(props.left);
  const right: Map<string, IRoleSpan> = rolesOf(props.right);
  const continuous: IAutoMovieAssemblyContinuity[] = [];
  const broken: IAutoMovieAssemblyBreak[] = [];
  for (const [role, span] of left) {
    const other: IRoleSpan | undefined = right.get(role);
    if (other === undefined) {
      broken.push({ role, side: "left", thickness: span.thickness });
      continue;
    }
    const overlap: number =
      Math.min(span.max, other.max) - Math.max(span.min, other.min);
    continuous.push({
      role,
      left: { min: span.min, max: span.max },
      right: { min: other.min, max: other.max },
      overlap,
      aligned: overlap >= -props.tolerance,
    });
  }
  for (const [role, span] of right)
    if (!left.has(role))
      broken.push({ role, side: "right", thickness: span.thickness });
  return { continuous, broken };
}
