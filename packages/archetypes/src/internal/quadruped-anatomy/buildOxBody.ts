import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { OX_BODY_CONSTRUCTION } from "./OX_BODY_CONSTRUCTION";
import { OX_BODY_MEASURES } from "./OX_BODY_MEASURES";
import type { IOxLimbSegments } from "./IOxLimbSegments";
import { buildQuadrupedBodyProfile } from "./buildQuadrupedBodyProfile";

/**
 * A coarse ox control body anchored to the Kathani working-bullock means.
 *
 * Bhagat et al. 2022, Table 2, measured 2614 working bullocks
 * (https://doi.org/10.56093/ijans.v92i10.105090). Their withers, girth, body,
 * face, ear, horn and tail means stay together in MEASURES. The survey supplies
 * no limb lengths, neck dimensions, joint directions or live mass.
 *
 * The caller supplies the control distances directly in metres.
 */
export function buildOxBody(rig: IOxLimbSegments): AutoMovieArchetypeQuadrupedBody.IBody {
  const distal: number =
    OX_BODY_CONSTRUCTION.distalLength * OX_BODY_MEASURES.withers;
  return buildQuadrupedBodyProfile({
    measures: {
      withers: OX_BODY_MEASURES.withers,
      girth: OX_BODY_MEASURES.girth,
      body: OX_BODY_MEASURES.body,
      neck: rig.neck,
      neckRadius: OX_BODY_MEASURES.headWidth * OX_BODY_CONSTRUCTION.neckRadius,
      head: OX_BODY_MEASURES.head,
      headDiameter: OX_BODY_MEASURES.headWidth,
      tail: OX_BODY_MEASURES.tail,
    },
    fore: [
      rig.fore[0],
      rig.fore[1],
      rig.fore[2],
      distal,
    ],
    hind: [
      rig.hind[0],
      rig.hind[1],
      rig.hind[2],
      distal,
    ],
    construction: OX_BODY_CONSTRUCTION,
    colors: { coat: "#aaa398", tail: "#272320" },
  });
}
