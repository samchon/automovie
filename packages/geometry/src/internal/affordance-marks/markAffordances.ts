import type {
  AutoMovieModelJointKind,
  IAutoMovieAffordance,
  IAutoMovieMark,
  IAutoMovieMarkAffordances,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { UP } from "../vectors/vector3/UP";
import { scale } from "../vectors/vector3/scale";
import { AFFORDANCE_MARK_COLORS } from "./AFFORDANCE_MARK_COLORS";
import type { IAffordanceOutline } from "./IAffordanceOutline";
import { outlineAffordance } from "./outlineAffordance";

/** Length of an arrow as a share of the diagonal of the model's box. */
const ARROW_SHARE: number = 0.2;

/** Draw an arrow out of every joint and site, and the outline of its extent. */
export function markAffordances({
  path,
  affordances,
  placement,
  bounds,
}: IAutoMovieMarkAffordances.IProps): IAutoMovieMark[] {
  // An empty box has its corners the wrong way round and gives no length.
  const arrow: number =
    ARROW_SHARE *
    hypotBinary64(
      Math.max(0, bounds.max.x - bounds.min.x),
      Math.max(0, bounds.max.y - bounds.min.y),
      Math.max(0, bounds.max.z - bounds.min.z),
    );
  return affordances.flatMap(
    (affordance: IAutoMovieAffordance): IAutoMovieMark[] => {
      const { id }: IAutoMovieAffordance = affordance;
      const kind: AutoMovieModelJointKind | "site" = affordance.kind ?? "site";
      const frame: IAutoMovieTransform =
        placement === undefined
          ? affordance.frame
          : compose(placement, affordance.frame);
      const base: Omit<IAutoMovieMark, "shape"> = {
        path: `${path}/affordance/${id}`,
        kind: `affordance/${kind}`,
        label: `${(affordance.kind && affordance.label) ?? kind} affordance`,
        color: AFFORDANCE_MARK_COLORS[kind],
        flagged: false,
        anchor: null,
      };
      const marks: IAutoMovieMark[] = [
        {
          ...base,
          shape: {
            type: "arrows",
            origins: flatten(frame.translation),
            vectors: flatten(scale(rotateVector(frame.rotation, UP), arrow)),
          },
        },
      ];
      const outline: IAffordanceOutline | null = outlineAffordance(affordance);
      if (outline !== null) {
        const points: number[] = outline.corners
          .map(
            preparePoint({
              position: frame.translation,
              rotation: frame.rotation,
            }),
          )
          .flatMap(flatten);
        marks.push({
          ...base,
          shape: outline.closed
            ? { type: "polyline", points, closed: true }
            : { type: "segments", points },
        });
      }
      return marks;
    },
  );
}

function flatten({ x, y, z }: IAutoMovieVector3): number[] {
  return [x, y, z];
}
