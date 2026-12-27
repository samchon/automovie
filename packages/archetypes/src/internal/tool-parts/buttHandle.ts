import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { fitHandle } from "../object-parts/fitHandle";
import { rodPiece } from "../object-parts/rodPiece";

/** Length of a hand's hold, metres; the CCOHS recommends a handle of about 120 mm. */
const HOLD: number = 0.12;

/**
 * An upright round handle from the butt at the origin to the head above it.
 *
 * @param handle The author's own handle, if any.
 * @param own The height of the head's foot, the radius and the matter. The hand holds
 *   `gripLength` of it, at the butt where `atButt` is set and below the head elsewhere.
 */
export function buttHandle(
  handle: Parameters<typeof fitHandle>[0],
  own: {
    readonly end: IObjectPart.Measure;
    readonly radius: IObjectPart.Measure;
    readonly matter: IObjectPart.Matter;
    readonly gripLength?: IObjectPart.Measure;
    readonly atButt?: true;
  },
): ReturnType<typeof fitHandle> {
  const { end, radius, matter } = own;
  const held: IObjectPart.Measure = {
    operator: "min",
    left: end,
    right: own.gripLength ?? HOLD,
  };
  const half: IObjectPart.Measure = scaled<string>(0.5, held);
  return fitHandle(
    handle,
    { at: [0, end, 0], turn: OBJECT_TURNS.Y_TO_NEG_Y },
    {
      pieces: {
        handle: rodPiece(radius, end, { matter, at: [0, scaled<string>(0.5, end), 0] }),
      },
      sites: {
        grip: bodyGrip(
          [0, own.atButt ? half : difference<string>(end, half), 0],
          "y-z",
          held,
          radius,
          { matter },
        ),
      },
    },
  );
}
