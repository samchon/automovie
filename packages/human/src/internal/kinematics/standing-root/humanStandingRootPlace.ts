import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { humanSegmentFrameWorld } from "../segment-frame/humanSegmentFrameWorld";

/**
 * A person's chain with its root moved along `up` so that the supporting segment's origin stands as high as on the reference chain.
 * A person whose support already stands there gets the given chain itself.
 *
 * @param reference The chain the floor was read on: its supporting segment's height is the one to keep.
 * @param person The person's chain, the same tree with edited offsets, parent first.
 * @param support The supporting segment's name, the one whose frame holds the sole.
 * @param up The floor's unit normal in the figure's frame.
 */
export function humanStandingRootPlace(
  reference: readonly IAutoMovieHumanSegmentJoint[],
  person: readonly IAutoMovieHumanSegmentJoint[],
  support: string,
  up: AutoMovieVector3Tuple,
): readonly IAutoMovieHumanSegmentJoint[] {
  if (Math.abs(AutoMovieGeometrySolidVector.dot(up, up) - 1) > 1e-9)
    throw new Error("standing root needs a unit floor normal");
  const roots: IAutoMovieHumanSegmentJoint[] = person.filter(
    (joint: IAutoMovieHumanSegmentJoint): boolean => joint.parent === null,
  );
  if (roots.length !== 1)
    throw new Error("standing root needs a chain with exactly one root, found " + roots.length);

  // The support's height on each chain at its reference rotations: the standing pose both chains were authored in.
  function height(chain: readonly IAutoMovieHumanSegmentJoint[]): number {
    const frame: IAutoMovieHumanSegmentFrame | undefined = humanSegmentFrameWorld(chain, (): undefined => undefined).get(
      support,
    );
    if (frame === undefined)
      throw new Error("standing root's supporting segment is absent: " + support);
    return AutoMovieGeometrySolidVector.dot(frame.origin, up);
  }
  const rise: number = height(reference) - height(person);
  if (rise === 0) return person;

  // Moving the root moves every segment by the same vector, so the support regains its height and nothing else changes.
  const root: IAutoMovieHumanSegmentJoint = roots[0]!;
  return person.map(
    (joint: IAutoMovieHumanSegmentJoint): IAutoMovieHumanSegmentJoint => (joint === root
      ? {
          ...joint,
          offset: AutoMovieGeometrySolidVector.add(
            joint.offset,
            AutoMovieGeometrySolidVector.scale(up, rise),
          ),
        }
      : joint),
  );
}
