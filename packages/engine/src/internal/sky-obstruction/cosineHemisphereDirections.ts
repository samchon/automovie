import { IAutoMovieVector3, type IAutoMovieHemisphereDirections } from "@automovie/interface";
import { length } from "../vectors/vector3/length";
import { normalize } from "../vectors/vector3/normalize";
import { AXIS_EPSILON } from "./AXIS_EPSILON";
import { radicalInverse2 } from "./radicalInverse2";

export function cosineHemisphereDirections(
  props: IAutoMovieHemisphereDirections.IProps,
): IAutoMovieVector3[] {
  const count: number = props.count;
  if (
    count < 1 ||
    count > Number.MAX_SAFE_INTEGER ||
    Math.floor(count) !== count
  )
    throw new Error(
      `hemisphere sample count must be a positive safe integer, but was ${count}`,
    );
  if (length(props.normal) <= AXIS_EPSILON)
    throw new Error("hemisphere sampling needs a non-zero normal");
  const normal: IAutoMovieVector3 = normalize(
    props.normal,
  );
  // Duff et al.'s branchless orthonormal basis: `sign + normal.z` is never zero
  // because `sign` is chosen from the sign of `normal.z`, so there is no
  // singular pole to special-case.
  const sign: number = normal.z >= 0 ? 1 : -1;
  const a: number = -1 / (sign + normal.z);
  const b: number = normal.x * normal.y * a;
  const tangent: IAutoMovieVector3 = {
    x: 1 + sign * normal.x * normal.x * a,
    y: sign * b,
    z: -sign * normal.x,
  };
  const bitangent: IAutoMovieVector3 = {
    x: b,
    y: sign + normal.y * normal.y * a,
    z: -normal.y,
  };
  const out: IAutoMovieVector3[] = [];
  for (let index: number = 0; index < count; ++index) {
    const radial: number = (index + 0.5) / count;
    const angle: number = 2 * Math.PI * radicalInverse2(index);
    const radius: number = Math.sqrt(radial);
    const x: number = radius * Math.cos(angle);
    const y: number = radius * Math.sin(angle);
    const z: number = Math.sqrt(1 - radial);
    out.push({
      x: tangent.x * x + bitangent.x * y + normal.x * z,
      y: tangent.y * x + bitangent.y * y + normal.y * z,
      z: tangent.z * x + bitangent.z * y + normal.z * z,
    });
  }
  return out;
}
