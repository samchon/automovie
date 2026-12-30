import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieStagingRank,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStatement,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieKinematicsWorkSharing } from "../../services/AutoMovieKinematicsWorkSharing";
import { listAtoms } from "../staging-reading/listAtoms";
import type { IContent } from "./IContent";
import type { IProblemImage } from "./IProblemImage";
import type { IProblemNames } from "./IProblemNames";
import type { IProblemView } from "./IProblemView";
import type { ISpanProblem } from "./ISpanProblem";
import type { IWrittenProblem } from "./IWrittenProblem";
import { createContent } from "./createContent";
import { numberProblemRigs } from "./numberProblemRigs";
import { readKnot } from "./readKnot";
import { statementInterval } from "./statementInterval";
import { writeMotionContent } from "./writeMotionContent";
import { writeRigContent } from "./writeRigContent";
import { writeStatementContent } from "./writeStatementContent";

/**
 * Prepare to write a problem through its images, without its place, its time, its names and its
 * side. The answer is `null` when something in it cannot be written so.
 *
 * It holds the links that are read, the movement below the correction, what is open and
 * when it is solved, and what every statement asks. What no image changes is read once for all.
 */
export function prepareProblemContent(
  props: AutoMovieKinematicsWorkSharing.IProps,
  problem: ISpanProblem,
  frame: IAutoMovieRigidTransform,
  bases: ReadonlyMap<number, readonly IAutoMovieResolvedStatement[]>,
  rigNumber: IProblemView["rigNumber"] = numberProblemRigs(),
): (image: IProblemImage) => IWrittenProblem | null {
  const { staging, schedule } = props;
  const { span, bodies, statements } = problem;
  const reach: number = Math.max(
    0,
    ...bodies.map((one) => reachOf(staging.bodies[one.body]!.rig, one.links)),
  );
  // Of the ranks only their order counts.
  const ranks: readonly AutoMovieStagingRank[] = [...new Set(statements.flatMap((
    number: number,
  ): readonly AutoMovieStagingRank[] => {
    const { rank } = staging.statements[number]!;
    return rank === null ? [] : [rank];
  }))].sort((a, b): number => a - b);
  const stated: ReadonlyMap<number, ReadonlySet<number>> = listStated();
  const root: IRoot | null = findRoot();

  return (image) => {
    const names: ReadonlyMap<number, IProblemNames> = new Map(
      bodies.map(
        (
          { body, links, coordinates },
          place: number,
        ): [number, IProblemNames] => {
          const shown = image.bodies.get(body)!;
          return [
            body,
            {
              place,
              links: inOrder(links, shown.links),
              coordinates: inOrder(coordinates, shown.coordinates),
            },
          ];
        },
      ),
    );
    const view: IProblemView = {
      rigNumber,
      props,
      problem,
      frame: { position: frame.position, rotation: signOf(image) },
      image,
      names,
    };
    const content: IContent = createContent(reach, span.interval);
    for (const one of bodies) {
      content.text("body", one.root);
      if (
        !writeRigContent(content, view, one, names.get(one.body)!) ||
        !writeMotionContent(content, view, one)
      )
        return null;
      const { coordinates } = names.get(one.body)!;
      const based: ReadonlySet<number> | undefined = stated.get(one.body);
      content.text("open", one.free);
      content.sorted(
        one.open.map(
          (coordinate: number) => (part: IContent): void =>
            part.text(
              coordinates.get(coordinate)!,
              based?.has(coordinate) === true,
            ),
        ),
      );
    }
    content.text("solves");
    for (
      const second of
      [span.violated.start, span.violated.end, ...span.seconds]
    )
      content.second(second);
    for (const number of statements)
      if (!writeStatementContent(content, view, number, ranks)) return null;
    return { text: content.read(), view };
  };

  /** An attitude and its opposite are one, so the first root that moves freely chooses the sign for all. */
  function findRoot(): IRoot | null {
    for (const { body, root: isRead } of bodies) {
      if (!isRead) continue;
      const own = props.pieces.find(
        (one): boolean => one.body === body && one.interval.start <= span.interval.start && one.interval.end > span.interval.start,
      );
      if (own === undefined || own.attitude === null || own.holder >= 0)
        continue;
      const [x, y, z, w] = readKnot(
        own.attitude,
        span.interval.start,
        "right",
      ).value as unknown as readonly [number, number, number, number];
      return { body, attitude: { x, y, z, w } };
    }
    return null;
  }

  function signOf(image: IProblemImage): IAutoMovieQuaternion {
    if (root === null) return frame.rotation;
    const { inverse, multiply } = AutoMovieGeometryQuaternion;
    const shown: IAutoMovieQuaternion = multiply(
      multiply(multiply(image.side, inverse(frame.rotation)), root.attitude),
      image.bodies.get(root.body)!.back,
    );
    const greatest: number = [shown.x, shown.y, shown.z, shown.w].reduce(
      (most: number, part: number): number => (Math.abs(part) > Math.abs(most)
        ? part
        : most),
      0,
    );
    return greatest >= 0
      ? frame.rotation
      : {
          x: -frame.rotation.x,
          y: -frame.rotation.y,
          z: -frame.rotation.z,
          w: -frame.rotation.w,
        };
  }

  /** Coordinates that a base states in the span, by body. Their rest does not count for a correction. */
  function listStated(): ReadonlyMap<number, ReadonlySet<number>> {
    const known: Map<number, Set<number>> = new Map(
      bodies.filter(({ open }) => open.length > 0).map(({ body }) => [
        body,
        new Set(),
      ]),
    );
    for (const [body, own] of known)
      for (const one of bases.get(body) ?? []) {
        if (!happens(one)) continue;
        for (const atom of listAtoms(one))
          if (atom.type === "coordinate" && atom.path[0] === "keys")
            atom.use.coordinates.forEach((coordinate) => own.add(coordinate));
      }
    return known;
  }

  function happens(one: IAutoMovieResolvedStatement): boolean {
    const time: IAutoMovieMotionInterval | null = statementInterval(
      one,
      schedule,
    );
    return time !== null &&
      time.start < span.interval.end &&
      time.end > span.interval.start;
  }
}

/** The attitude of a root in the world at the begin of the span. */
interface IRoot {
  readonly body: number;
  readonly attitude: IAutoMovieQuaternion;
}

/** Number what is read in the order of its images. */
function inOrder(
  numbers: readonly number[],
  images: Int32Array,
): ReadonlyMap<number, number> {
  return new Map(
    [...numbers].sort((a: number, b: number): number => images[a]! - images[b]!).map(
      (number: number, place: number): [number, number] => [number, place],
    ),
  );
}

/** The longest way from the root to a link that is read, metres, with every slide at its farthest. */
function reachOf(
  { rig, links, coordinates }: IAutoMovieResolvedRig,
  read: readonly number[],
): number {
  const reach: Map<number, number> = new Map();
  for (const link of read) {
    const { parent, joint, first, count } = links[link]!;
    let own: number = joint < 0
      ? 0
      : (reach.get(parent) ?? 0) + AutoMovieGeometryVector3.length(rig.joints![joint]!.frame.position);
    for (let slot: number = 0; slot < count; ++slot) {
      const { motion, least, most } = coordinates[first + slot]!;
      if (motion === "slide") own += Math.max(Math.abs(least), Math.abs(most));
    }
    reach.set(link, own);
  }
  return Math.max(0, ...reach.values());
}
