import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

export function place(reference: readonly IAutoMovieHumanSegmentJoint[], person: readonly IAutoMovieHumanSegmentJoint[], support: string, up: AutoMovieVector3Tuple): readonly IAutoMovieHumanSegmentJoint[] {
  if (Math.abs(AutoMovieHumanSegmentFrame.dot(up, up) - 1) > 1e-9) throw new Error("standing root needs a unit floor normal");
  const roots: IAutoMovieHumanSegmentJoint[] = person.filter(
    (joint: IAutoMovieHumanSegmentJoint): boolean => joint.parent === null,
  );
  if (roots.length !== 1) throw new Error("standing root needs a chain with exactly one root, found " + roots.length);

  // The support's height on each chain at its reference rotations: the standing pose both chains were authored in.
  function height(chain: readonly IAutoMovieHumanSegmentJoint[]): number {
    const frame: IAutoMovieHumanSegmentFrame | undefined = AutoMovieHumanSegmentFrame.world(chain, (): undefined => undefined).get(
      support,
    );
    if (frame === undefined) throw new Error("standing root's supporting segment is absent: " + support);
    return AutoMovieHumanSegmentFrame.dot(frame.origin, up);
  }
  const rise: number = height(reference) - height(person);
  if (rise === 0) return person;

  // Moving the root moves every segment by the same vector, so the support regains its height and nothing else changes.
  const root: IAutoMovieHumanSegmentJoint = roots[0]!;
  return person.map(
    (joint: IAutoMovieHumanSegmentJoint): IAutoMovieHumanSegmentJoint => (joint === root
      ? {
          ...joint,
          offset: AutoMovieHumanSegmentFrame.add(
            joint.offset,
            AutoMovieHumanSegmentFrame.scale(up, rise),
          ),
        }
      : joint),
  );
}
