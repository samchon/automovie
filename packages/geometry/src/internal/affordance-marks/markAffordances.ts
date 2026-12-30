import type {
  AutoMovieModelJointKind,
  IAutoMovieMark,
  IAutoMovieMarkAffordances,
  IAutoMovieModelPlace,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { writeRotationMatrix } from "../rotation/writeRotationMatrix";
import { AFFORDANCE_MARK_COLORS } from "./AFFORDANCE_MARK_COLORS";
import type { IAffordanceOutline } from "./IAffordanceOutline";
import { outlineAffordance } from "./outlineAffordance";

/** Draw an arrow out of every joint and site, and the outline of its extent. */
export function markAffordances(props: IAutoMovieMarkAffordances.IProps): IAutoMovieMark[] {
  const { affordances } = props;
  if (!affordances.length) return [];
  const { path, placement, bounds } = props;
  const arrow: number = arrowLength(bounds);
  const placeFrame:
    | ((child: IAutoMovieRigidTransform) => IAutoMovieRigidTransform)
    | null =
    placement === undefined
      ? null
      : prepareCompose({
          position: placement.translation,
          rotation: placement.rotation,
        });
  const rotMatrix: Float64Array = new Float64Array(9);
  const marks: IAutoMovieMark[] = [];
  for (let i: number = 0; i < affordances.length; ++i) {
    const affordance: IAutoMovieModelPlace = affordances[i]!;
    const { id }: IAutoMovieModelPlace = affordance;
    const kind: AutoMovieModelJointKind | "site" = affordance.kind ?? "site";
    let px: number;
    let py: number;
    let pz: number;
    let rot: IAutoMovieQuaternion;
    if (placeFrame === null) {
      const { translation, rotation } = affordance.frame;
      px = translation.x;
      py = translation.y;
      pz = translation.z;
      rot = rotation;
    } else {
      const composed: IAutoMovieRigidTransform = placeFrame({
        position: affordance.frame.translation,
        rotation: affordance.frame.rotation,
      });
      px = composed.position.x;
      py = composed.position.y;
      pz = composed.position.z;
      rot = composed.rotation;
    }
    writeRotationMatrix(rotMatrix, rot.x, rot.y, rot.z, rot.w);
    const base: Omit<IAutoMovieMark, "shape"> = {
      path: `${path}/affordance/${id}`,
      kind: `affordance/${kind}`,
      label: `${(affordance.kind && affordance.label) ?? kind} affordance`,
      color: AFFORDANCE_MARK_COLORS[kind],
      flagged: false,
      anchor: null,
    };
    marks.push({
      ...base,
      shape: {
        type: "arrows",
        origins: [px, py, pz],
        vectors: [
          rotMatrix[1]! * arrow,
          rotMatrix[4]! * arrow,
          rotMatrix[7]! * arrow,
        ],
      },
    });
    const outline: IAffordanceOutline | null = outlineAffordance(affordance);
    if (outline !== null) {
      const corners: readonly IAutoMovieVector3[] = outline.corners;
      const points: number[] = new Array<number>(corners.length * 3);
      const r00: number = rotMatrix[0]!;
      const r01: number = rotMatrix[1]!;
      const r02: number = rotMatrix[2]!;
      const r10: number = rotMatrix[3]!;
      const r11: number = rotMatrix[4]!;
      const r12: number = rotMatrix[5]!;
      const r20: number = rotMatrix[6]!;
      const r21: number = rotMatrix[7]!;
      const r22: number = rotMatrix[8]!;
      for (let c: number = 0, out: number = 0; c < corners.length; ++c, out += 3) {
        const corner: IAutoMovieVector3 = corners[c]!;
        const cx: number = corner.x;
        const cy: number = corner.y;
        const cz: number = corner.z;
        points[out] = px + r00 * cx + r01 * cy + r02 * cz;
        points[out + 1] = py + r10 * cx + r11 * cy + r12 * cz;
        points[out + 2] = pz + r20 * cx + r21 * cy + r22 * cz;
      }
      marks.push({
        ...base,
        shape: outline.closed
          ? { type: "polyline", points, closed: true }
          : { type: "segments", points },
      });
    }
  }
  return marks;
}

/** Length of an arrow as a share of the diagonal of the model's box. */
const ARROW_SHARE: number = 0.2;

/** Compute arrow length without spurious overflow on wide finite boxes or NaN propagation. */
function arrowLength(bounds: IAutoMovieMarkAffordances.IProps["bounds"]): number {
  const minX: number = bounds.min.x;
  const minY: number = bounds.min.y;
  const minZ: number = bounds.min.z;
  const maxX: number = bounds.max.x;
  const maxY: number = bounds.max.y;
  const maxZ: number = bounds.max.z;
  // An empty box has its corners the wrong way round and gives no length.
  if (
    !(Math.abs(minX) < Infinity) ||
    !(Math.abs(minY) < Infinity) ||
    !(Math.abs(minZ) < Infinity) ||
    !(Math.abs(maxX) < Infinity) ||
    !(Math.abs(maxY) < Infinity) ||
    !(Math.abs(maxZ) < Infinity)
  ) {
    return 0;
  }
  const dx: number = Math.max(0, maxX - minX);
  const dy: number = Math.max(0, maxY - minY);
  const dz: number = Math.max(0, maxZ - minZ);
  let raw: number;
  // Even when each difference fits, the diagonal can exceed binary64.
  // Quarter spans keep sqrt(3) * MAX_VALUE / 2 representable.
  if (Math.max(dx, dy, dz) > Number.MAX_VALUE / 2) {
    const hx: number = Math.max(0, maxX * 0.25 - minX * 0.25);
    const hy: number = Math.max(0, maxY * 0.25 - minY * 0.25);
    const hz: number = Math.max(0, maxZ * 0.25 - minZ * 0.25);
    raw = (ARROW_SHARE * 4) * hypotBinary64(hx, hy, hz);
  } else {
    raw = ARROW_SHARE * hypotBinary64(dx, dy, dz);
  }
  return raw >= 0 && raw < Infinity ? raw : 0;
}
