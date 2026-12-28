import type {
  IAutoMoviePartCourse,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IBentPart } from "../model-runtime/IBentPart";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { followPlaces } from "../model-runtime/followPlaces";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { inverse } from "../rotation/quaternion/inverse";
import { multiply } from "../rotation/quaternion/multiply";
import { shortestArcBetween } from "../rotation/shortestArcBetween";

/**
 * Lower one course copy's travel stations into a chain of +Y-aligned follower joints
 * (sliders and optional hinge) mounted on `rootLink`, plus their table coupling rows.
 */
export function buildPartTravelChain(
  idPrefix: string,
  copyIndex: number,
  rootLink: string,
  stations: readonly { readonly steps: number; readonly frame: IAutoMovieTransform }[],
  travels: IAutoMoviePartCourse.ITravel,
  closed: boolean,
  path: readonly (string | number)[],
  allocateLinkId: (preferred: string) => string,
  issues: ModelIssues,
): {
  readonly mountLink: string;
  readonly rootToMount: IAutoMovieTransform;
  readonly joints: readonly {
    readonly linkId: string;
    readonly parent: string;
    readonly restInParent: IAutoMovieTransform;
    readonly kind: "hinge" | "slide";
    readonly unit: "deg" | "m";
    readonly range: readonly [number, number] | null;
    readonly rows: readonly IBentPart.IRow[];
    readonly repeats: boolean;
  }[];
} | null {
  const step: number = travels.step === "distance" ? 1 : travels.step;
  const places = stations.map(({ steps, frame }) => ({
    leader: steps * step,
    frame,
  }));
  let still: number = places.findIndex(({ leader }) => leader === 0);
  if (still < 0) still = 0;
  if (step < 0) {
    places.reverse();
    still = places.length - 1 - still;
  }
  const restFrame: IAutoMovieTransform = places[still]!.frame;
  const made = followPlaces(
    {
      id: idPrefix,
      parent: () => null,
      by: { of: travels.by },
      ...(closed ? { repeats: true as const } : {}),
      path,
    },
    places,
    still,
    (reason: string): void => {
      if (copyIndex === 0) {
        issues.tell("model.assembly", "unsupported", path, reason, travels.by);
      }
    },
  );
  if (made.length === 0) {
    return {
      mountLink: rootLink,
      rootToMount: restFrame,
      joints: [],
    };
  }

  const unitY = { x: 0, y: 1, z: 0 };
  const joints: {
    readonly linkId: string;
    readonly parent: string;
    readonly restInParent: IAutoMovieTransform;
    readonly kind: "hinge" | "slide";
    readonly unit: "deg" | "m";
    readonly range: readonly [number, number] | null;
    readonly rows: readonly IBentPart.IRow[];
    readonly repeats: boolean;
  }[] = [];

  let currentParent: string = rootLink;
  let prevAlign: IAutoMovieQuaternion | null = null;
  for (const joint of made) {
    const linkId: string = allocateLinkId(joint.id);
    const align: IAutoMovieQuaternion = shortestArcBetween(unitY, joint.direction);
    const restInParent: IAutoMovieTransform =
      prevAlign === null
        ? compose(restFrame, {
            translation: { x: 0, y: 0, z: 0 },
            rotation: align,
            scale: { x: 1, y: 1, z: 1 },
          })
        : {
            translation: { x: 0, y: 0, z: 0 },
            rotation: multiply(inverse(prevAlign), align),
            scale: { x: 1, y: 1, z: 1 },
          };
    joints.push({
      linkId,
      parent: currentParent,
      restInParent,
      kind: joint.kind === "slider" ? "slide" : "hinge",
      unit: joint.kind === "slider" ? "m" : "deg",
      range: joint.range,
      rows: joint.follows?.rows ?? [],
      repeats: Boolean(joint.follows?.repeats),
    });
    currentParent = linkId;
    prevAlign = align;
  }

  const rootToMount: IAutoMovieTransform =
    prevAlign === null
      ? identity()
      : {
          translation: { x: 0, y: 0, z: 0 },
          rotation: inverse(prevAlign),
          scale: { x: 1, y: 1, z: 1 },
        };

  return {
    mountLink: currentParent,
    rootToMount,
    joints,
  };
}
