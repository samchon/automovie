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
import { firstJointOf } from "./firstJointOf";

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
  const own: IPoseProblem.IBody | undefined = bodies.find(
    ({ body }) => body === frame.body,
  );
  const still = (): IAutoMovieStagingResult<IHungFrame | null> => {
    const placed = placeFrame(scene.placing, frame);
    if (!placed.success) return placed;
    return {
      success: true,
      value: {
        anchor: placed.value.at.position,
        from: null,
        least: 0,
        most: 0,
        limit: null,
      },
    };
  };
  if (own === undefined) return still();
  const { rig, root, columns } = own;
  const joined: number | null = other.type === "fixed" && other.body === frame.body
    ? other.link
    : null;
  if (root && joined === null) return { success: true, value: null };

  const { parted, values }: IAutoMovieResolvedPose.IBody =
    scene.pose.bodies.find((one) => one.body === frame.body)!;
  const top: number = firstJointOf(own, frame.link, joined);
  if (top < 0) return still();
  // No joint moves what came off.
  if (parted !== undefined && parted.length > 0) {
    const way: ReadonlySet<number> = new Set(
      walkBetweenLinks(rig, frame.link, joined ?? 0),
    );
    for (
      let link: number = frame.link;
      way.has(link);
      link = rig.links[link]!.parent
    )
      if (parted.some((one) => one.link === link)) return still();
  }

  const { parent, joint } = rig.links[top]!;
  const transform: IAutoMovieRigidTransform = rig.rig.joints![joint]!.frame;
  const from: IAutoMovieResolvedFrame = {
    type: "fixed",
    body: frame.body,
    link: parent,
    site: -1,
    transform,
  };
  const hung = placeFrame(scene.placing, from);
  if (!hung.success) return hung;
  let freeCount: number = 0;
  for (let coordinate: number = 0; coordinate < columns.length; ++coordinate)
    if (columns[coordinate]! >= 0) ++freeCount;
  const free: Int32Array = new Int32Array(freeCount);
  let fill: number = 0;
  for (let coordinate: number = 0; coordinate < columns.length; ++coordinate)
    if (columns[coordinate]! >= 0) free[fill++] = coordinate;
  const bound = (props.boundReach ?? AutoMovieKinematicsReach.bound)({
    rig,
    from: { link: parent, transform },
    to: { link: frame.link, transform: frame.transform },
    values,
    free,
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
