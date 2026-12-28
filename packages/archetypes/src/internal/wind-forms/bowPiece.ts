import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { drawBow } from "../wind-instrument/drawBow";

type Measure = IObjectPart.Measure;

const { less, times } = MEASURE;

/** Corners round the tube. An even count has one farthest from the middle of the bend. */
const CORNERS: number = 24;

/**
 * A hollow tube bent into a half or a quarter of a circle.
 *
 * It starts at its own origin toward `+Z` and turns toward `+X`.
 *
 * @param bow Its `radius` at the axis of the tube, the outer radius `tube` of the tube, its `bore`
 *   as a share of that radius, and whether it comes back beside itself, which is a `half`.
 * @param more Its place, matter and mass, and what high detail adds to it.
 */
export function bowPiece(
  bow: {
    readonly radius: Measure;
    readonly tube: Measure;
    readonly bore: number;
    readonly half: boolean;

    /** Straight lengths of the bend; as many as it needs when absent. */
    readonly segments?: number;
  },
  more: Omit<IObjectPart.IPiece, "shape" | "volume" | "drawing"> &
    Pick<Parameters<typeof drawBow<string>>[0], "ferrules" | "drain">,
): IObjectPart.IPiece {
  const { radius, tube, bore, half, segments } = bow;
  const { ferrules, drain, ...rest } = more;
  const turn: number = half ? 180 : 90;
  const circle = (share: number) => [
    {
      center: { x: 0, y: 0 },
      radii: { x: times(share, tube), y: times(share, tube) },
      from: 0,
      to: 360,
      segments: CORNERS,
    },
  ];
  const inner: Measure = times(bore, tube);
  return {
    ...rest,
    shape: {
      type: "extrusion",
      outer: circle(1),
      holes: [circle(bore)],
      course: {
        along: { pieces: [{ radius, turn }] },
        ...(segments !== undefined ? { segments } : {}),
      },
    },
    // Pappus: the wall's section times the way of its middle.
    volume: times(
      (Math.PI * Math.PI * turn) / 180,
      times(less(times(tube, tube), times(inner, inner)), radius),
    ),
    drawing: drawBow<string>({ id: "bow", radius, tube, half, ferrules, drain }).form,
  };
}
