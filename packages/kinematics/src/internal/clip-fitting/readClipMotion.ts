import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieResolvedLink,
  IAutoMovieResolvedRig,
  IAutoMovieRigJoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { CLIP_DEGENERATE } from "./CLIP_DEGENERATE";
import type { IClipMotion } from "./IClipMotion";

/** Read the joint that leads to a link of the rig. The root link has none. */
export function readClipMotion(
  rig: IAutoMovieResolvedRig,
  link: number,
): IClipMotion {
  const { joint, first }: IAutoMovieResolvedLink = rig.links[link]!;
  const { frame, motion }: IAutoMovieRigJoint = rig.rig.joints![joint]!;
  if (motion.type === "ball") {
    const across: IAutoMovieVector3 = V.cross(motion.axis, motion.side);
    const turn = (
      kind: "swing-x" | "swing-y" | "twist",
      axis: IAutoMovieVector3,
    ): IClipMotion.ITurn => ({
      coordinate: rig.coordinates.findIndex(
        (one) => one.link === link && one.motion === kind,
      ),
      axis,
      spare: false,
    });
    return {
      link,
      frame,
      ball: true,
      slides: [],
      turns: [
        turn("swing-x", motion.side),
        turn("swing-y", across),
        turn("twist", motion.axis),
      ],
    };
  }
  const axes: { readonly coordinate: number; readonly axis: IAutoMovieVector3 }[] = [];
  const slides: IClipMotion.ISlide[] = [];
  motion.axes.forEach((axis, index) => {
    if (axis.motion === "turn")
      axes.push({ coordinate: first + index, axis: axis.direction });
    else slides.push({ coordinate: first + index, axis: axis.direction, after: axes.length });
  });
  const chosen: ReadonlySet<number> = chooseThree(axes.map(({ axis }) => axis));
  return {
    link,
    frame,
    ball: false,
    slides,
    turns: axes.map((axis, index) => ({ ...axis, spare: !chosen.has(index) })),
  };
}

/** The three axes that span the greatest volume, the earliest among equals. */
function chooseThree(axes: readonly IAutoMovieVector3[]): ReadonlySet<number> {
  if (axes.length <= 3) return new Set(axes.keys());
  let greatest: number = -1;
  let chosen: readonly number[] = [];
  for (let a: number = 0; a < axes.length; ++a)
    for (let b: number = a + 1; b < axes.length; ++b)
      for (let c: number = b + 1; c < axes.length; ++c) {
        const volume: number = Math.abs(
          V.dot(axes[a]!, V.cross(axes[b]!, axes[c]!)),
        );
        if (volume <= greatest + CLIP_DEGENERATE) continue;
        greatest = volume;
        chosen = [a, b, c];
      }
  return new Set(chosen);
}
