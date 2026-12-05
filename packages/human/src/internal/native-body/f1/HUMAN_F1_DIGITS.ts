import type { IAutoMovieHumanConicLoft, IAutoMovieHumanConicSection, IAutoMovieHumanF1 } from "@automovie/interface";
import { humanConicLoftReader } from "../../conic/conic-loft/humanConicLoftReader";
import { humanConicSectionOffsets } from "../../conic/conic-section/humanConicSectionOffsets";
import { humanConicSectionPrepare } from "../../conic/conic-section/humanConicSectionPrepare";
import { humanRootMergeExtend } from "../../root-attachment/root-merge/humanRootMergeExtend";
import { humanTipDomeStart } from "../../conic/tip-dome/humanTipDomeStart";
import { AutoMovieHumanF1DigitRoots } from "../../digit/AutoMovieHumanF1DigitRoots";
import { AutoMovieHumanF1FingerIndex } from "../../digit/AutoMovieHumanF1FingerIndex";
import { AutoMovieHumanF1FingerMiddle } from "../../digit/AutoMovieHumanF1FingerMiddle";
import { AutoMovieHumanF1FingerPinky } from "../../digit/AutoMovieHumanF1FingerPinky";
import { AutoMovieHumanF1FingerRing } from "../../digit/AutoMovieHumanF1FingerRing";
import { AutoMovieHumanF1FingerThumb } from "../../digit/AutoMovieHumanF1FingerThumb";
import { AutoMovieHumanF1ToeBig } from "../../digit/AutoMovieHumanF1ToeBig";
import { AutoMovieHumanF1ToeIndex } from "../../digit/AutoMovieHumanF1ToeIndex";
import { AutoMovieHumanF1ToeLittle } from "../../digit/AutoMovieHumanF1ToeLittle";
import { AutoMovieHumanF1ToeMiddle } from "../../digit/AutoMovieHumanF1ToeMiddle";
import { AutoMovieHumanF1ToeRing } from "../../digit/AutoMovieHumanF1ToeRing";

/**
 * The least shoulder of a toe's arcs
 * (`AutoMovieHumanConicSection.ILayout.least`). The big toe's arc from its
 * top to its medial side held shoulders of 0.24 and 0.27 at its last two
 * knots, 43 and 53 mm: an arc that hugs its chord turns at its ends, and the
 * toe's medial side stood a corner that its short cap carried into a fan of
 * facets (`toes.front` px 640..790 x 440..540, folds of 33 degrees). The
 * bound is the knee's (`FamilyConicBody.ts --least=0.3`); every other toe's
 * arcs and every toe's first section already hold 0.34 or more, so the seams
 * read on the toes' first rings (`fanSeams`) do not move.
 */
const TOE_LEAST: number = 0.3;

/**
 * The length of a toe's dome as a share of its section's mean reach where the
 * dome starts (`rounded`). The big toe's reference section reaches 7.95 mm on
 * average 3.13 mm before its tip and 10.97 mm at 13.13 mm (its fitted fields
 * at 53 and 43 mm, within 0.6 mm of the skin): a half ellipse through the
 * first whose foot stands on the wall is 8 mm long on a reach of 10 mm. A
 * dome as long as its reach (share 1) drew the big toe's end as a tapered
 * ellipsoid on `toes.left`, where the reference's is blunt.
 */
const TOE_DOME: number = 0.8;

/**
 * A finger's and the thumb's dome over the mean reach of the section it
 * starts from, read on f1's reference as half ellipsoids: index, middle, ring
 * and little finger 1.78, 1.39, 1.36 and 1.45; thumb 1.09.
 */
const FINGER_DOME: number = 1.5;

const THUMB_DOME: number = 1.1;

/**
 * The largest turn of a toe's ring between two neighbouring phases, radians
 * (`AutoMovieHumanConicLoft.IFamily.turn`), the arm's. On the uniform 48
 * phases a toe takes by its girth, the big toe's medial side, where its
 * section turns fastest, stood as flat strips along the toe that read as a
 * fan of facets from the front (`toes.front` px 640..790 x 440..540), as the
 * forefoot's edge did on the leg's uniform phases. Only a toe whose fit held
 * an arc under `TOE_LEAST` has such a corner, the big toe alone: spaced by
 * turn at 0.1 or 0.2 rad, the little toe's band folded at its plantar fork
 * (edges of 130 to 170 degrees over 32 to 53 edges at [132, 1, 198], against
 * none past 112 on its uniform phases), since its ring's phases moved under
 * the fork's fill.
 */
const TOE_TURN: number = 0.1;

/**
 * Rings a toe's dome is meshed in (`AutoMovieHumanConicLoft.ITip.rings`). The
 * dome turns its normal a quarter turn from the wall to the tip, and the
 * cap's twelve rings, at equal steps of the root of the distance to the tip,
 * turned it 6 to 9 degrees each: under flat shading every toe's tip stood as
 * a bullseye of bands (`toes.front` px 200..260 x 520..570 and 540..600 x
 * 440..500). Thirty turn it 3 degrees or less each.
 */
const TOE_CAP_RINGS: number = 30;

/**
 * A toe whose closed end is a round dome: its cap starts as far before its
 * tip as `TOE_DOME` of the mean reach of its section there (the mean of its
 * four extents), so the end is a half ellipsoid on that section.
 *
 * Each toe's fields were fitted up to the last station whose plane still cuts
 * a loop of the reference, 3.1 to 3.6 mm before its tip, and the cap closed
 * from there (`ITip.from` at the last knot). There the reference's section is
 * already the dome's (the big toe's 15 by 17 mm at 53 mm against 19 by 25 at
 * 43), but a natural cubic has no bend at its last knot, so the wall ran on
 * straight to 53 mm and the cap, 3.1 mm long, closed it as a flat disc ringed
 * where the cap starts (`toes.left` px 700..840 x 330..600); on the small
 * toes, whose walls still shrink fast there, the cap continued their taper to
 * a point. Started where the dome's length is its share of the reach (found
 * by fixed-point iteration from the last knot), the cap's law draws the dome
 * itself. A toe also holds its arcs at `TOE_LEAST`, and one whose fit held an
 * arc under it spaces its phases by `TOE_TURN`.
 *
 * @param family A toe as fitted, closing at its last knot.
 */
function rounded(
  family: IAutoMovieHumanConicLoft.IFamily,
): IAutoMovieHumanConicLoft.IFamily {
  const layout: IAutoMovieHumanConicSection.ILayout = {
    ...family.layout,
    least: TOE_LEAST,
  };
  // Only a toe whose fit held an arc under the bound has a corner to space its phases about.
  const { shoulders }: { shoulders: number } =
    humanConicSectionOffsets(family.layout);
  const cornered: boolean = family.values
    .slice(shoulders)
    .some((field: number[]): boolean =>
      field.some((x: number): boolean => x < TOE_LEAST),
    );
  return {
    ...family,
    layout,
    ...(cornered ? { turn: TOE_TURN } : {}),
    tips: domed(family, TOE_DOME).tips,
  };
}

/**
 * A digit whose closed end is a half ellipsoid a share of its own reach long
 * (`AutoMovieHumanTipDome`), where the stored cap closed from the last
 * section the reference was cut at, as a flat lid.
 */
function domed(
  family: IAutoMovieHumanConicLoft.IFamily,
  share: number,
): IAutoMovieHumanConicLoft.IFamily {
  const end: IAutoMovieHumanConicLoft.ITip = family.tips![1]!;
  const last: number = family.knots.at(-1)!;
  const read: (s: number) => number[] =
    humanConicLoftReader(family);
  const resolve = humanConicSectionPrepare(family.layout);
  const reach = (s: number): number => {
    const chain: IAutoMovieHumanConicSection.IChain = resolve(
      read(Math.min(s, last)),
    );
    return (
      chain.guides.reduce(
        (sum: number, g: number, q: number): number =>
          sum + Math.abs(chain.input.points[g]![q % 2]!),
        0,
      ) / 4
    );
  };
  const from: number = Math.min(
    humanTipDomeStart(reach, end.tip, share, family.knots[1]!).from,
    last,
  );
  return {
    ...family,
    tips: [family.tips![0], { ...end, from, rings: TOE_CAP_RINGS }],
  };
}

/** A digit carried back into its limb (`AutoMovieHumanF1DigitRoots`). */
function rooted(
  family: IAutoMovieHumanConicLoft.IFamily,
): IAutoMovieHumanConicLoft.IFamily {
  return humanRootMergeExtend(
    family,
    [
      ...AutoMovieHumanF1DigitRoots.arm,
      ...AutoMovieHumanF1DigitRoots.leg,
    ].find(({ digit }): boolean => digit === family.name)!.root,
  );
}

/**
 * The digits sewn to the body, each merged onto its limb's closed end
 * (`AutoMovieHumanF1DigitRoots`). A toe's end is a round dome (`rounded`).
 */
export const HUMAN_F1_DIGITS: readonly IAutoMovieHumanF1.IDigit[] = [
  {
    family: rooted(domed(AutoMovieHumanF1FingerMiddle, FINGER_DOME)),
    limb: "arm",
    knuckle: true,
  },
  {
    family: rooted(domed(AutoMovieHumanF1FingerRing, FINGER_DOME)),
    limb: "arm",
    knuckle: true,
  },
  {
    family: rooted(domed(AutoMovieHumanF1FingerIndex, FINGER_DOME)),
    limb: "arm",
    knuckle: true,
  },
  {
    family: rooted(domed(AutoMovieHumanF1FingerPinky, FINGER_DOME)),
    limb: "arm",
    knuckle: true,
  },
  {
    family: rooted(domed(AutoMovieHumanF1FingerThumb, THUMB_DOME)),
    limb: "arm",
    knuckle: false,
  },
  {
    family: rooted(rounded(AutoMovieHumanF1ToeBig)),
    limb: "leg",
    knuckle: true,
  },
  {
    family: rooted(rounded(AutoMovieHumanF1ToeIndex)),
    limb: "leg",
    knuckle: true,
  },
  {
    family: rooted(rounded(AutoMovieHumanF1ToeMiddle)),
    limb: "leg",
    knuckle: true,
  },
  {
    family: rooted(rounded(AutoMovieHumanF1ToeRing)),
    limb: "leg",
    knuckle: true,
  },
  {
    family: rooted(rounded(AutoMovieHumanF1ToeLittle)),
    limb: "leg",
    knuckle: true,
  },
];
