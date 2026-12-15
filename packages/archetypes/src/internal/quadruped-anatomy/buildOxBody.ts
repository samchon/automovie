import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { OX_BODY_CONSTRUCTION } from "./OX_BODY_CONSTRUCTION";
import { OX_BODY_MEASURES } from "./OX_BODY_MEASURES";
import { OX_LIMB_SEGMENTS } from "./OX_LIMB_SEGMENTS";
import { buildQuadrupedBodyProfile } from "./buildQuadrupedBodyProfile";

/**
 * A coarse ox control body anchored to the Kathani working-bullock means.
 *
 * Bhagat et al. 2022, Table 2, measured 2614 working bullocks
 * (https://doi.org/10.56093/ijans.v92i10.105090). Their withers, girth, body,
 * face, ear, horn and tail means stay together in MEASURES. The survey supplies
 * no limb lengths, neck dimensions, joint directions or live mass.
 *
 * The separate FH adult-female digital column in Hakim et al. 2019, Table 2
 * (https://doi.org/10.29244/jipthp.7.2.47-56), supplies provisional limb and
 * cervical control proportions. These are live surface landmarks: even its
 * femur row runs from tuber ilium to tuber femoris, not an osteometric femur.
 * Their normalization by the FH withers mean is a construction transfer to an
 * ox, not measured Kathani anatomy or a paired individual scaling law. All
 * other directions and radii are named construction estimates below.
 * @param withersHeight The admitted instance height in metres, used for lateral
 * inset scaling; all proportions remain anchored to the published reference
 * means.
 * @returns Fresh coarse control data, without segment mass shares or foot
 * material.
 * @throws {RangeError} For a nonpositive instance height.
 */
export function buildOxBody(
  withersHeight: number = OX_BODY_MEASURES.withers,
): AutoMovieArchetypeQuadrupedBody.IBody {
  const transfer: number = OX_BODY_MEASURES.withers / OX_LIMB_SEGMENTS.withers;
  return buildQuadrupedBodyProfile({
    measures: {
      withers: OX_BODY_MEASURES.withers,
      girth: OX_BODY_MEASURES.girth,
      body: OX_BODY_MEASURES.body,
      neck: OX_LIMB_SEGMENTS.neck * transfer,
      neckRadius: OX_BODY_MEASURES.headWidth * OX_BODY_CONSTRUCTION.neckRadius,
      head: OX_BODY_MEASURES.head,
      headDiameter: OX_BODY_MEASURES.headWidth,
      tail: OX_BODY_MEASURES.tail,
    },
    fore: [
      OX_LIMB_SEGMENTS.fore[0] * transfer,
      OX_LIMB_SEGMENTS.fore[1] * transfer,
      OX_LIMB_SEGMENTS.fore[2] * transfer,
      OX_BODY_CONSTRUCTION.distalLength * OX_BODY_MEASURES.withers,
    ],
    hind: [
      OX_LIMB_SEGMENTS.hind[0] * transfer,
      OX_LIMB_SEGMENTS.hind[1] * transfer,
      OX_LIMB_SEGMENTS.hind[2] * transfer,
      OX_BODY_CONSTRUCTION.distalLength * OX_BODY_MEASURES.withers,
    ],
    construction: OX_BODY_CONSTRUCTION,
    withersHeight,
    colors: { coat: "#aaa398", tail: "#272320" },
  });
}
