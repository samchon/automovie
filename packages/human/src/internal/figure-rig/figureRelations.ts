import { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigJoint,
  IAutoMovieRigRelationApart,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { FIGURE_SIDES } from "./FIGURE_SIDES";
import type { IHumanFigure } from "./IHumanFigure";
import { restFrames } from "./restFrames";

/**
 * State that each forearm and each hand keeps out of the trunk, so that whoever solves a pose
 * finds the elbow a place outside the body.
 *
 * The upper arm is left out, because it hangs on the trunk and overlaps it by construction, and
 * the forearm begins at its lower end. The fingers go with the hand.
 *
 * The pairs are declared. Calculated is one distance for each, once for a person: an arm that
 * hangs at rest lies in the hips of some people, and may lie no deeper in any other pose. A
 * staging that states a touch, such as a hand on the hip, outranks these relations.
 *
 * @param joints The joints of the figure, parents first.
 */
export function figureRelations(
  { solids }: Pick<IHumanFigure, "solids">,
  joints: readonly IAutoMovieRigJoint[],
): readonly IAutoMovieRigRelationApart[] {
  const arms: ReadonlySet<string> = new Set(
    FIGURE_SIDES.flatMap((side) => [`${side}LowerArm`, `${side}Hand`]),
  );
  const segments = solids
    .map(({ carrier: { bone }, shapes }) => ({ bone, shapes }))
    .filter(({ bone }) => arms.has(bone) || TRUNK.has(bone));
  const { pairs, read } = AutoMovieGeometrySeparationOperations.prepareSeparationSet(
    {
      bodies: [{ bones: segments.map(({ bone }) => bone), segments }],
      gap: (first, second) => (arms.has(first.bone) === arms.has(second.bone)
        ? null
        : 0),
    },
  );
  const frames: ReadonlyMap<string, IAutoMovieRigidTransform> = restFrames(
    joints,
  );
  const rest: readonly Float64Array[] = [
    Float64Array.from(
      segments.flatMap(({ bone }) => {
        const frame: IAutoMovieRigidTransform | undefined = frames.get(bone);
        if (frame === undefined) return [0, 0, 0, 0, 0, 0, 1];
        const { position: p, rotation: r } = frame;
        return [p.x, p.y, p.z, r.x, r.y, r.z, r.w];
      }),
    ),
  ];
  const out = AutoMovieGeometrySeparationOperations.createSeparation();
  return pairs.map(({ first, second }, pair): IAutoMovieRigRelationApart => {
    const [arm, trunk] = arms.has(first.bone)
      ? [first.bone, second.bone]
      : [second.bone, first.bone];
    read(pair, rest, out);
    return {
      type: "apart",
      id: `${arm}/${trunk}`,
      a: [arm],
      b: [trunk],
      gap: Math.min(0, out.distance),
      tolerance: TOLERANCE,
    };
  });
}

/** The links of the trunk. */
const TRUNK: ReadonlySet<string> = new Set(["hips", "spine", "chest"]);

/** Metres by which a solve of several chains may miss a target. */
const TOLERANCE: number = 0.001;
