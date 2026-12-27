import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { IPoseProblem } from "./IPoseProblem";

/**
 * The last joint before a frame, as a frame of the link that bears it.
 *
 * What lies behind that joint only turns about it. So with the attitude of the frame the joint has a
 * place of its own, which the joints before it have to reach.
 *
 * @returns `null` where no joint moves the frame, or where the last one also slides.
 */
export function pivotFrame(
  { bodies }: Pick<IPoseProblem, "bodies">,
  { pose }: IMeasuringScene,
  frame: IAutoMovieResolvedFrame,
): IAutoMovieResolvedFrame | null {
  if (frame.type !== "fixed") return null;
  const own: IPoseProblem.IBody | undefined = bodies.find(
    ({ body }) => body === frame.body,
  );
  if (own === undefined) return null;
  const { rig, columns } = own;
  const { parted } = pose.bodies.find(({ body }) => body === frame.body)!;
  for (let link: number = frame.link; link >= 0; link = rig.links[link]!.parent) {
    // No joint moves what came off.
    if (parted?.some((one) => one.link === link)) return null;
    const { first, count, parent, joint } = rig.links[link]!;
    if (
      !columns.subarray(first, first + count).some((
      unknown: number,
    ): boolean => unknown >= 0)
    )
      continue;
    return parent >= 0 && rig.coordinates.slice(first, first + count).every((
      { unit },
    ) => unit === "deg")
      ? {
          type: "fixed",
          body: frame.body,
          link: parent,
          site: -1,
          transform: rig.rig.joints![joint]!.frame,
        }
      : null;
  }
  return null;
}
