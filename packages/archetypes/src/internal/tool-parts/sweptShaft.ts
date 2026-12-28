import { scaled } from "../authored-measures/scaled";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { fitHandle } from "../object-parts/fitHandle";
import { shaftPiece } from "./shaftPiece";

/** Length of one hand's hold, metres; the CCOHS recommends a handle of about 120 mm. */
const HOLD: number = 0.12;

/**
 * The shaft of a tool that sweeps the floor, held as a whole at `grip` and by each hand at
 * `upperGrip` and `lowerGrip`.
 *
 * @param handle The author's own shaft, if any.
 * @param foot The height at which the shaft leaves the head, metres.
 * @param size The tool's sizes, metres.
 */
export function sweptShaft(
  handle: Parameters<typeof fitHandle>[0],
  foot: IObjectPart.Measure,
  size: Readonly<
    Record<
      "length" | "shaftDiameter" | "upperGripHeight" | "lowerGripHeight",
      IObjectPart.Measure
    >
  >,
): ReturnType<typeof fitHandle> {
  const radius: IObjectPart.Measure = scaled<string>(0.5, size.shaftDiameter);
  const shaft = shaftPiece(foot, size.length, radius, "wood");
  const hand = (height: IObjectPart.Measure): IObjectPart.ISite =>
    bodyGrip([0, height, 0], "y-z", HOLD, radius, { matter: "wood" });
  return fitHandle(
    handle,
    { at: [0, foot, 0] },
    {
      pieces: { shaft: shaft.piece },
      sites: {
        grip: shaft.grip,
        upperGrip: hand(size.upperGripHeight),
        lowerGrip: hand(size.lowerGripHeight),
      },
    },
  );
}
