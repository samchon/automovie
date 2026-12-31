import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";

type Dimension = AutoMovieArchetypeShield.Dimension;
type Length = IDetailForm.Length<Dimension>;

/** Shares of the distance from the hole to the rim at which two planks meet. */
const JOINTS = [0, 0.2, 0.5, 0.77] as const;

/** The two faces are bevelled back at the joints. The middle seven tenths meet square. */
const SECTIONS = [[-0.5, 0.012], [-0.35, 0], [0.35, 0], [0.5, 0.012]] as const;

/** A round wooden board of planks side by side, with the hand's hole through them. */
export function drawShieldPlanks(
  { acoustic, edge, hold, material }: Readonly<AutoMovieArchetypeShield.IForm>,
): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>[] {
  if (hold === "strapped" || material === "foam" || acoustic === "metal")
    return [];
  const hole = quantity<Dimension>("holeRadius");
  const thickness = quantity<Dimension>("boardThickness");
  const half = scaled(0.5, quantity<Dimension>("diameter"));
  const rim: Length = edge === "bound"
    ? difference(half, quantity<Dimension>("binding"))
    : half;
  const wide = difference(rim, hole);
  // Where a straight joint meets the circular edge, measured from +X.
  const angle = (share: Length): Length => ({
    function: "acos", of: quotient<Dimension>(sum(hole, scaled(share, wide)), rim),
  });
  const arc = (radius: Length, from: Length, to: Length, segments: number) => ({
    center: { x: 0, y: 0 },
    radii: { x: radius, y: radius },
    from, to, segments,
    start: { corner: true },
    end: { corner: true },
  });
  const plank = (index: number) => AutoMovieArchetypeSketch.loft<Dimension>(
    SECTIONS.map(([level, bevel]) => {
      const inner = angle(sum<Dimension>(JOINTS[index]!, bevel));
      const next = JOINTS[index + 1];
      const outer = next === undefined ? undefined : angle(difference<Dimension>(next, bevel));
      return AutoMovieArchetypeSketch.section<Dimension>(scaled(level, thickness), outer === undefined
        ? [arc(rim, scaled(-1, inner), inner, 16)]
        : [
            arc(rim, outer, inner, 6),
            arc(rim, scaled(-1, inner), scaled(-1, outer), 6),
          ]);
    }),
  );
  // The hand opening divides the central plank into two equal pieces.
  const start = angle(0);
  const centre = AutoMovieArchetypeSketch.loft<Dimension>([-0.5, 0.5].map((level) =>
    AutoMovieArchetypeSketch.section<Dimension>(scaled(level, thickness), [
      arc(rim, start, difference(180, start), 8),
      arc(hole, 180, 0, 16),
    ]),
  ));
  const halfBoard = [centre, ...JOINTS.map((_, index) => plank(index))];
  return [{
    part: "board",
    form: AutoMovieArchetypeSketch.group<Dimension>(halfBoard.flatMap((form) => [
      { form },
      { form, turn: { y: 180 } },
    ])),
  }];
}
