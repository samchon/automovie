import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IBentPart } from "../model-runtime/IBentPart";
import { followPlaces } from "../model-runtime/followPlaces";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { inverse } from "../rotation/quaternion/inverse";
import { multiply } from "../rotation/quaternion/multiply";
import { prepareShortestArcFrom } from "../rotation/prepareShortestArcFrom";

/** Carry a child or site through its stated places on the part rig's local Y axes. */
export function buildPartFollowChain(
  idPrefix: string,
  rootLink: string,
  places: readonly { readonly leader: number; readonly frame: IAutoMovieTransform }[],
  still: number,
  by: string,
  closed: boolean,
  path: readonly (string | number)[],
  allocateLinkId: (preferred: string) => string,
  tell: (reason: string) => void,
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
} {
  const restFrame: IAutoMovieTransform = places[still]!.frame;
  const made = followPlaces(
    {
      id: idPrefix,
      parent: () => null,
      by: { of: by },
      ...(closed ? { repeats: true as const } : {}),
      path,
    },
    places,
    still,
    tell,
  );
  if (made.length === 0) {
    return {
      mountLink: rootLink,
      rootToMount: restFrame,
      joints: [],
    };
  }

  const alignUp: ReturnType<typeof prepareShortestArcFrom> = prepareShortestArcFrom({
    x: 0,
    y: 1,
    z: 0,
  });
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
    const align: IAutoMovieQuaternion = alignUp(joint.direction);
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
