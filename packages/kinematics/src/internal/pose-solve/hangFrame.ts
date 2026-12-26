import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPose,
  IAutoMovieRigidTransform,
  IAutoMovieStagingOpponentLimit,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import { placeFrame } from "../frame-reading/placeFrame";
import { walkBetweenLinks } from "../rig-asking/walkBetweenLinks";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { IPoseProblem } from "./IPoseProblem";

/**
 * Hang a frame at the first joint on its way that an unknown moves.
 *
 * @param other The frame against which it counts. Both may belong to one body, and then only
 *   the joints between them matter.
 * @returns `null` where nothing bounds the frame: a free root, or a frame that a rule makes.
 */
export function hangFrame(
  { props, bodies }: Pick<IPoseProblem, "props" | "bodies">,
  scene: IMeasuringScene,
  frame: IAutoMovieResolvedFrame,
  other: IAutoMovieResolvedFrame,
): IAutoMovieStagingResult<IHungFrame | null> {
  if (frame.type !== "fixed") return { success: true, value: null };
  const placed = placeFrame(scene.placing, frame);
  if (!placed.success) return placed;
  const still: IHungFrame = {
    anchor: placed.value.at.position,
    from: null,
    least: 0,
    most: 0,
    limit: null,
  };
  const own: IPoseProblem.IBody | undefined = bodies.find(
    ({ body }) => body === frame.body,
  );
  if (own === undefined) return { success: true, value: still };
  const { rig, root, columns } = own;
  const joined: number | null = other.type === "fixed" && other.body === frame.body
    ? other.link
    : null;
  if (root && joined === null) return { success: true, value: null };

  const way: readonly number[] = walkBetweenLinks(rig, frame.link, joined ?? 0);
  const moves = (link: number): boolean => {
    const { first, count } = rig.links[link]!;
    return count > 0 &&
      columns.subarray(first, first + count).some((
      unknown: number,
    ): boolean => unknown >= 0);
  };
  // The way holds the links of both sides, and those above the frame are its own.
  const { parted, values }: IAutoMovieResolvedPose.IBody =
    scene.pose.bodies.find((one) => one.body === frame.body)!;
  let top: number = -1;
  for (
    let link: number = frame.link;
    way.includes(link);
    link = rig.links[link]!.parent
  ) {
    // No joint moves what came off.
    if (parted?.some((one) => one.link === link))
      return { success: true, value: still };
    if (moves(link)) top = link;
  }
  if (top < 0) return { success: true, value: still };

  const { parent, joint } = rig.links[top]!;
  const transform: IAutoMovieRigidTransform = rig.rig.joints![joint]!.frame;
  const from: IAutoMovieResolvedFrame = { type: "fixed", body: frame.body, link: parent, site: -1, transform };
  const hung = placeFrame(scene.placing, from);
  if (!hung.success) return hung;
  const bound = (props.boundReach ?? AutoMovieKinematicsReach.bound)({
    rig,
    from: { link: parent, transform },
    to: { link: frame.link, transform: frame.transform },
    values,
    free: Int32Array.from(
      [...columns.keys()].filter(
        (coordinate: number): boolean => columns[coordinate]! >= 0,
      ),
    ),
  });
  if (!bound.success) return bound;
  const { least, most } = bound.value;
  return {
    success: true,
    value: {
      anchor: AutoMovieGeometryVector3.copy(hung.value.at.position),
      from,
      least,
      most,
      limit: {
        type: "limit",
        body: props.staging.bodies[frame.body]!.id,
        part: rig.links[frame.link]!.id,
        field: "joints",
        limit: { value: most, unit: "m" },
      },
    },
  };
}

/** Where a frame can be at all: within two distances of a point that no unknown moves. */
interface IHungFrame {
  /** The point in the world. */
  readonly anchor: IAutoMovieVector3;

  /** The frame of the joint at that point, or `null` for a frame that no unknown moves. */
  readonly from: IAutoMovieResolvedFrame | null;

  /** Least and greatest distance from it, metres. Both are 0 for a frame that no unknown moves. */
  readonly least: number;
  readonly most: number;

  /** The limit behind them, or `null` for a frame that no unknown moves. */
  readonly limit: IAutoMovieStagingOpponentLimit | null;
}
